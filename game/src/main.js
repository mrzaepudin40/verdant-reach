// Verdant Reach — The Cartographer's Road.
// One continuous open world: 9 districts, 14 landmarks, a 12-task atlas
// chain, townsfolk to talk to, wildlife to fight, star shards to gather,
// and a wagon, horses and a boat to cross the continent with.
// Controls: WASD/arrows move, Shift run/boost, E talk/ride, mouse aim,
// click or Space attack, M atlas map, Esc close map.
import { WORLD, DISTRICTS, LANDMARKS, ROADS, QUESTS } from './data.js';
import { generateWorld, districtAt, isWater, isIce, biomeAt } from './world.js';
import { drawWorld, drawHud, drawFullMap } from './render.js';
import { initAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = 1280, H = 720;
function resize() {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize); resize();

const world = generateWorld();
const game = {
  world, time: 0, dayT: 0.36, day: 1, weather: 'clear', weatherT: 40,
  cam: { x: 760, y: 3180 }, mounted: null, mapOpen: false,
  questIndex: 0, quest: QUESTS[0], route: [], banner: null, dialogue: null,
  prompt: '', toast: '', toastT: 0, district: DISTRICTS[0], started: false,
  player: {
    x: 820, y: 3220, dir: -0.6, walk: 0, swing: 0, hp: 100, maxHp: 100,
    stamina: 100, coins: 25, shards: 0, discovered: new Set(), hurtCd: 0,
  },
};
window.__game = game; // handy for play-testing and screenshot staging

const keys = new Set();
let mouse = { x: W / 2, y: H / 2, down: false };
window.addEventListener('keydown', e => {
  keys.add(e.key.toLowerCase()); initAudio(); game.started = true;
  if (e.key.toLowerCase() === 'm') game.mapOpen = !game.mapOpen;
  if (e.key === 'Escape') game.mapOpen = false;
  if (e.key.toLowerCase() === 'e') interact();
  if (e.key === ' ') { attack(); e.preventDefault(); }
});
window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
canvas.addEventListener('mousedown', () => { initAudio(); game.started = true; attack(); });

// Route = player -> nearest road point -> along roads -> target.
// Simple graph over road vertices is plenty for guidance.
function computeRoute() {
  const q = game.quest; if (!q) { game.route = []; return; }
  const p = game.player;
  const nodes = [];
  ROADS.forEach(road => road.forEach(pt => nodes.push(pt)));
  const nearest = (x, y) => {
    let bi = 0, bd = Infinity;
    nodes.forEach((n, i) => { const d = Math.hypot(n[0] - x, n[1] - y); if (d < bd) { bd = d; bi = i; } });
    return bi;
  };
  const start = nearest(p.x, p.y), goal = nearest(q.target[0], q.target[1]);
  const adj = nodes.map(() => []);
  let base = 0;
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const a = base + i, b = base + i + 1;
      const d = Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]);
      adj[a].push([b, d]); adj[b].push([a, d]);
    }
    base += road.length;
  }
  // connect near-duplicate vertices (shared junctions)
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const d = Math.hypot(nodes[i][0] - nodes[j][0], nodes[i][1] - nodes[j][1]);
    if (d < 260) { adj[i].push([j, d]); adj[j].push([i, d]); }
  }
  const dist = nodes.map(() => Infinity), prev = nodes.map(() => -1), done = new Set();
  dist[start] = 0;
  while (done.size < nodes.length) {
    let u = -1, bd = Infinity;
    dist.forEach((d, i) => { if (!done.has(i) && d < bd) { bd = d; u = i; } });
    if (u < 0 || u === goal) break;
    done.add(u);
    for (const [v, d] of adj[u]) if (dist[u] + d < dist[v]) { dist[v] = dist[u] + d; prev[v] = u; }
  }
  const path = []; let cur = goal;
  while (cur >= 0) { path.unshift(nodes[cur]); if (cur === start) break; cur = prev[cur]; }
  game.route = [[p.x, p.y], ...path, q.target];
}
computeRoute();
let routeT = 0;

function toast(text) { game.toast = text; game.toastT = 3.2; }
function banner(text, sub) { game.banner = { text, sub, t: 3.4 }; }

