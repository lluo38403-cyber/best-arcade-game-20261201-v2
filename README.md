# NEON VOID — 星渊霓虹射击

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/lluo38403-cyber/best-arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/lluo38403-cyber/best-arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

NEON VOID is a neon arcade space shooter for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000): fly through the void, chain kills into a combo multiplier, grab power-ups, and slay the Void Maw boss on wave 10 — then keep flying in endless mode.

## Play it

Open `game/index.html` in desktop Chrome. No build step, no network: every file it loads lives under `game/`.

- **Move:** WASD / arrow keys / mouse
- **Fire:** Space (hold) or mouse click
- **Pause:** P · **Mute:** M
- **Win:** kill the Void Maw boss on wave 10, then press Enter for endless mode

## The game

- **4 enemy types** — Drone (drifts), Weaver (sine swoops), Rusher (dives at you), Gunner (shoots aimed bolts), each with its own shape, colour and score.
- **Boss every 5 waves** — the Void Maw strafes, fires aimed shots and radial bursts. Kill it on wave 10 to win.
- **Combo multiplier** — kills chained within 2.5 seconds raise your multiplier up to x8.
- **4 drops** — S shield, R rapid fire, W triple spread, + extra life.
- **3 lives**, instant restart, synthesized WebAudio blips (no audio files).

## Layout

- `main.ts` — hand-in program (Node 22, standard library only): copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `game/` — the playable game: `index.html` plus `src/` modules (`config`, `random`, `input`, `world`, `render`, `audio`, `shots`).
- `screenshots/` — 4 real renders of the game (title, combat, boss, game over).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `LICENSE` — MIT.

## Run the hand-in locally

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Test it

Serve `game/` on a static server and drive it with the Playwright script in the make.fun workspace (`test-neon-void.mjs`): it screenshots all four states and play-tests start, shooting, scoring, pause, game over, boss victory and endless mode with zero console errors.
