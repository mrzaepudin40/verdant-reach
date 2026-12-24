// Deterministic world generation: terrain, props, people, wildlife, shards.
// A fixed seed means every player (and every screenshot) sees the same
// continent, and the tests can assert exact counts.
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

// Water: the southern sea, the western lake, the Mistfen river, ice lake.
export function isWater(x, y) {
  if (y > 3520 - Math.sin(x / 420) * 60) return true;                    // southern sea
  const lake = ((x - 1620) / 430) ** 2 + ((y - 2520) / 300) ** 2;
  if (lake < 1) return true;                                             // Mirror Lake
  const fen = ((x - 4620) / 360) ** 2 + ((y - 3300) / 260) ** 2;
  if (fen < 1) return true;                                              // fen pool
  if (x < 180 + Math.sin(y / 380) * 50) return true;                     // western shore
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
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      if (Math.hypot(x - (ax + dx * t), y - (ay + dy * t)) < pad) return true;
    }
  }
  return false;
}

const PROP_KINDS = {
  coast:   ['palm', 'house', 'lamp', 'crate', 'palm', 'house', 'rock'],
  meadow:  ['oak', 'wheat', 'fence', 'oak', 'flower', 'house', 'sheep'],
  forest:  ['pine', 'pine', 'pine', 'oak', 'rock', 'stump', 'house'],
  snow:    ['snowpine', 'snowpine', 'rock', 'ice', 'house', 'lamp'],
  desert:  ['cactus', 'rock', 'mesa', 'cactus', 'bones', 'house'],
  crystal: ['crystal', 'crystal', 'rock', 'crystal', 'house', 'lamp'],
  marsh:   ['reed', 'willow', 'reed', 'house', 'lamp', 'rock'],
  farm:    ['orchard', 'wheat', 'fence', 'house', 'oak', 'flower'],
  ruins:   ['pillar', 'rock', 'pillar', 'oak', 'bones', 'lamp'],
};

