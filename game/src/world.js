// Deterministic world generation: terrain, props, people, wildlife, shards.
// A fixed seed means every player (and every screenshot) sees the same
// continent, and the tests can assert exact counts. Twelve districts are
// dressed as real towns — two rings of houses, market stalls, lamps and a
// cobbled plaza — and the wilderness between them is scattered thick with
// trees, fields, campfires and mileposts along the roads.
import { WORLD, DISTRICTS, LANDMARKS, ROADS, NPC_ROLES } from './data.js';

export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function districtAt(x, y) {
  let best = null, bestScore = Infinity;
  for (const d of DISTRICTS) {
    const dist = Math.hypot(x - d.x, y - d.y) / d.r;
    if (dist < bestScore) { bestScore = dist; best = d; }
  }
  return best;
}

// The River Lumen runs from Mirror Lake to the southern sea; the south road
// bridges it and the ferry skiff can sail it.
export const RIVER = [[1620, 2760], [1700, 3020], [1840, 3260], [1920, 3580]];
function distToSeg(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
}
export function isRiver(x, y) {
  for (let i = 0; i < RIVER.length - 1; i++)
    if (distToSeg(x, y, RIVER[i][0], RIVER[i][1], RIVER[i + 1][0], RIVER[i + 1][1]) < 40) return true;
  return false;
}

// Water: the southern sea, Mirror Lake, the Mistfen pool, the western
// shore, the River Lumen and the Coral Bay reef shallows.
export function isWater(x, y) {
  if (y > 3520 - Math.sin(x / 420) * 60) return true;                    // southern sea
  const lake = ((x - 1620) / 430) ** 2 + ((y - 2520) / 300) ** 2;
  if (lake < 1) return true;                                             // Mirror Lake
  const fen = ((x - 4620) / 360) ** 2 + ((y - 3300) / 260) ** 2;
  if (fen < 1) return true;                                              // fen pool
  if (x < 180 + Math.sin(y / 380) * 50) return true;                     // western shore
  if (isRiver(x, y)) return true;                                        // River Lumen
  return false;
}
export function isIce(x, y) {
  return ((x - 2920) / 380) ** 2 + ((y - 820) / 240) ** 2 < 1;
}
export function biomeAt(x, y) {
  if (isWater(x, y)) return 'water';
  if (y > 3380 - Math.sin(x / 420) * 60) return 'sand';
  return districtAt(x, y).biome;
}
export function nearRoad(x, y, pad = 46) {
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      if (distToSeg(x, y, road[i][0], road[i][1], road[i + 1][0], road[i + 1][1]) < pad) return true;
    }
  }
  return false;
}

const PROP_KINDS = {
  coast:   ['palm', 'house', 'lamp', 'crate', 'palm', 'barrel', 'bush', 'stall', 'rock'],
  meadow:  ['oak', 'wheat', 'fence', 'sunflower', 'flower', 'house', 'sheep', 'haystack', 'bush'],
  forest:  ['pine', 'pine', 'pine', 'oak', 'mushroom', 'rock', 'stump', 'fern', 'house'],
  snow:    ['snowpine', 'snowpine', 'rock', 'ice', 'snowman', 'house', 'lamp'],
  desert:  ['cactus', 'rock', 'mesa', 'cactus', 'bones', 'tent', 'house'],
  crystal: ['crystal', 'crystal', 'rock', 'crystal', 'mushroom', 'house', 'lamp'],
  marsh:   ['reed', 'willow', 'reed', 'mushroom', 'house', 'lamp', 'rock'],
  farm:    ['orchard', 'wheat', 'fence', 'sunflower', 'house', 'oak', 'flower', 'haystack'],
  ruins:   ['pillar', 'rock', 'pillar', 'statue', 'oak', 'bones', 'lamp'],
  lake:    ['willow', 'reed', 'oak', 'flower', 'house', 'lamp', 'barrel', 'bush'],
  steppe:  ['wheat', 'tent', 'oak', 'rock', 'fence', 'haystack', 'flower', 'house'],
  coral:   ['palm', 'palm', 'stall', 'crate', 'barrel', 'bush', 'house', 'lamp'],
};

