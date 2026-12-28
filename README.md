# Button & Broom — Curling Club

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/soyaahosh/button-and-broom/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/soyaahosh/button-and-broom/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A complete, original curling game that plays offline in a desktop
browser from its own static files. You skip the Ember stones against
the Glacier AI over four ends, six stones a side, with the hammer
throwing last each end.

## Play

Serve the game folder and open it in Chrome:

    node serve.ts

Then open the local address it prints. No network requests, no build
step, keyboard and mouse only.

## How a shot works

- **Mouse** — aim. The dotted line previews the curl your turn puts
  on the stone.
- **Wheel / ↑ ↓** — set the weight: guard short, draw to the button,
  hit-and-stay, or full takeout weight (the meter is marked).
- **A / D** — choose the turn, so the stone curls up-ice or down-ice.
- **Click / Space** — release from the hack.
- **Hold Space or mouse and wiggle** — sweep. The brooms polish the
  ice ahead of the stone: it carries farther and holds straighter,
  and the brush trail shows the line you swept.

Stones curl harder as they slow, collide with proper granite physics
(thin hits roll the shooter sideways), and come off if they stop
before the hog line or slide out the side or back. Only the side with
the closest stone scores each end — one point per stone closer than
the other side's best. A blank end keeps the hammer where it is;
otherwise the hammer passes to the side that was scored on.

The Glacier skip reads the house: draws to an open button, takes out
your shot stone, guards a lead late, freezes when buried, and sweeps
its own dying draws. Pick its level on the title screen with
1 (Club), 2 (League) or 3 (Skip). H is help, P pauses, M mutes,
R restarts. Sound is synthesised with WebAudio — rumble, broom swish,
granite clack, score chimes — with no audio files.

## Layout

- `game/index.html` — the page; loads `game/src/main.js`
- `game/src/config.js` — sheet geometry, teams, tuning
- `game/src/physics.js` — drag, curl, sweeping, collisions, hog rule
- `game/src/ai.js` — the Glacier skip's shot selection
- `game/src/game.js` — match state: ends, hammer, scoring
- `game/src/render.js` — sheet, house, stones, brush, scoreboard
- `game/src/input.js` — keyboard and mouse, sweep wiggle
- `game/src/audio.js` — WebAudio clubhouse sound
- `game/src/shots.js` — posed screenshot scenes (`?shot=cover` etc.)
- `main.ts` — hands in `game/` + `screenshots/` and writes the dossier
- `vendor/makefun-game.ts` — the kit library, unchanged
- `screenshots/` — real renders of the game, cover first
- `shots.json` — the screenshot scene list

## Hand in

    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

MIT licensed; see `LICENSE`.
