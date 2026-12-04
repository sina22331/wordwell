// well.js — the digging rules of Wordwell.
//
// A round hides one target word at the bottom of the well. The player never
// guesses the target directly: they dig with real words from the wordbook.
// Every letter a dig word shares with the target lights up in the well; a
// letter in the right place also reveals its slot. Once every distinct
// letter of the target has been dug up, the well is ready and the player
// spells the target word itself to win the round. There is no way to lose:
// the tide only shrinks the time bonus, never ends the game.

import { distinctLetters, isKnownWord, pickTargetWord } from './words.js';

export const CAMPAIGN_ROUNDS = 3;
export const PICKAXES_PER_ROUND = 2;
export const BASE_WIN_BONUS = 500;
export const PICKAXE_BONUS = 150;
export const TIDE_FULL_SECONDS = 150;

/** Word length for a round: 5, 6, 7 through the campaign, then 8, 9, 10. */
export function wordLengthForRound(round) {
  if (round === 1) return 5;
  if (round === 2) return 6;
  if (round === 3) return 7;
  return Math.min(10, 4 + round);
}

/** True once the round number has passed the campaign into endless mode. */
export function isEndlessRound(round) {
  return round > CAMPAIGN_ROUNDS;
}

/** A fresh game: rounds, score and the random source the rounds draw from. */
export function createGame(randomFn) {
  return {
    randomFn,
    round: 1,
    totalScore: 0,
    roundsWon: 0,
    roundState: null,
  };
}

/** Begin a round: pick its hidden word and reset the dig state. */
export function startRound(game, round) {
  const length = wordLengthForRound(round);
  const state = {
    round,
    length,
    target: pickTargetWord(length, game.randomFn),
    guesses: [],
    collected: [],
    revealed: Array(length).fill(false),
    pickaxes: PICKAXES_PER_ROUND,
    roundScore: 0,
    startedAt: Date.now(),
    won: false,
    spellReady: false,
    lastHeat: null,
    winBreakdown: null,
  };
  game.round = round;
  game.roundState = state;
  return state;
}

/** Every distinct target letter the player has dug up so far. */
export function missingLetters(state) {
  return distinctLetters(state.target).filter((letter) => !state.collected.includes(letter));
}

/** Recompute whether the well is ready to be spelled. */
export function refreshSpellReady(state) {
  state.spellReady = missingLetters(state).length === 0;
  return state.spellReady;
}

/**
 * Score one dig word against the target, Wordle-style: exact-position hits
 * first, then shared letters limited by how many of each the target holds.
 * Returns per-letter marks plus the counts the score and heat meter need.
 */
export function scoreDigWord(guess, target) {
  const marks = Array(guess.length).fill('miss');
  const remaining = {};
  for (let i = 0; i < target.length; i++) {
    if (guess[i] === target[i]) {
      marks[i] = 'hit';
    } else {
      remaining[target[i]] = (remaining[target[i]] || 0) + 1;
    }
  }
  for (let i = 0; i < guess.length; i++) {
    if (marks[i] === 'hit') continue;
    const letter = guess[i];
    if (remaining[letter] > 0) {
      marks[i] = 'warm';
      remaining[letter] -= 1;
    }
  }
  const hits = marks.filter((mark) => mark === 'hit').length;
  const warms = marks.filter((mark) => mark === 'warm').length;
  const sharedDistinct = new Set(
    [...guess].filter((letter) => target.includes(letter)),
  ).size;
  return { marks, hits, warms, sharedDistinct };
}

/** Heat label for a dig, from how much of the target it touched. */
export function heatForDig(scored) {
  const warmth = scored.sharedDistinct + scored.hits;
  if (warmth >= 5) return { label: 'BLAZING', level: 5 };
  if (warmth >= 3) return { label: 'HOT', level: 4 };
  if (warmth === 2) return { label: 'WARM', level: 3 };
  if (warmth === 1) return { label: 'COOL', level: 2 };
  return { label: 'COLD', level: 1 };
}