function interact() {
  const p = game.player;
  if (game.mounted) {
    const v = game.mounted; game.mounted = null;
    p.x = v.x + Math.cos(v.dir + Math.PI / 2) * 46;
    p.y = v.y + Math.sin(v.dir + Math.PI / 2) * 46;
    if (isWater(p.x, p.y) && v.kind !== 'boat') { p.x = v.x; p.y = v.y + 50; }
    toast(`Dismounted ${v.name}`); computeRoute(); return;
  }
  for (const v of world.vehicles) {
    if (Math.hypot(v.x - p.x, v.y - p.y) < 86) {
      game.mounted = v; p.x = v.x; p.y = v.y; p.dir = v.dir;
      sfx.mount(); toast(`Riding ${v.name} — WASD drive, Shift boost, E dismount`);
      computeRoute(); return;
    }
  }
  for (const n of world.npcs) {
    if (Math.hypot(n.x - p.x, n.y - p.y) < 78) {
      game.dialogue = { name: `${n.name} · ${n.role}`, line: n.line, t: 5 };
      if (game.quest && n.name === game.quest.giver) {
        game.dialogue.line = `${game.quest.task}. Follow the golden route on your map, traveller.`;
      }
      return;
    }
  }
}

function attack() {
  const p = game.player;
  if (game.mounted || p.swing > 0) return;
  p.swing = 1; sfx.swing();
  const aim = Math.atan2(mouse.y - H / 2, mouse.x - W / 2);
  p.dir = aim;
  for (const f of world.foes) {
    if (f.hp <= 0) continue;
    const d = Math.hypot(f.x - p.x, f.y - p.y);
    const a = Math.atan2(f.y - p.y, f.x - p.x);
    let da = Math.abs(((a - aim) % 6.283 + 9.425) % 6.283 - 3.142);
    if (d < 96 && da < 1.15) {
      f.hp -= 16; f.hit = 0.25; sfx.hit();
      f.x += Math.cos(a) * 26; f.y += Math.sin(a) * 26;
      if (f.hp <= 0) {
        p.coins += 9; sfx.coin();
        toast(`Defeated ${f.kind} · +9 coins`);
        setTimeout(() => { f.hp = f.maxHp; f.x += 300; }, 45000);
      }
    }
  }
}

function completeQuest() {
  const q = game.quest, p = game.player;
  p.coins += q.reward; sfx.quest();
  game.questIndex++;
  if (game.questIndex >= QUESTS.length) {
    game.quest = null; game.route = [];
    banner('★ THE ATLAS IS COMPLETE ★', `All 12 tasks done · ${p.coins} coins · the Reach is charted`);
  } else {
    game.quest = QUESTS[game.questIndex];
    banner(`Task complete: ${q.title}`, `+${q.reward} coins · Next: ${game.quest.title} — ${game.quest.task}`);
    computeRoute();
  }
}

let last = performance.now(), stepSfxT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt);
  drawWorld(ctx, game, W, H);
  if (game.mapOpen) drawFullMap(ctx, game, W, H);
  else drawHud(ctx, game, W, H);
  if (!game.started && !game.mapOpen) drawTitle();
  requestAnimationFrame(frame);
}

function drawTitle() {
  ctx.fillStyle = 'rgba(10,18,26,0.45)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a'; ctx.font = '900 64px Georgia, serif';
  ctx.fillText('VERDANT REACH', W / 2, H / 2 - 92, W - 80);
  ctx.fillStyle = '#e8f2e4'; ctx.font = '700 22px Georgia, serif';
  ctx.fillText('— The Cartographer’s Road —', W / 2, H / 2 - 54);
  ctx.font = '600 17px system-ui'; ctx.fillStyle = '#fff';
  ctx.fillText('Chart 9 districts and 14 landmarks across one open continent.', W / 2, H / 2 - 8, W - 80);
  ctx.fillText('Walk, ride a horse, drive a wagon, sail the ferry skiff.', W / 2, H / 2 + 20, W - 80);
  ctx.fillStyle = '#ffe9a8'; ctx.font = '800 19px system-ui';
  ctx.fillText('Press any key or click to begin · WASD move · E talk/ride · M atlas', W / 2, H / 2 + 66, W - 80);
}

