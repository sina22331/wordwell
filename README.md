# Wordwell — Dig Words. Light the Well.

[![make.fun live](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![make.fun rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sina22331/wordwell/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![make.fun reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sina22331/wordwell/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A small, complete, original word game for the [make.fun "Build a Word Game People Want to Play"](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) bounty. No install, no network, no account — serve `game/` and open `index.html` in desktop Chrome.

## The twist

A word hides at the bottom of the well, and **you can never guess it directly**. You dig with other real words: every letter a dig word shares with the hidden word lights up in the well (✦ = dug up, a revealed letter = its place is known). Once every letter is lit, the well is ready — only then do you spell the hidden word itself to win the round.

## How a round works

1. Type a real English word of the same length and press **DIG** (or Enter).
2. **Green** = right letter, right place. **Amber** = letter is in the word, wrong place. **Grey** = not in the word.
3. Every shared letter lights up in the well. The **heat meter** tells you how warm your last dig was (COLD → COOL → WARM → HOT → BLAZING).
4. When every letter is lit, type the hidden word itself to win.

## Score, pickaxes and the tide

- Fewer words and faster digging earn more points. Unused pickaxes add +150 each.
- **⛏ Pickaxe** (2 per round) reveals one buried letter and its place.
- The **tide** rises as time passes and slowly shrinks your time bonus — but there is no way to lose. No countdown kills the game; relax and dig.
- Clear 5, 6 and 7 letters to finish the campaign, then keep digging in **Endless mode** as the words grow to 8, 9 and 10 letters.

## Controls

Physical keyboard: type letters, **Backspace** to delete, **Enter** to dig. Or click the on-screen keys. The ♪ button toggles gentle synthesized ambient music (WebAudio, no audio files). The **How to play** button re-opens the rules at any time.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Files

- `game/index.html` — the page; `game/src/` holds one job per file:
  - `words.js` — the built-in wordbook (1,429 hand-written words, targets + legal digs)
  - `well.js` — the digging rules, scoring, pickaxes and the tide
  - `render.js` — draws the board, the well, the heat meter and the keyboard
  - `input.js` — physical + on-screen keyboard
  - `audio.js` — synthesized ambient music and feedback sounds
  - `ui.js` — messages, how-to-play and round-end screens
  - `shots.js` — scripted states for the screenshots, played through the real rules
  - `main.js` — bootstrap
  - `random.js` — seeded random numbers (so `?seed=` replays a round)
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` and writes `dossier.json`
- `screenshots/` — 1-cover (a round in progress), 2-howto, 3-end, 4-endless

## License

MIT — see [LICENSE](LICENSE).