/** Tide bonus left at this moment: full early, gone after 150 seconds. */
export function tideBonusLeft(state, nowMs) {
  const elapsed = Math.max(0, (nowMs - state.startedAt) / 1000);
  return Math.max(0, 300 - Math.floor(elapsed) * 2);
}

/** Tide level 0..1 for the water gauge: how much time has flowed by. */
export function tideLevel(state, nowMs) {
  const elapsed = Math.max(0, (nowMs - state.startedAt) / 1000);
  return Math.min(1, elapsed / TIDE_FULL_SECONDS);
}

/**
 * Dig with a word. Returns { ok, ... }:
 * - ok false with a reason when the word cannot be dug ('short', 'unknown',
 *   'repeat', 'not-ready', 'won').
 * - ok true with the scored guess, newly lit letters and points earned.
 * Spelling the target itself wins the round, but only once the well is ready.
 */
export function submitGuess(game, word) {
  const state = game.roundState;
  if (!state || state.won) return { ok: false, reason: 'won' };
  const guess = word.toUpperCase();
  if (guess.length !== state.length) return { ok: false, reason: 'short' };
  if (guess === state.target && !state.spellReady) {
    return {
      ok: false,
      reason: 'not-ready',
      missing: missingLetters(state).length,
    };
  }
  if (!isKnownWord(guess)) return { ok: false, reason: 'unknown', word: guess };
  if (state.guesses.some((entry) => entry.word === guess)) {
    return { ok: false, reason: 'repeat', word: guess };
  }

  const scored = scoreDigWord(guess, state.target);
  const newLetters = [];
  for (const letter of distinctLetters(guess)) {
    if (state.target.includes(letter) && !state.collected.includes(letter)) {
      state.collected.push(letter);
      newLetters.push(letter);
    }
  }
  for (let i = 0; i < state.length; i++) {
    if (scored.marks[i] === 'hit') state.revealed[i] = true;
  }
  const points = newLetters.length * 40 + scored.hits * 25 + scored.warms * 10;
  state.roundScore += points;
  const entry = {
    word: guess,
    marks: scored.marks,
    hits: scored.hits,
    warms: scored.warms,
    sharedDistinct: scored.sharedDistinct,
    newLetters,
    points,
  };
  state.guesses.push(entry);
  state.lastHeat = heatForDig(scored);
  refreshSpellReady(state);

  if (guess === state.target && state.spellReady) {
    return finishRound(game, entry);
  }
  return { ok: true, entry, newLetters, points, won: false };
}

/**
 * Spend one pickaxe: reveal the first still-buried slot of the target word.
 * The revealed letter joins the collected letters.
 */
export function usePickaxe(game) {
  const state = game.roundState;
  if (!state || state.won) return { ok: false, reason: 'won' };
  if (state.pickaxes <= 0) return { ok: false, reason: 'empty' };
  const index = state.revealed.findIndex((shown) => !shown);
  if (index === -1) return { ok: false, reason: 'done' };
  const letter = state.target[index];
  state.pickaxes -= 1;
  state.revealed[index] = true;
  if (!state.collected.includes(letter)) state.collected.push(letter);
  state.roundScore += 15;
  refreshSpellReady(state);
  return { ok: true, index, letter, pickaxesLeft: state.pickaxes };
}

/** Close out a won round: win bonus, tide bonus and the score breakdown. */
function finishRound(game, entry) {
  const state = game.roundState;
  state.won = true;
  const tideBonus = tideBonusLeft(state, Date.now());
  const efficiency = Math.max(0, 300 - state.guesses.length * 25);
  const pickaxeBonus = state.pickaxes * PICKAXE_BONUS;
  const winBonus = BASE_WIN_BONUS + pickaxeBonus + tideBonus + efficiency;
  state.roundScore += winBonus;
  game.totalScore += state.roundScore;
  game.roundsWon += 1;
  state.winBreakdown = {
    digPoints: state.roundScore - winBonus,
    base: BASE_WIN_BONUS,
    pickaxeBonus,
    tideBonus,
    efficiency,
    total: state.roundScore,
  };
  return {
    ok: true,
    entry,
    newLetters: entry.newLetters,
    points: entry.points,
    won: true,
    breakdown: state.winBreakdown,
  };
}