export function generateWorld(seed = 20261224) {
  const rng = makeRng(seed);
  const props = [];
  // Town buildings first: two rings of houses around every district centre,
  // market stalls and a well on the plaza, lamps along the streets — each
  // settlement reads as a place, not a label.
  for (const d of DISTRICTS) {
    for (const [houses, rMin, rSpan] of [[13, 150, 150], [11, 300, 190]]) {
      for (let i = 0; i < houses; i++) {
        const a = (i / houses) * Math.PI * 2 + rng() * 0.35;
        const r = rMin + rng() * rSpan;
        const x = d.x + Math.cos(a) * r, y = d.y + Math.sin(a) * r * 0.8;
        if (isWater(x, y) || nearRoad(x, y, 58)) continue;
        props.push({ kind: 'house', x, y, s: 0.9 + rng() * 0.55, hue: rng(), district: d.id });
      }
    }
    for (let i = 0; i < 5; i++) {
      const a = rng() * Math.PI * 2, r = 84 + rng() * 90;
      const x = d.x + Math.cos(a) * r, y = d.y + Math.sin(a) * r * 0.75;
      if (isWater(x, y) || nearRoad(x, y, 44)) continue;
      props.push({ kind: 'stall', x, y, s: 0.95 + rng() * 0.3, hue: rng(), district: d.id });
    }
    if (!isWater(d.x + 40, d.y + 30)) props.push({ kind: 'well', x: d.x + 40, y: d.y + 30, s: 1, hue: rng(), district: d.id });
    for (let i = 0; i < 14; i++) {
      const x = d.x + (rng() - 0.5) * 620, y = d.y + (rng() - 0.5) * 480;
      if (isWater(x, y) || nearRoad(x, y, 38)) continue;
      props.push({ kind: 'lamp', x, y, s: 1, hue: rng(), district: d.id });
    }
  }
  // Field patches: big soft ellipses of wheat, lavender and plough-lines
  // in the farming biomes, drawn under everything else.
  for (let i = 0; i < 420; i++) {
    const x = 200 + rng() * (WORLD.w - 400), y = 200 + rng() * (WORLD.h - 400);
    const biome = biomeAt(x, y);
    if (!['meadow', 'farm', 'steppe', 'lake'].includes(biome)) continue;
    if (isWater(x, y) || nearRoad(x, y, 70)) continue;
    props.push({ kind: 'field', x, y, s: 1.6 + rng() * 1.8, hue: rng(), district: districtAt(x, y).id });
  }
  // Wilderness scatter across the whole continent — twice as thick as the
  // first charting, so no screenshot ever shows empty ground.
  for (let i = 0; i < 5200; i++) {
    const x = 120 + rng() * (WORLD.w - 240), y = 120 + rng() * (WORLD.h - 240);
    if (isWater(x, y) || isIce(x, y) || nearRoad(x, y, 42)) continue;
    const biome = biomeAt(x, y);
    const kinds = PROP_KINDS[biome] || PROP_KINDS.meadow;
    const kind = kinds[Math.floor(rng() * kinds.length)];
    if (kind === 'house' && Math.hypot(x - districtAt(x, y).x, y - districtAt(x, y).y) > 520) continue;
    props.push({ kind, x, y, s: 0.75 + rng() * 0.7, hue: rng(), district: districtAt(x, y).id });
  }
  // Campfires and mileposts along the roads: the traveller's furniture.
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const len = Math.hypot(bx - ax, by - ay), steps = Math.floor(len / 300);
      for (let k = 1; k <= steps; k++) {
        const t = k / (steps + 1), side = (k % 2 ? 1 : -1) * 62;
        const nx = -(by - ay) / len, ny = (bx - ax) / len;
        const x = ax + (bx - ax) * t + nx * side, y = ay + (by - ay) * t + ny * side;
        if (isWater(x, y)) continue;
        props.push({ kind: (k + i) % 2 ? 'campfire' : 'milepost', x, y, s: 1, hue: rng(), district: districtAt(x, y).id });
      }
    }
  }
  // Landmark structures are props too, drawn bigger.
  for (const lm of LANDMARKS) props.push({ kind: lm.kind, x: lm.x, y: lm.y, s: 1.6, hue: 0.5, landmark: lm.id, name: lm.name });

  // People: three named townsfolk per district, wandering their home streets.
  const npcs = [];
  NPC_ROLES.forEach(([name, role, color, home]) => {
    const d = DISTRICTS.find(dd => dd.id === home) || DISTRICTS[0];
    npcs.push({
      name, role, color, home: d.id,
      x: d.x + (rng() - 0.5) * 420, y: d.y + (rng() - 0.5) * 320,
      tx: 0, ty: 0, wait: rng() * 3, dir: rng() * Math.PI * 2, walk: rng() * 6,
      line: pickLine(role, rng),
    });
  });

  // Wildlife that fights back, themed per biome.
  const foeKinds = { forest: 'wolf', desert: 'scorpion', snow: 'wraith', marsh: 'slime', crystal: 'golem', ruins: 'skeleton', meadow: 'boar', farm: 'boar', coast: 'crab', lake: 'slime', steppe: 'boar', coral: 'crab' };
  const foes = [];
  for (let i = 0; i < 280; i++) {
    const x = 200 + rng() * (WORLD.w - 400), y = 200 + rng() * (WORLD.h - 400);
    if (isWater(x, y) || nearRoad(x, y, 90)) continue;
    const d = districtAt(x, y);
    if (Math.hypot(x - d.x, y - d.y) < 300) continue; // towns are safe
    foes.push({ kind: foeKinds[d.biome] || 'slime', x, y, hp: 30, maxHp: 30, dir: rng() * 6.28, walk: rng() * 6, tx: x, ty: y, wait: rng() * 2, hit: 0 });
  }

  // Star shards: the collectible layer, sprinkled along roads and wilds.
  const shards = [];
  for (let i = 0; i < 120; i++) {
    let x, y, tries = 0;
    do { x = 160 + rng() * (WORLD.w - 320); y = 160 + rng() * (WORLD.h - 320); tries++; }
    while ((isWater(x, y)) && tries < 20);
    shards.push({ x, y, taken: false, phase: rng() * 6.28 });
  }

  // Vehicles: wagons, horses, boats, a sky balloon, a frost sled and a lake
  // raft — six ways to cross the continent. E to board.
  const vehicles = [
    { kind: 'wagon', name: 'Road Wagon', x: 900, y: 3120, dir: -0.4, speed: 0, color: '#a05a2c' },
    { kind: 'horse', name: 'Horse "Biscuit"', x: 820, y: 2060, dir: 0.6, speed: 0, color: '#7a4a2b' },
    { kind: 'boat', name: 'Ferry Skiff', x: 980, y: 3500, dir: 0.2, speed: 0, color: '#3f6f9e' },
    { kind: 'wagon', name: 'Desert Wagon', x: 4200, y: 980, dir: 2.6, speed: 0, color: '#b07a3c' },
    { kind: 'horse', name: 'Horse "Pepper"', x: 2460, y: 3000, dir: -1.2, speed: 0, color: '#4a4a52' },
    { kind: 'balloon', name: 'Sky Balloon "Aurora"', x: 3480, y: 1460, dir: -0.5, speed: 0, color: '#c94f4f' },
    { kind: 'sled', name: 'Frostmere Sled', x: 2760, y: 760, dir: -0.9, speed: 0, color: '#7fb2e8' },
    { kind: 'raft', name: 'Mirror Lake Raft', x: 1620, y: 2380, dir: 1.2, speed: 0, color: '#8a6a42' },
    { kind: 'horse', name: 'Horse "Comet"', x: 3560, y: 1600, dir: 0.9, speed: 0, color: '#a8763e' },
  ];

  return { props, npcs, foes, shards, vehicles };
}

