// main.js — Wordwell's bootstrap: build the game, wire input, sound and
// buttons, then either hand the player round 1 or, with ?shot=, set up one
// of the scripted screenshot states.

import { createAudio } from './audio.js';
import { wireInput } from './input.js';
import { randomFromSeed } from './random.js';
import { renderGame, renderTide } from './render.js';
import { applyShot } from './shots.js';
import {
  closeHowTo,
  closeRoundEnd,
  openHowTo,
  openRoundEnd,
  renderMusicButton,
  showMessage,
  wireUiButtons,
} from './ui.js';
import {
  createGame,
  isEndlessRound,
  startRound,
  submitGuess,
  usePickaxe,
  wordLengthForRound,
} from './well.js';

const els = {
  roundLabel: document.getElementById('round-label'),
  roundDots: document.getElementById('round-dots'),
  scoreValue: document.getElementById('score-value'),
  roundScoreValue: document.getElementById('round-score'),
  pickaxeButton: document.getElementById('pickaxe-button'),
  pickaxeCount: document.getElementById('pickaxe-count'),
  guessList: document.getElementById('guess-list'),
  currentWord: document.getElementById('current-word'),
  messageBar: document.getElementById('message-bar'),
  keyboard: document.getElementById('keyboard'),
  wellSlots: document.getElementById('well-slots'),
  wellStatus: document.getElementById('well-status'),
  collected: document.getElementById('collected-letters'),
  heatLabel: document.getElementById('heat-label'),
  heatBar: document.getElementById('heat-bar'),
  heatHint: document.getElementById('heat-hint'),
  tideFill: document.getElementById('tide-fill'),
  tideLabel: document.getElementById('tide-label'),
  howtoButton: document.getElementById('howto-button'),
  musicButton: document.getElementById('music-button'),
  howtoOverlay: document.getElementById('howto-overlay'),
  howtoClose: document.getElementById('howto-close'),
  roundEndOverlay: document.getElementById('roundend-overlay'),
  endTitle: document.getElementById('end-title'),
  endWordLabel: document.getElementById('end-word-label'),
  endWord: document.getElementById('end-word'),
  endBreakdown: document.getElementById('end-breakdown'),
  endTotal: document.getElementById('end-total'),
  endHint: document.getElementById('end-hint'),
  nextButton: document.getElementById('next-button'),
};

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const game = createGame(randomFromSeed(params.get('seed')));
const audio = createAudio();
let musicWanted = true;

// A screenshot state starts its own round; a player starts at round 1.
if (!shot) startRound(game, 1);

function renderAll() {
  renderGame(els, game, input.getCurrent());
}

function describeSubmit(result) {
  const state = game.roundState;
  if (!result.ok) {
    if (result.reason === 'unknown') {
      showMessage(els, `"${result.word}" is not in the wordbook — try another word.`, 'bad');
    } else if (result.reason === 'repeat') {
      showMessage(els, `You already dug "${result.word}".`, 'bad');
    } else if (result.reason === 'short') {
      showMessage(els, `That word needs ${state.length} letters.`, 'bad');
    } else if (result.reason === 'not-ready') {
      showMessage(
        els,
        `Not yet — ${result.missing} letter${result.missing === 1 ? '' : 's'} still buried. Light them all first, then spell it.`,
        'bad',
      );
    }
    return;
  }
  const entry = result.entry;
  if (result.won) {
    audio.playWin();
    showMessage(els, `The well gives up its word — ${state.target}!`, 'good');
    renderAll();
    openRoundEnd(els, game);
    input.setEnabled(false);
    return;
  }
  if (entry.newLetters.length > 0) {
    audio.playDig(entry.newLetters.length);
    showMessage(
      els,
      `✦ ${entry.newLetters.join(' ')} lit up in the well! +${entry.points}`,
      'good',
    );
  } else if (entry.hits + entry.warms > 0) {
    audio.playDig(0);
    showMessage(els, `Shared letters, but nothing new lit. +${entry.points}`, 'info');
  } else {
    audio.playMiss();
    showMessage(els, 'Cold dig — nothing shared. Try very different letters.', 'bad');
  }
}