function update(dt) {
  const p = game.player;
  game.time += dt;
  game.dayT += dt / 240; // a full day every four minutes
  if (game.dayT >= 1) { game.dayT -= 1; game.day++; }
  game.weatherT -= dt;
  if (game.weatherT <= 0) {
    game.weatherT = 35 + Math.random() * 40;
    const b = biomeAt(p.x, p.y);
    game.weather = (b === 'marsh' || b === 'forest') && Math.random() < 0.55 ? 'rain' : 'clear';
  }
  if (game.banner) { game.banner.t -= dt; if (game.banner.t <= 0) game.banner = null; }
  if (game.dialogue) { game.dialogue.t -= dt; if (game.dialogue.t <= 0) game.dialogue = null; }
  if (game.toastT > 0) { game.toastT -= dt; if (game.toastT <= 0) game.toast = ''; }
  if (p.swing > 0) p.swing = Math.max(0, p.swing - dt * 3.2);
  if (p.hurtCd > 0) p.hurtCd -= dt;

  // --- movement input
  let mx = 0, my = 0;
  if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
  if (keys.has('d') || keys.has('arrowright')) mx += 1;
  if (keys.has('w') || keys.has('arrowup')) my -= 1;
  if (keys.has('s') || keys.has('arrowdown')) my += 1;
  const moving = mx !== 0 || my !== 0;
  const boost = keys.has('shift');

  if (game.mounted) {
    const v = game.mounted;
    const maxSpeed = v.kind === 'boat' ? 330 : v.kind === 'horse' ? 430 : 400;
    if (moving) {
      const target = Math.atan2(my, mx);
      let da = ((target - v.dir) % 6.283 + 9.425) % 6.283 - 3.142;
      v.dir += Math.max(-2.6 * dt, Math.min(2.6 * dt, da * 4 * dt));
      v.speed = Math.min(maxSpeed * (boost ? 1.45 : 1), v.speed + 420 * dt);
    } else v.speed = Math.max(0, v.speed - 300 * dt);
    const nx = v.x + Math.cos(v.dir) * v.speed * dt;
    const ny = v.y + Math.sin(v.dir) * v.speed * dt;
    const water = isWater(nx, ny);
    if ((v.kind === 'boat') === water || isIce(nx, ny)) { v.x = nx; v.y = ny; }
    else v.speed *= 0.4;
    v.x = Math.max(70, Math.min(WORLD.w - 70, v.x));
    v.y = Math.max(70, Math.min(WORLD.h - 70, v.y));
    p.x = v.x; p.y = v.y; p.dir = v.dir;
  } else if (moving) {
    const len = Math.hypot(mx, my); mx /= len; my /= len;
    const running = boost && p.stamina > 1;
    let speed = running ? 335 : 205;
    if (isWater(p.x, p.y)) speed *= 0.45; // wading / swimming slowly
    if (isIce(p.x, p.y)) speed *= 1.25;   // skating the ice lake
    p.dir = Math.atan2(my, mx);
    p.x = Math.max(50, Math.min(WORLD.w - 50, p.x + mx * speed * dt));
    p.y = Math.max(50, Math.min(WORLD.h - 50, p.y + my * speed * dt));
    p.walk += dt * (running ? 13 : 9.5);
    p.stamina = Math.max(0, p.stamina - (running ? 22 * dt : -14 * dt));
    stepSfxT -= dt;
    if (stepSfxT <= 0) { stepSfxT = running ? 0.26 : 0.36; sfx.step(); }
  } else {
    p.stamina = Math.min(100, p.stamina + 20 * dt);
  }

  // camera follows with a gentle lag, clamped to the continent
  game.cam.x += (p.x - game.cam.x) * Math.min(1, dt * 4.5);
  game.cam.y += (p.y - game.cam.y) * Math.min(1, dt * 4.5);
  game.cam.x = Math.max(W / 2 - 200, Math.min(WORLD.w - W / 2 + 200, game.cam.x));
  game.cam.y = Math.max(H / 2 - 160, Math.min(WORLD.h - H / 2 + 160, game.cam.y));

  // district discovery banner
  const d = districtAt(p.x, p.y);
  if (d.id !== game.district.id && Math.hypot(p.x - d.x, p.y - d.y) < d.r) {
    game.district = d;
    banner(d.name, d.blurb);
  }
  for (const lm of LANDMARKS) {
    if (!p.discovered.has(lm.id) && Math.hypot(lm.x - p.x, lm.y - p.y) < 190) {
      p.discovered.add(lm.id); p.coins += 15; sfx.discover();
      toast(`◆ Landmark discovered: ${lm.name} · +15 coins (${p.discovered.size}/14)`);
    }
  }
  for (const s of world.shards) {
    if (!s.taken && Math.hypot(s.x - p.x, s.y - p.y) < 44) {
      s.taken = true; p.shards++; p.coins += 5; sfx.shard();
      toast(`★ Star shard ${p.shards}/72 · +5 coins`);
    }
  }
  if (game.quest && Math.hypot(game.quest.target[0] - p.x, game.quest.target[1] - p.y) < 120) {
    completeQuest();
  }
  routeT -= dt;
  if (routeT <= 0) { routeT = 1.2; computeRoute(); }

  // --- townsfolk wander their streets
  for (const n of world.npcs) {
    n.wait -= dt;
    if (n.wait <= 0) {
      const home = DISTRICTS.find(dd => dd.id === n.home);
      n.tx = home.x + (Math.random() - 0.5) * 520;
      n.ty = home.y + (Math.random() - 0.5) * 400;
      n.wait = 2.5 + Math.random() * 4;
    }
    const dx = n.tx - n.x, dy = n.ty - n.y, dd = Math.hypot(dx, dy);
    if (dd > 8 && !isWater(n.tx, n.ty)) {
      n.dir = Math.atan2(dy, dx);
      n.x += dx / dd * 52 * dt; n.y += dy / dd * 52 * dt;
      n.walk += dt * 8;
    }
  }
  // --- wildlife: wander, chase when close, bite on contact
  for (const f of world.foes) {
    if (f.hp <= 0) continue;
    if (f.hit > 0) f.hit -= dt;
    const dp = Math.hypot(p.x - f.x, p.y - f.y);
    f.wait -= dt;
    if (dp < 300 && !game.mounted) { f.tx = p.x; f.ty = p.y; }
    else if (f.wait <= 0) {
      f.tx = f.x + (Math.random() - 0.5) * 360;
      f.ty = f.y + (Math.random() - 0.5) * 360;
      f.wait = 2 + Math.random() * 3;
    }
    const dx = f.tx - f.x, dy = f.ty - f.y, dd = Math.hypot(dx, dy);
    if (dd > 10 && !isWater(f.tx, f.ty)) {
      const sp = dp < 300 && !game.mounted ? 118 : 46;
      f.dir = Math.atan2(dy, dx);
      f.x += dx / dd * sp * dt; f.y += dy / dd * sp * dt;
      f.walk += dt * 9;
    }
    if (dp < 44 && p.hurtCd <= 0 && !game.mounted) {
      p.hp -= 7; p.hurtCd = 0.9; sfx.hurt();
      toast(`A ${f.kind} bites you! Click to fight back`);
      if (p.hp <= 0) {
        p.hp = p.maxHp; p.coins = Math.max(0, p.coins - 20);
        p.x = game.district.x; p.y = game.district.y;
        banner('You wake at the inn', 'The Reach is kind to cartographers · −20 coins');
        computeRoute();
      }
    }
  }
  // passive healing in towns
  if (Math.hypot(p.x - game.district.x, p.y - game.district.y) < 380)
    p.hp = Math.min(p.maxHp, p.hp + 2.2 * dt);

  // context prompt
  game.prompt = '';
  if (!game.mounted) {
    for (const v of world.vehicles)
      if (Math.hypot(v.x - p.x, v.y - p.y) < 86) game.prompt = `E — ride the ${v.name}`;
    if (!game.prompt) for (const n of world.npcs)
      if (Math.hypot(n.x - p.x, n.y - p.y) < 78) game.prompt = `E — talk to ${n.name}`;
  }
}