function pickLine(role, rng) {
  const lines = {
    cartographer: 'Every road you chart makes the Reach smaller and kinder.',
    logger: 'Mind the wolves past the Elder Pine, traveller.',
    'shrine keeper': 'The aurora dances when the map is nearly whole.',
    'caravan captain': 'Sunspire road is long. Take the wagon, save your boots.',
    'gem cutter': 'The Hollow sings in C major. Mostly.',
    'tower keeper': 'Fenlight burns so the mist cannot keep you.',
    mayor: 'Emberfall apples won the harvest fair again!',
    fisher: 'Mirror Lake trout bite at dawn. So do I. Press F by the water.',
    baker: 'Fresh ember buns! Warm as a hearth.',
    blacksmith: 'I can shoe a horse or mend a map case.',
    herbalist: 'Star shards glow where old roads remember feet.',
    stablehand: 'Biscuit the horse loves carrots and shortcuts.',
    miner: 'Crystal Hollow pays well if the golems let you.',
    bard: 'I am writing the ballad of whoever finishes the atlas.',
    ferryman: 'The skiff crosses where the road gives up. The river too.',
    miller: 'Windmill Downs grinds for twelve districts now.',
    hunter: 'Boars charge first. Step aside, then swing.',
    alchemist: 'Slime jelly, wraith frost, scorpion spice. All useful.',
    innkeeper: 'Beds, stew, and the best gossip on the south road.',
    watchman: 'Kingspire ruins are quiet. Too quiet, some nights.',
    astronomer: 'Mirror Lake holds the stars still enough to count.',
    balloonist: 'The Aurora flies over anything. Mind the canyon winds.',
    'pearl diver': 'The Sunken Bell rings when the reef is calm.',
    'caravan master': 'Amber Steppe grass hides more road than you think.',
    beekeeper: 'Emberfall honey, and the bees approve of you.',
    clockmaker: 'Crystal clocks never tick. They chime, softly.',
    shepherdess: 'Count the sheep if the road feels long. It helps.',
    glassblower: 'Frostmere glass is blown with aurora breath. Nearly.',
    apprentice: 'Mara says a map is a promise. I am keeping hers.',
    'lighthouse keeper': 'My lamp has guided nine hundred boats home.',
    'tea merchant': 'Desert mint tea. First cup free for cartographers.',
    falconer: 'Ash the falcon has seen the whole Reach from above.',
    stonemason: 'The cathedral stones remember the old kings.',
    violinist: 'Mistfen fireflies keep time better than drummers.',
    'harbor master': 'Coral Bay tides wait for no one. I make them wait.',
    'mushroom gatherer': 'The glowing ones are for looking, not eating.',
  };
  return lines[role] || 'Safe roads, traveller.';
}