function submitWord(word) {
  const result = submitGuess(game, word);
  describeSubmit(result);
  renderAll();
  return result;
}

const input = wireInput(els, {
  wordLength() {
    return game.roundState.length;
  },
  onCurrentChanged() {
    renderAll();
  },
  onEnter(word) {
    if (word.length !== game.roundState.length) {
      showMessage(els, `That word needs ${game.roundState.length} letters.`, 'bad');
      // Clear the half-typed word so the next word does not stick to it.
      input.clearCurrent();
      return;
    }
    submitWord(word);
    input.clearCurrent();
  },
});

function startNextRound() {
  closeRoundEnd(els);
  const nextRound = game.round + 1;
  startRound(game, nextRound);
  input.clearCurrent();
  input.setEnabled(true);
  const length = wordLengthForRound(nextRound);
  showMessage(
    els,
    isEndlessRound(nextRound)
      ? `Depth ${nextRound} — a ${length}-letter word sleeps below.`
      : `Round ${nextRound} — a ${length}-letter word sleeps below. Dig a word to begin.`,
    'info',
  );
  renderAll();
}

function onPickaxe() {
  const result = usePickaxe(game);
  if (!result.ok) {
    showMessage(els, result.reason === 'empty' ? 'No pickaxes left this round.' : 'Nothing left to reveal.', 'bad');
    return;
  }
  audio.playReveal();
  showMessage(
    els,
    `⛏ Pickaxe struck ${result.letter} — slot ${result.index + 1} revealed! ${result.pickaxesLeft} left.`,
    'good',
  );
  renderAll();
}

function startMusicOnce(event) {
  // A press on the music button itself must not auto-start the music:
  // the button's own click toggles it, and the two would fight so the
  // first press shows no visible change.
  if (event && event.target && event.target.closest && event.target.closest('#music-button')) return;
  if (musicWanted && !audio.musicOn) {
    audio.startMusic();
    renderMusicButton(els, true);
  }
  document.removeEventListener('pointerdown', startMusicOnce);
  document.removeEventListener('keydown', startMusicOnce);
}
document.addEventListener('pointerdown', startMusicOnce);
document.addEventListener('keydown', startMusicOnce);

wireUiButtons(els, {
  onOpenHowTo() {
    openHowTo(els);
    input.setEnabled(false);
  },
  onCloseHowTo() {
    closeHowTo(els);
    input.setEnabled(true);
  },
  onToggleMusic() {
    // Toggle the actual audio state, not the auto-start wish flag, so
    // the first press always flips the label visibly.
    musicWanted = audio.toggleMusic();
    renderMusicButton(els, audio.musicOn);
  },
  onPickaxe,
  onNextRound: startNextRound,
  onCloseRoundEnd() {
    closeRoundEnd(els);
    input.setEnabled(true);
  },
});

window.setInterval(() => {
  if (game.roundState && !game.roundState.won) {
    renderTide(els, game.roundState, Date.now());
  }
}, 1000);

renderMusicButton(els, false);
showMessage(els, 'Round 1 — a 5-letter word sleeps below. Dig a word to begin.', 'info');
renderAll();

// Screenshot states, driven through the same functions a player uses.
if (shot) {
  applyShot(
    {
      game,
      submitWord,
      usePickaxe() {
        const result = usePickaxe(game);
        renderAll();
        return result;
      },
      startRound(round) {
        startRound(game, round);
        renderAll();
      },
      openHowTo() {
        openHowTo(els);
      },
      setTideAge(seconds) {
        game.roundState.startedAt = Date.now() - seconds * 1000;
        renderAll();
      },
    },
    shot,
  );
  renderAll();
}