// ---------------- screenshot staging (?shot=1..4) ----------------
// Deterministic scenes for the entry screenshots: each one proves the map,
// character, route, landmarks, task and a way to cross the world at once.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  game.started = true;
  const p = game.player;
  const stage = (x, y, dir, questIndex, opts = {}) => {
    p.x = x; p.y = y; p.dir = dir; p.walk = 1.2;
    game.cam.x = x; game.cam.y = y;
    game.questIndex = questIndex; game.quest = QUESTS[questIndex];
    game.district = districtAt(x, y);
    p.coins = opts.coins ?? 340; p.shards = opts.shards ?? 23;
    p.discovered = new Set(LANDMARKS.slice(0, opts.found ?? 6).map(l => l.id));
    game.dayT = opts.dayT ?? 0.38; game.weather = opts.weather ?? 'clear';
    if (opts.mount) {
      const v = world.vehicles[opts.mount];
      v.x = x; v.y = y; v.dir = dir; v.speed = 260;
      game.mounted = v;
    }
    if (opts.dialogue) game.dialogue = { ...opts.dialogue, t: 99 };
    if (opts.banner) game.banner = { ...opts.banner, t: 99 };
    if (opts.map) game.mapOpen = true;
    computeRoute();
  };
  if (shot === '1') // cover: driving the wagon out of Port Lumen, lighthouse + route + task
    stage(1180, 3040, -0.35, 1, { mount: 0, found: 3, shards: 9, coins: 145,
      banner: { text: 'Port Lumen', sub: 'Fishing harbor, lighthouse and the ferry quay' } });
  if (shot === '2') // desert road to Sunspire Arch, canyon bridge country
    stage(4140, 900, -0.5, 6, { mount: 3, found: 8, shards: 31, coins: 512, dayT: 0.42 });
  if (shot === '3') // on foot in Frostmere at dusk, aurora shrine task, NPC talk
    stage(2560, 560, -1.2, 4, { found: 6, shards: 24, coins: 388, dayT: 0.72,
      dialogue: { name: 'Sister Yuki · shrine keeper', line: 'Cross the snowfield to the Aurora Shrine. Follow the golden route on your map, traveller.' } });
  if (shot === '4') // the full atlas: whole continent, roads, route, landmarks
    stage(820, 3160, -0.4, 6, { map: true, found: 13, shards: 58, coins: 940, dayT: 0.4 });
}
requestAnimationFrame(frame);
