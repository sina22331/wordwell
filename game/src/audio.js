// audio.js — gentle synthesized sound, WebAudio only, no audio files.
// A slow pad drifts through four soft chords; digging plays a droplet
// pluck, a miss a low thud, a win a small chime. Everything is created
// with oscillators, so the game ships no sound files and makes no requests.

const CHORDS = [
  [110.0, 130.81, 164.81], // A minor
  [87.31, 110.0, 130.81], // F major
  [130.81, 164.81, 196.0], // C major
  [98.0, 123.47, 146.83], // G major
];
const CHORD_MS = 9000;

/** Build the game's sound controls. Safe to call before any user gesture. */
export function createAudio() {
  let context = null;
  let musicOn = false;
  let padGain = null;
  let chordTimer = null;
  let chordIndex = 0;

  function ensureContext() {
    if (!context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      context = new AudioContextClass();
    }
    if (context.state === 'suspended') {
      context.resume().catch(() => {});
    }
    return context;
  }

  function playChord(frequencies) {
    const ctx = ensureContext();
    if (!ctx || !padGain) return;
    const now = ctx.currentTime;
    for (const frequency of frequencies) {
      const oscillator = ctx.createOscillator();
      oscillator.type = 'triangle';
      oscillator.frequency.value = frequency;
      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(0, now);
      voiceGain.gain.linearRampToValueAtTime(0.05, now + 2.5);
      voiceGain.gain.setValueAtTime(0.05, now + CHORD_MS / 1000 - 2.5);
      voiceGain.gain.linearRampToValueAtTime(0, now + CHORD_MS / 1000);
      oscillator.connect(voiceGain);
      voiceGain.connect(padGain);
      oscillator.start(now);
      oscillator.stop(now + CHORD_MS / 1000 + 0.1);
    }
  }

  function advanceChord() {
    playChord(CHORDS[chordIndex % CHORDS.length]);
    chordIndex += 1;
  }

  function startMusic() {
    const ctx = ensureContext();
    if (!ctx || musicOn) return;
    musicOn = true;
    padGain = ctx.createGain();
    padGain.gain.value = 0.5;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    padGain.connect(filter);
    filter.connect(ctx.destination);
    chordIndex = 0;
    advanceChord();
    chordTimer = window.setInterval(advanceChord, CHORD_MS);
  }

  function stopMusic() {
    if (!musicOn) return;
    musicOn = false;
    if (chordTimer !== null) {
      window.clearInterval(chordTimer);
      chordTimer = null;
    }
    if (padGain) {
      padGain.disconnect();
      padGain = null;
    }
  }

  function toggleMusic() {
    if (musicOn) stopMusic();
    else startMusic();
    return musicOn;
  }

  function blip(frequency, seconds, type, volume, whenSeconds = 0) {
    const ctx = ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + whenSeconds;
    const oscillator = ctx.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(now);
    oscillator.stop(now + seconds + 0.05);
  }

  /** A rising droplet for each newly lit letter. */
  function playDig(newLetterCount) {
    const base = 523.25;
    for (let i = 0; i < Math.max(1, newLetterCount); i++) {
      blip(base * Math.pow(1.122, i), 0.5, 'sine', 0.12, i * 0.07);
    }
  }

  /** A soft low thud for a dig that lit nothing. */
  function playMiss() {
    blip(130.81, 0.35, 'sine', 0.08);
  }

  /** A small chime when the pickaxe reveals a letter. */
  function playReveal() {
    blip(880, 0.6, 'sine', 0.1);
    blip(1318.5, 0.8, 'sine', 0.07, 0.09);
  }

  /** A rising arpeggio for winning a round. */
  function playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((frequency, i) => blip(frequency, 0.9, 'sine', 0.12, i * 0.11));
  }

  return {
    get musicOn() {
      return musicOn;
    },
    startMusic,
    stopMusic,
    toggleMusic,
    playDig,
    playMiss,
    playReveal,
    playWin,
  };
}
