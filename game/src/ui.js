// ui.js — messages, overlays and buttons: everything the player reads
// outside the board itself. The how-to-play screen states the twist in
// one sentence; the round-end screen shows the word, the score breakdown
// and the next step.

import { wordLengthForRound } from './well.js';

/** Show a one-line feedback message under the board. */
export function showMessage(els, text, kind = 'info') {
  els.messageBar.textContent = text;
  els.messageBar.dataset.kind = kind;
}

/** Fill and open the how-to-play overlay. */
export function openHowTo(els) {
  els.howtoOverlay.classList.add('open');
}

/** Close the how-to-play overlay. */
export function closeHowTo(els) {
  els.howtoOverlay.classList.remove('open');
}

/** Fill and open the round-end overlay from the finished round state. */
export function openRoundEnd(els, game) {
  const state = game.roundState;
  const breakdown = state.winBreakdown;
  els.endTitle.textContent = state.round <= 3
    ? `Round ${state.round} cleared!`
    : `Depth ${state.round} cleared!`;
  els.endWord.textContent = state.target;
  els.endWordLabel.textContent = 'The hidden word was';
  els.endBreakdown.innerHTML = [
    ['Digging points', breakdown.digPoints],
    ['Win bonus', breakdown.base],
    ['Pickaxes kept', breakdown.pickaxeBonus],
    ['Tide bonus', breakdown.tideBonus],
    ['Few-words bonus', breakdown.efficiency],
  ]
    .map(([label, value]) => `<div class="break-row"><span>${label}</span><span>+${value}</span></div>`)
    .join('');
  els.endTotal.textContent = `Round score +${breakdown.total} · Total ${game.totalScore}`;
  const nextRound = state.round + 1;
  const nextLength = wordLengthForRound(nextRound);
  if (state.round === 3) {
    els.nextButton.textContent = 'Enter Endless Mode →';
    els.endHint.textContent = 'Campaign complete! The well gets deeper now: 8, 9, then 10 letters.';
  } else if (state.round > 3) {
    els.nextButton.textContent = 'Dig deeper →';
    els.endHint.textContent = 'Endless mode: the hidden word grows longer every depth.';
  } else {
    els.nextButton.textContent = `Next round → ${nextLength} letters`;
    els.endHint.textContent = `Next up: a ${nextLength}-letter word.`;
  }
  els.roundEndOverlay.classList.add('open');
}

/** Close the round-end overlay. */
export function closeRoundEnd(els) {
  els.roundEndOverlay.classList.remove('open');
}

/** Wire the header buttons and the overlay buttons to their actions. */
export function wireUiButtons(els, actions) {
  els.howtoButton.addEventListener('click', () => {
    actions.onOpenHowTo();
  });
  els.howtoClose.addEventListener('click', () => {
    actions.onCloseHowTo();
  });
  els.howtoOverlay.addEventListener('click', (event) => {
    if (event.target === els.howtoOverlay) actions.onCloseHowTo();
  });
  els.musicButton.addEventListener('click', () => {
    actions.onToggleMusic();
  });
  els.pickaxeButton.addEventListener('click', () => {
    actions.onPickaxe();
  });
  els.nextButton.addEventListener('click', () => {
    actions.onNextRound();
  });
  els.roundEndOverlay.addEventListener('click', (event) => {
    if (event.target === els.roundEndOverlay) actions.onCloseRoundEnd();
  });
}

/** Update the music button label from the audio state. */
export function renderMusicButton(els, musicOn) {
  els.musicButton.textContent = musicOn ? '♪ Music on' : '♪ Music off';
}
