// Verdant Reach — world data and generation tests (Node test runner).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORLD, DISTRICTS, LANDMARKS, ROADS, QUESTS, ERRANDS, NPC_ROLES } from '../game/src/data.js';
import { generateWorld, districtAt, isWater, isRiver, biomeAt, nearRoad } from '../game/src/world.js';

test('continent scale: 12 districts, 24 landmarks, 21 quests, 36 townsfolk', () => {
  assert.equal(DISTRICTS.length, 12);
  assert.equal(LANDMARKS.length, 24);
  assert.equal(QUESTS.length, 21);
  assert.equal(ERRANDS.length, 8);
  assert.equal(NPC_ROLES.length, 36);
  assert.ok(WORLD.w >= 5000 && WORLD.h >= 3800);
  const biomes = new Set(DISTRICTS.map(d => d.biome));
  assert.equal(biomes.size, 12, 'every district has its own biome');
});

test('every district, landmark and quest target sits inside the world', () => {
  for (const d of DISTRICTS) assert.ok(d.x > 0 && d.x < WORLD.w && d.y > 0 && d.y < WORLD.h, d.name);
  const districtIds = new Set(DISTRICTS.map(d => d.id));
  for (const l of LANDMARKS) {
    assert.ok(l.x > 0 && l.x < WORLD.w && l.y > 0 && l.y < WORLD.h, l.name);
    assert.ok(districtIds.has(l.district), `${l.name} district`);
  }
  for (const q of [...QUESTS, ...ERRANDS]) {
    assert.ok(q.target[0] > 0 && q.target[0] < WORLD.w, q.title || q.task);
    assert.ok(q.target[1] > 0 && q.target[1] < WORLD.h, q.title || q.task);
    assert.ok(q.reward > 0, q.title || q.task);
  }
  // every quest target is a named landmark, so the atlas can label it
  const landmarkNames = new Set(LANDMARKS.map(l => l.name));
  for (const q of QUESTS) assert.ok(landmarkNames.has(q.targetName), q.targetName);
});

test('quest chain crosses the whole continent, not one corner', () => {
  const xs = QUESTS.map(q => q.target[0]), ys = QUESTS.map(q => q.target[1]);
  assert.ok(Math.max(...xs) - Math.min(...xs) > 3800, 'east-west span');
  assert.ok(Math.max(...ys) - Math.min(...ys) > 2800, 'north-south span');
  const names = new Set(QUESTS.map(q => q.targetName));
  assert.equal(names.size, QUESTS.length, 'no repeated quest target');
  // the chain is continuous: each task starts where the last one ended
  for (let i = 1; i < QUESTS.length; i++)
    assert.deepEqual(QUESTS[i].at, QUESTS[i - 1].target, QUESTS[i].title);
});

test('road network connects every district centre', () => {
  const pts = ROADS.flat();
  for (const d of DISTRICTS) {
    const nearest = Math.min(...pts.map(([x, y]) => Math.hypot(x - d.x, y - d.y)));
    assert.ok(nearest < 120, `${d.name} nearest road vertex ${nearest}`);
  }
  assert.ok(ROADS.length >= 15);
});

test('world generation is deterministic and dense', () => {
  const a = generateWorld(), b = generateWorld();
  assert.equal(a.props.length, b.props.length);
  assert.deepEqual(a.props[10], b.props[10]);
  assert.deepEqual(a.props[a.props.length - 1], b.props[b.props.length - 1]);
  assert.ok(a.props.length > 3600, `props ${a.props.length}`);
  assert.equal(a.npcs.length, 36);
  assert.equal(a.shards.length, 120);
  assert.equal(a.vehicles.length, 9);
  assert.ok(a.foes.length > 100, `foes ${a.foes.length}`);
  const kinds = new Set(a.vehicles.map(v => v.kind));
  assert.deepEqual([...kinds].sort(), ['balloon', 'boat', 'horse', 'raft', 'sled', 'wagon']);
  const propKinds = new Set(a.props.map(p => p.kind));
  for (const k of ['house', 'stall', 'lamp', 'field', 'campfire', 'milepost', 'tent', 'statue', 'well'])
    assert.ok(propKinds.has(k), `prop kind ${k}`);
  // every landmark structure is placed in the world exactly once
  for (const lm of LANDMARKS)
    assert.equal(a.props.filter(p => p.landmark === lm.id).length, 1, lm.name);
});

test('terrain logic: sea and river are water, towns are land, biomes resolve', () => {
  assert.equal(isWater(2600, 3800), true, 'southern sea');
  assert.equal(isWater(1620, 2520), true, 'Mirror Lake');
  assert.equal(isRiver(1700, 3020), true, 'River Lumen');
  assert.equal(isWater(1700, 3020), true, 'river is sailable water');
  for (const d of DISTRICTS) assert.equal(isWater(d.x, d.y), false, d.name);
  assert.equal(biomeAt(2600, 3800), 'water');
  assert.equal(districtAt(760, 3180).id, 'lumen');
  assert.equal(districtAt(4280, 860).id, 'mesa');
  assert.equal(districtAt(1620, 2140).id, 'lakehaven');
  assert.equal(districtAt(3480, 1520).id, 'steppe');
  assert.equal(districtAt(3380, 3300).id, 'coral');
  assert.equal(nearRoad(2620, 2140), true, 'crossroads on road');
});

test('townsfolk: three per district, named, with roles and lines', () => {
  const w = generateWorld();
  const perDistrict = {};
  for (const n of w.npcs) {
    assert.ok(n.name && n.role && n.line.length > 10, n.name);
    perDistrict[n.home] = (perDistrict[n.home] || 0) + 1;
  }
  for (const d of DISTRICTS) assert.equal(perDistrict[d.id], 3, d.name);
  const names = new Set(w.npcs.map(n => n.name));
  for (const q of QUESTS) assert.ok(names.has(q.giver), `quest giver ${q.giver}`);
  for (const e of ERRANDS) assert.ok(names.has(e.giver), `errand giver ${e.giver}`);
  for (const f of w.foes) {
    const d = districtAt(f.x, f.y);
    assert.ok(Math.hypot(f.x - d.x, f.y - d.y) >= 290, 'foe too close to town');
  }
});
