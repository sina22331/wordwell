// render.js — draws every visible part of Wordwell into the page.
// All feedback lives on screen: guess tiles, the lit well, the heat meter,
// the tide gauge, the pickaxe count and the score. Nothing is hidden in
// a tooltip or a console message.

import { isEndlessRound, tideLevel } from './well.js';

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

/** Best mark a letter earned across all guesses: hit beats warm beats miss. */
export function letterMarks(state) {
  const marks = {};
  const rank = { miss: 1, warm: 2, hit: 3 };
  for (const entry of state.guesses) {
    for (let i = 0; i < entry.word.length; i++) {
      const letter = entry.word[i];
      const mark = entry.marks[i];
      if (!marks[letter] || rank[mark] > rank[marks[letter]]) marks[letter] = mark;
    }
  }
  return marks;
}

function tileHtml(letter, mark, extraClass = '') {
  const shown = letter || '';
  return `<span class="tile ${mark} ${extraClass}">${shown}</span>`;
}

/** The rows of dug words, newest at the bottom, with per-letter feedback. */
function renderGuessRows(els, state) {
  const rows = state.guesses
    .map((entry) => {
      const tiles = [...entry.word]
        .map((letter, i) => tileHtml(letter, entry.marks[i]))
        .join('');
      const note =
        entry.newLetters.length > 0
          ? `+${entry.newLetters.length} lit`
          : entry.hits + entry.warms === 0
            ? 'nothing shared'
            : 'shared';
      return `<div class="guess-row">${tiles}<span class="guess-note">${note} · +${entry.points}</span></div>`;
    })
    .join('');
  els.guessList.innerHTML = rows || '<div class="guess-empty">No words dug yet — type a word below.</div>';
}

/** The word being typed right now, one tile per letter. */
function renderCurrentWord(els, state, current) {
  const tiles = [];
  for (let i = 0; i < state.length; i++) {
    const letter = current[i] || '';
    tiles.push(tileHtml(letter, letter ? 'typing' : 'empty', i === current.length ? 'cursor' : ''));
  }
  els.currentWord.innerHTML = tiles.join('');
}

/** The well: a shaft whose bottom slots light up as letters are dug up. */
function renderWell(els, state) {
  const slots = [];
  for (let i = 0; i < state.length; i++) {
    const letter = state.target[i];
    const collected = state.collected.includes(letter);
    const revealed = state.revealed[i];
    const mark = revealed ? 'hit' : collected ? 'warm' : 'buried';
    const shown = revealed ? letter : collected ? '✦' : '?';
    slots.push(tileHtml(shown, mark, 'well-slot'));
  }
  els.wellSlots.classList.toggle('well-slots-long', state.length >= 8);
  els.wellSlots.innerHTML = slots.join('');
  els.wellStatus.textContent = state.spellReady
    ? 'The well is ready — spell the hidden word to win!'
    : `${state.length - state.collected.length} of ${new Set(state.target).size} letters still buried. Dig words to light them.`;
  els.wellStatus.classList.toggle('ready', state.spellReady);
}

/** The letters already dug up, in the order they were found. Unfound
 *  letters all look identical: the strip must never hint at which
 *  letters the hidden word holds. */
function renderCollected(els, state) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  els.collected.innerHTML = alphabet
    .map((letter) => {
      const found = state.collected.includes(letter);
      const cls = found ? 'found' : 'undug';
      return `<span class="letter-chip ${cls}">${letter}</span>`;
    })
    .join('');
}

/** The heat meter: how warm the last dig was. */
function renderHeat(els, state) {
  if (!state.lastHeat) {
    els.heatLabel.textContent = 'No dig yet';
    els.heatBar.innerHTML = '<span class="heat-fill" style="width:0%"></span>';
    els.heatHint.textContent = 'Dig a word to feel the heat.';
    return;
  }
  const { label, level } = state.lastHeat;
  els.heatLabel.textContent = label;
  els.heatLabel.dataset.heat = label.toLowerCase();
  els.heatBar.innerHTML = `<span class="heat-fill heat-${level}" style="width:${level * 20}%"></span>`;
  const hints = {
    COLD: 'Nothing shared — try very different letters.',
    COOL: 'One letter shared — you are close to something.',
    WARM: 'Two letters shared — the well is warming up.',
    HOT: 'Three or more shared — keep digging near here.',
    BLAZING: 'Almost every letter shared — spell it soon!',
  };
  // "Spell it soon" only makes sense once the well is actually ready;
  // before that, point the player back to digging.
  els.heatHint.textContent =
    label === 'BLAZING' && !state.spellReady
      ? 'Almost every letter shared — a few letters are still buried. Keep digging to light them.'
      : hints[label] || '';
}

/** The tide gauge: time only shrinks the bonus, it never ends the game. */
export function renderTide(els, state, nowMs) {
  const level = tideLevel(state, nowMs);
  els.tideFill.style.height = `${Math.round(level * 100)}%`;
  els.tideLabel.textContent = `Tide ${Math.round(level * 100)}%`;
}

/** Round, score, pickaxes and the campaign dots. */
function renderHud(els, game) {
  const state = game.roundState;
  els.roundLabel.textContent = isEndlessRound(state.round)
    ? `Endless · Depth ${state.round}`
    : `Round ${state.round} of 3`;
  // finishRound() already folded this round's score into totalScore once
  // the round is won, so a won round shows the total as-is; adding the
  // round score again would double-count it.
  els.scoreValue.textContent = String(state.won ? game.totalScore : game.totalScore + state.roundScore);
  els.roundScoreValue.textContent = `+${state.roundScore} this round`;
  els.pickaxeCount.textContent = `⛏ × ${state.pickaxes}`;
  els.pickaxeButton.disabled = state.pickaxes <= 0 || state.won;
  const dots = [1, 2, 3].map((round) => {
    const cls = round < game.round || game.roundsWon >= round ? 'done' : round === game.round ? 'now' : '';
    return `<span class="round-dot ${cls}">${round}</span>`;
  });
  dots.push(`<span class="round-dot endless ${isEndlessRound(game.round) ? 'now' : ''}">∞</span>`);
  els.roundDots.innerHTML = dots.join('');
}

/** The on-screen keyboard, coloured by what each letter has shown. */
function renderKeyboard(els, state) {
  const marks = letterMarks(state);
  els.keyboard.innerHTML = KEY_ROWS.map(
    (row) =>
      `<div class="key-row">${[...row]
        .map(
          (letter) =>
            `<button type="button" class="key ${marks[letter] || ''}" data-key="${letter}">${letter}</button>`,
        )
        .join('')}</div>`,
  ).join('') +
    `<div class="key-row"><button type="button" class="key wide" data-key="Backspace">⌫</button><button type="button" class="key wide enter" data-key="Enter">DIG ⏎</button></div>`;
}

/** Redraw everything from the current game state. */
export function renderGame(els, game, current) {
  const state = game.roundState;
  if (!state) return;
  renderHud(els, game);
  renderGuessRows(els, state);
  renderCurrentWord(els, state, current);
  renderWell(els, state);
  renderCollected(els, state);
  renderHeat(els, state);
  renderTide(els, state, Date.now());
  renderKeyboard(els, state);
}
