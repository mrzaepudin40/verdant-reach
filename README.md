# Verdant Reach — The Cartographer's Road

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/mrzaepudin40/verdant-reach/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/mrzaepudin40/verdant-reach/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)


**Verdant Reach** is a complete open world game that runs offline in a desktop
browser from static files. You are the cartographer of a continent that has
never been fully mapped: chart all **9 districts** and **14 landmarks**,
finish the **12-task atlas quest chain**, and cross the world on foot, on
horseback, by road wagon, or by ferry skiff.

![Verdant Reach cover](screenshots/01-cover-port-lumen.jpg)

## The world

One continuous continent (5200 × 3900) with a real road network:

- **Port Lumen** — fishing harbor, lighthouse, ferry quay
- **Windmill Downs** — wheat fields, the Grand Windmill, sheep lanes
- **Pinewatch** — logger town under the Elder Pine, sawmill
- **Frostmere** — frozen-lake village, Aurora Shrine
- **Sunspire Mesa** — cliff market, Sunspire Arch, Red Canyon Bridge
- **Crystal Hollow** — singing crystals and the Crystal Heart
- **Mistfen** — stilt houses, fireflies, Fenlight Tower
- **Emberfall** — orchard town at the foot of the old road
- **Old Kingspire** — broken royal towers at the crossroads

## How to play

| Control | Action |
|---|---|
| WASD / arrows | Move / drive |
| Shift | Run / boost |
| E | Talk to townsfolk · ride or dismount a vehicle |
| Mouse + click (or Space) | Aim and swing your map-staff |
| M | Open the Cartographer's Atlas (full map) |
| Esc | Close the map |

Follow the golden route on the minimap to your current task. Discovering
landmarks and gathering the 72 star shards pays coins; wolves, scorpions,
wraiths, golems and other biome wildlife fight back. Days pass, rain falls
on the marsh and forest, and towns heal you.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
node --test tests/game.test.mjs
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # package + dossier
```

Node 22+, no dependencies, no network requests. All art is drawn with canvas
paths and all sound is synthesized with WebAudio — the whole game is a
handful of text files under `game/`.

## Layout

- `game/index.html` — the page; everything it loads lives under `game/`
- `game/src/data.js` — districts, landmarks, roads, the 12 quests, people
- `game/src/world.js` — deterministic world generation (seeded)
- `game/src/sprites.js` — people, vehicles, wildlife as vector sprites
- `game/src/render.js` — terrain, roads, landmarks, HUD, minimap, atlas
- `game/src/audio.js` — synthesized music and sound effects
- `game/src/main.js` — game loop, movement, quests, combat, dialogue
- `main.ts` — packager that writes the deterministic dossier
- `vendor/makefun-game.ts` — make.fun kit library, unchanged
- `screenshots/` — real renders of the game (cover first)

MIT licensed. Built for the make.fun open world game bounty.
