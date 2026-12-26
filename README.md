# Verdant Reach — The Cartographer's Road

![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg) ![rank](https://make.fun/badge/best-open-world-game-20261224-0000/mrzaepudin40/verdant-reach/rank.svg) ![reward](https://make.fun/badge/best-open-world-game-20261224-0000/mrzaepudin40/verdant-reach/reward.svg)

Entry for [Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000) on make.fun.


**Verdant Reach** is a complete open world game that runs offline in a desktop
browser from static files. You are the cartographer of a continent that has
never been fully mapped: chart all **12 districts** and **24 landmarks**,
finish the **21-task atlas quest chain** (plus 8 side errands for the
townsfolk), and cross the world on foot, on horseback, by road wagon, ferry
skiff, lake raft, frost sled — or by sky balloon, over canyon and sea alike.

![Verdant Reach cover](screenshots/01-cover-port-lumen.jpg)

## The world

One continuous continent (5200 × 3900) with a real road network of 15 roads,
the sailable River Lumen, Mirror Lake, and a dozen distinct biomes:

- **Port Lumen** — fishing harbor, lighthouse, ferry quay
- **Windmill Downs** — wheat fields, the Grand Windmill, sheep lanes
- **Lakehaven** — boardwalks, Mirror Lake Pier, the Observatory
- **Pinewatch** — logger town under the Elder Pine, sawmill
- **Frostmere** — frozen-lake village, Aurora Shrine, husky sled
- **Amber Steppe** — golden grass, caravan camp, Balloon Moorings
- **Sunspire Mesa** — cliff market, Sunspire Arch, Red Canyon Bridge, gold mine
- **Crystal Hollow** — singing crystals, the Crystal Heart, Crystal Falls
- **Mistfen** — stilt houses, fireflies, Fenlight Tower
- **Coral Bay** — pearl market, coral reef, the Sunken Bell
- **Emberfall** — orchard town, Harvest Chapel, at the foot of the old road
- **Old Kingspire** — broken royal towers and cathedral at the crossroads

Every town has two rings of houses with shop awnings, market stalls, a well,
lamps and a cobbled plaza; 36 named townsfolk wander the streets with errands
to give. The wilderness between towns is thick with pines, palms, cacti,
crystals, mushroom rings, tents, statues, field patches, campfires and
mileposts — over 4,000 placed props in all.

## How to play

| Control | Action |
|---|---|
| WASD / arrows | Move / drive / fly |
| Shift | Run / boost |
| E | Talk to townsfolk (errands!) · ride or dismount a vehicle |
| F | Cast a fishing line near water; press again when it bites |
| Mouse + click (or Space) | Aim and swing your map-staff |
| M | Open the Cartographer's Atlas (full map) |
| Click on atlas | Fast-travel to a district you have already charted (10 coins) |
| Esc | Close the map |

Follow the golden route and its beam of light to your current task; the
tracker shows distance and reward, errands sit underneath it, and the HUD
counts your atlas completion. Discovering landmarks and gathering the 120
star shards pays coins; wolves, scorpions, wraiths, golems and other biome
wildlife fight back. Days pass with dawn and dusk light, rain falls on the
marsh, snow on Frostmere, dust winds cross the desert and mist rolls over
the lake; cloud shadows drift, birds cross the continent, fireflies rise at
night, and towns heal you. Progress saves automatically in the browser.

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
- `game/src/data.js` — 12 districts, 24 landmarks, 15 roads, 21 quests, 8 errands, 36 people
- `game/src/world.js` — deterministic world generation (seeded): towns, props, wildlife, vehicles
- `game/src/sprites.js` — people, six vehicle kinds, wildlife as vector sprites
- `game/src/render.js` — terrain, river, roads, landmarks, sky life, weather, HUD, minimap, atlas
- `game/src/audio.js` — synthesized lute-and-pad music and sound effects
- `game/src/main.js` — game loop, movement, quests, errands, fishing, combat, dialogue, save
- `main.ts` — packager that writes the deterministic dossier
- `vendor/makefun-game.ts` — make.fun kit library, unchanged
- `screenshots/` — real renders of the game (cover first)

MIT licensed. Built for the make.fun open world game bounty.
