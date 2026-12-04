// shots.js — scripted game states for the screenshots, played through the
// game's own digging functions. A shot is a real render of real play:
// ?shot=cover shows a round in progress, ?shot=howto the rules screen,
// ?shot=end a finished round, ?shot=endless a deep endless depth.

import { distinctLetters, GUESS_WORDS } from './words.js';
import { missingLetters } from './well.js';

/** Words that share letters with the target, best digs first. */
function rankDigWords(state, limit) {
  const target = state.target;
  const guessed = new Set(state.guesses.map((entry) => entry.word));
  const candidates = GUESS_WORDS[state.length]
    .filter((word) => word !== target && !guessed.has(word))
    .map((word) => {
      const shared = new Set([...word].filter((letter) => target.includes(letter))).size;
      const hits = [...word].filter((letter, i) => letter === target[i]).length;
      return { word, shared, hits };
    })
    .filter((candidate) => candidate.shared >= 2)
    .sort((a, b) => b.hits - a.hits || b.shared - a.shared);
  return candidates.slice(0, limit).map((candidate) => candidate.word);
}

/** The word that covers the most still-buried letters, or null. */
function bestCoverWord(state) {
  const missing = missingLetters(state);
  if (missing.length === 0) return null;
  const guessed = new Set(state.guesses.map((entry) => entry.word));
  let best = null;
  let bestCover = 0;
  for (const word of GUESS_WORDS[state.length]) {
    if (word === state.target || guessed.has(word)) continue;
    const cover = new Set([...word].filter((letter) => missing.includes(letter))).size;
    if (cover > bestCover) {
      bestCover = cover;
      best = word;
    }
  }
  return bestCover > 0 ? best : null;
}

/** Dig until every letter is lit, then spell the hidden word to win. */
function playToWin(api) {
  const game = api.game;
  for (let step = 0; step < 30; step++) {
    const state = game.roundState;
    if (state.spellReady) break;
    const word = bestCoverWord(state);
    if (word) {
      api.submitWord(word);
    } else {
      const pick = api.usePickaxe();
      if (!pick.ok) break;
    }
  }
  const state = game.roundState;
  if (state.spellReady && !state.won) {
    api.submitWord(state.target);
  }
}

/**
 * Set up one screenshot state. `api` is the live game control object from
 * main.js: game, submitWord, usePickaxe, startRound, openHowTo, setTideAge.
 */
export function applyShot(api, shot) {
  const game = api.game;
  if (shot === 'cover') {
    // Early state on purpose: only two digs, no pickaxe, so the well is
    // still mostly buried and the cover never shows the word given away.
    api.startRound(1);
    for (const word of rankDigWords(game.roundState, 2)) {
      api.submitWord(word);
    }
    api.setTideAge(30);
  } else if (shot === 'howto') {
    api.startRound(1);
    for (const word of rankDigWords(game.roundState, 3)) {
      api.submitWord(word);
    }
    api.setTideAge(40);
    api.openHowTo();
  } else if (shot === 'end') {
    api.startRound(1);
    playToWin(api);
  } else if (shot === 'endless') {
    api.startRound(5);
    for (const word of rankDigWords(game.roundState, 5)) {
      api.submitWord(word);
    }
    api.usePickaxe();
    api.setTideAge(120);
  }
}
