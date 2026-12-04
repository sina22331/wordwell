// random.js — small seeded random numbers so a screenshot run can replay
// the same hidden word. mulberry32: tiny, deterministic, good enough here.

/** Make a `() => [0, 1)` random function from an integer seed. */
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Make a random function from a seed string, or Math.random when no seed. */
export function randomFromSeed(seedText) {
  if (seedText === null || seedText === undefined || seedText === '') {
    return Math.random;
  }
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return seededRandom(hash);
}
