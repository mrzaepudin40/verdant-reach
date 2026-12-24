// Verdant Reach — world data and generation tests (Node test runner).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORLD, DISTRICTS, LANDMARKS, ROADS, QUESTS, NPC_ROLES } from '../game/src/data.js';
import { generateWorld, districtAt, isWater, biomeAt, nearRoad } from '../game/src/world.js';

test('continent scale: 9 districts, 14 landmarks, 12 quests, 20 townsfolk', () => {
  assert.equal(DISTRICTS.length, 9);
  assert.equal(LANDMARKS.length, 14);
  assert.equal(QUESTS.length, 12);
  assert.equal(NPC_ROLES.length, 20);
  assert.ok(WORLD.w >= 5000 && WORLD.h >= 3800);
});

test('every district, landmark and quest target sits inside the world', () => {
  for (const d of DISTRICTS) assert.ok(d.x > 0 && d.x < WORLD.w && d.y > 0 && d.y < WORLD.h, d.name);
  for (const l of LANDMARKS) assert.ok(l.x > 0 && l.x < WORLD.w && l.y > 0 && l.y < WORLD.h, l.name);
  for (const q of QUESTS) {
    assert.ok(q.target[0] > 0 && q.target[0] < WORLD.w, q.title);
    assert.ok(q.reward > 0, q.title);
  }
});

test('quest chain crosses the whole continent, not one corner', () => {
  const xs = QUESTS.map(q => q.target[0]), ys = QUESTS.map(q => q.target[1]);
  assert.ok(Math.max(...xs) - Math.min(...xs) > 3800, 'east-west span');
  assert.ok(Math.max(...ys) - Math.min(...ys) > 2600, 'north-south span');
  const names = new Set(QUESTS.map(q => q.targetName));
  assert.equal(names.size, 12);
});

test('road network connects every district centre', () => {
  const pts = ROADS.flat();
  for (const d of DISTRICTS) {
    const nearest = Math.min(...pts.map(([x, y]) => Math.hypot(x - d.x, y - d.y)));
    assert.ok(nearest < 120, `${d.name} nearest road vertex ${nearest}`);
  }
  assert.ok(ROADS.length >= 10);
});

test('world generation is deterministic and dense', () => {
  const a = generateWorld(), b = generateWorld();
  assert.equal(a.props.length, b.props.length);
  assert.deepEqual(a.props[10], b.props[10]);
  assert.ok(a.props.length > 1800, `props ${a.props.length}`);
  assert.equal(a.npcs.length, 20);
  assert.equal(a.shards.length, 72);
  assert.equal(a.vehicles.length, 5);
  assert.ok(a.foes.length > 50, `foes ${a.foes.length}`);
  const kinds = new Set(a.vehicles.map(v => v.kind));
  assert.deepEqual([...kinds].sort(), ['boat', 'horse', 'wagon']);
});

test('terrain logic: sea is water, towns are land, biomes resolve', () => {
  assert.equal(isWater(2600, 3800), true, 'southern sea');
  assert.equal(isWater(1620, 2520), true, 'Mirror Lake');
  for (const d of DISTRICTS) assert.equal(isWater(d.x, d.y), false, d.name);
  assert.equal(biomeAt(2600, 3800), 'water');
  assert.equal(districtAt(760, 3180).id, 'lumen');
  assert.equal(districtAt(4280, 860).id, 'mesa');
  assert.equal(nearRoad(2620, 2140), true, 'crossroads on road');
});

test('townsfolk have names, roles and lines; foes stay out of towns', () => {
  const w = generateWorld();
  for (const n of w.npcs) { assert.ok(n.name && n.role && n.line.length > 10, n.name); }
  for (const f of w.foes) {
    const d = districtAt(f.x, f.y);
    assert.ok(Math.hypot(f.x - d.x, f.y - d.y) >= 290, 'foe too close to town');
  }
});