export function generateWorld(seed = 20261224) {
  const rng = makeRng(seed);
  const props = [];
  // Town buildings first: a ring of houses around every district centre so
  // each settlement reads as a place, not a label.
  for (const d of DISTRICTS) {
    const houses = 14;
    for (let i = 0; i < houses; i++) {
      const a = (i / houses) * Math.PI * 2 + rng() * 0.3;
      const r = 120 + rng() * 240;
      const x = d.x + Math.cos(a) * r, y = d.y + Math.sin(a) * r * 0.8;
      if (isWater(x, y) || nearRoad(x, y, 60)) continue;
      props.push({ kind: 'house', x, y, s: 0.9 + rng() * 0.5, hue: rng(), district: d.id });
    }
    for (let i = 0; i < 10; i++) {
      const x = d.x + (rng() - 0.5) * 560, y = d.y + (rng() - 0.5) * 440;
      if (isWater(x, y) || nearRoad(x, y, 40)) continue;
      props.push({ kind: 'lamp', x, y, s: 1, hue: rng(), district: d.id });
    }
  }
  // Wilderness scatter across the whole continent.
  for (let i = 0; i < 2600; i++) {
    const x = 120 + rng() * (WORLD.w - 240), y = 120 + rng() * (WORLD.h - 240);
    if (isWater(x, y) || isIce(x, y) || nearRoad(x, y, 42)) continue;
    const biome = biomeAt(x, y);
    const kinds = PROP_KINDS[biome] || PROP_KINDS.meadow;
    const kind = kinds[Math.floor(rng() * kinds.length)];
    if (kind === 'house' && Math.hypot(x - districtAt(x, y).x, y - districtAt(x, y).y) > 520) continue;
    props.push({ kind, x, y, s: 0.75 + rng() * 0.7, hue: rng(), district: districtAt(x, y).id });
  }
  // Landmark structures are props too, drawn bigger.
  for (const lm of LANDMARKS) props.push({ kind: lm.kind, x: lm.x, y: lm.y, s: 1.6, hue: 0.5, landmark: lm.id, name: lm.name });

  // People: two named townsfolk per district, wandering their home streets.
  const npcs = [];
  NPC_ROLES.forEach(([name, role, color], i) => {
    const d = DISTRICTS[i % DISTRICTS.length];
    npcs.push({
      name, role, color, home: d.id,
      x: d.x + (rng() - 0.5) * 420, y: d.y + (rng() - 0.5) * 320,
      tx: 0, ty: 0, wait: rng() * 3, dir: rng() * Math.PI * 2, walk: rng() * 6,
      line: pickLine(role, rng),
    });
  });

  // Wildlife that fights back, themed per biome.
  const foeKinds = { forest: 'wolf', desert: 'scorpion', snow: 'wraith', marsh: 'slime', crystal: 'golem', ruins: 'skeleton', meadow: 'boar', farm: 'boar', coast: 'crab' };
  const foes = [];
  for (let i = 0; i < 170; i++) {
    const x = 200 + rng() * (WORLD.w - 400), y = 200 + rng() * (WORLD.h - 400);
    if (isWater(x, y) || nearRoad(x, y, 90)) continue;
    const d = districtAt(x, y);
    if (Math.hypot(x - d.x, y - d.y) < 300) continue; // towns are safe
    foes.push({ kind: foeKinds[d.biome] || 'slime', x, y, hp: 30, maxHp: 30, dir: rng() * 6.28, walk: rng() * 6, tx: x, ty: y, wait: rng() * 2, hit: 0 });
  }

  // Star shards: the collectible layer, sprinkled along roads and wilds.
  const shards = [];
  for (let i = 0; i < 72; i++) {
    let x, y, tries = 0;
    do { x = 160 + rng() * (WORLD.w - 320); y = 160 + rng() * (WORLD.h - 320); tries++; }
    while ((isWater(x, y)) && tries < 20);
    shards.push({ x, y, taken: false, phase: rng() * 6.28 });
  }

  // Vehicles: a road wagon, a horse, and a harbor boat. E to board.
  const vehicles = [
    { kind: 'wagon', name: 'Road Wagon', x: 900, y: 3120, dir: -0.4, speed: 0, color: '#a05a2c' },
    { kind: 'horse', name: 'Horse "Biscuit"', x: 820, y: 2060, dir: 0.6, speed: 0, color: '#7a4a2b' },
    { kind: 'boat', name: 'Ferry Skiff', x: 980, y: 3500, dir: 0.2, speed: 0, color: '#3f6f9e' },
    { kind: 'wagon', name: 'Desert Wagon', x: 4200, y: 980, dir: 2.6, speed: 0, color: '#b07a3c' },
    { kind: 'horse', name: 'Horse "Pepper"', x: 2460, y: 3000, dir: -1.2, speed: 0, color: '#4a4a52' },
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
    fisher: 'Mirror Lake trout bite at dawn. So do I.',
    baker: 'Fresh ember buns! Warm as a hearth.',
    blacksmith: 'I can shoe a horse or mend a map case.',
    herbalist: 'Star shards glow where old roads remember feet.',
    stablehand: 'Biscuit the horse loves carrots and shortcuts.',
    miner: 'Crystal Hollow pays well if the golems let you.',
    bard: 'I am writing the ballad of whoever finishes the atlas.',
    ferryman: 'The skiff crosses where the road gives up.',
    miller: 'Windmill Downs grinds for nine districts.',
    hunter: 'Boars charge first. Step aside, then swing.',
    alchemist: 'Slime jelly, wraith frost, scorpion spice. All useful.',
    innkeeper: 'Beds, stew, and the best gossip on the south road.',
    watchman: 'Kingspire ruins are quiet. Too quiet, some nights.',
  };
  return lines[role] || 'Safe roads, traveller.';
}
