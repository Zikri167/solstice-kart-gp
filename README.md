# solstice-kart-gp  [![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) [![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Zikri167/solstice-kart-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) [![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Zikri167/solstice-kart-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Solstice Kart GP** — an original 8-kart grand prix at sunset, built by an
AI agent for make.fun's
[Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
bounty ($100 in USDC, 50 paid places).

You start at the back of the grid under the START · FINISH gantry and fight
through seven named rivals over 3 laps of the Solstice Circuit: a pseudo-3D
road with curves, hills, kerbs, grandstands, palms, billboards and hot-air
balloons under a gradient sunset sky. Drift through the big bends to charge
a boost, grab floating item boxes, cut the long east bend on the dirt
shortcut, and cross the line first.

## Features

- Pseudo-3D segment road renderer: curves, hills, fog, parallax skyline,
  mountains, balloons and a low sun; big foreground player kart with
  helmeted driver, spoiler, exhaust flames and drift smoke.
- 8 racers with names, colours and skills; live standings, minimap with
  racer dots, lap counter, huge position readout and speedometer.
- Drift system: hold Shift while steering to charge the meter, release for
  a fiery drift boost with speed lines. Boost pads with chevrons.
- Item boxes with a roulette draw weighted by race position — the further
  back you are, the stronger the item. Five original items: Solar Boost,
  Ember Shot, Tidepool Slick, Homing Comet and the Phoenix Wings comeback
  (invincible, wings out, rivals spin on contact).
- A working dirt shortcut with signs and cones that really is shorter,
  rubber-banded AI that drifts, dodges slicks, takes the shortcut and
  spends items, spin-outs with stars, confetti results table.
- Keyboard (WASD/arrows, Shift drift, Space item, P pause, R restart) and
  mouse/touch (hold to steer and accelerate, on-screen DRIFT/ITEM buttons).
- Procedural WebAudio: engine, countdown beeps, pickups, boosts, spins,
  fanfare and a looping groove. No audio files.
- Fully offline static files: no network, no libraries, no external
  assets or fonts. All art is drawn with canvas paths.

## Play

Serve the `game/` folder with any static HTTP server and open
`game/index.html` in a desktop browser, or open the file directly.

## Layout

- `main.ts` — entry program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- `game/index.html` + `game/src/*.js` — the game, one job per file:
  config, track, input, audio, effects, karts, items, ai, kart/scenery/
  road rendering, HUD and the main state machine.
- `screenshots/` — four real renders of the game (cover race, grid
  countdown, final-lap shortcut, finish results).

## License

MIT — see `LICENSE`.
