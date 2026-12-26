// Verdant Reach — The Cartographer's Road.
// One continuous open world: 12 districts, 24 landmarks, a 21-task atlas
// chain plus side errands, 36 townsfolk to talk to, wildlife to fight,
// 120 star shards to gather, fishing, and six ways to cross the continent:
// on foot, horse, wagon, boat, raft, frost sled and sky balloon.
// Controls: WASD/arrows move, Shift run/boost, E talk/ride, F fish,
// mouse aim, click or Space attack, M atlas map (click a charted district
// to fast-travel), Esc close map. Progress saves to localStorage.
import { WORLD, DISTRICTS, LANDMARKS, ROADS, QUESTS, ERRANDS } from './data.js';
import { generateWorld, districtAt, isWater, isIce, biomeAt } from './world.js';
import { drawWorld, drawHud, drawFullMap, atlasRect } from './render.js';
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
  errand: null, errandsDone: new Set(), visited: new Set(['lumen']), fishing: null,
  prompt: '', toast: '', toastT: 0, district: DISTRICTS[0], started: false,
  player: {
    x: 820, y: 3220, dir: -0.6, walk: 0, swing: 0, hp: 100, maxHp: 100,
    stamina: 100, coins: 25, shards: 0, discovered: new Set(), hurtCd: 0,
  },
};
window.__game = game; // handy for play-testing and screenshot staging
const isShot = new URLSearchParams(location.search).has('shot');
const SAVE_KEY = 'verdant-reach-save-v2';
function saveGame() {
  if (isShot) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      questIndex: game.questIndex, coins: game.player.coins, hp: game.player.hp,
      shards: game.world.shards.map((sh, i) => sh.taken ? i : -1).filter(i => i >= 0),
      discovered: [...game.player.discovered], visited: [...game.visited],
      errandsDone: [...game.errandsDone], day: game.day,
      x: game.player.x, y: game.player.y,
    }));
  } catch (e) { /* storage is optional */ }
}
(function loadGame() {
  if (isShot) return;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const sv = JSON.parse(raw);
    game.questIndex = Math.min(sv.questIndex || 0, QUESTS.length);
    game.quest = QUESTS[game.questIndex] || null;
    game.player.coins = sv.coins ?? 25;
    game.player.hp = sv.hp ?? 100;
    (sv.shards || []).forEach(i => { if (game.world.shards[i]) game.world.shards[i].taken = true; });
    game.player.shards = (sv.shards || []).length;
    game.player.discovered = new Set(sv.discovered || []);
    game.visited = new Set(sv.visited || ['lumen']);
    game.errandsDone = new Set(sv.errandsDone || []);
    game.day = sv.day || 1;
    if (sv.x) { game.player.x = sv.x; game.player.y = sv.y; game.cam.x = sv.x; game.cam.y = sv.y; }
    game.district = districtAt(game.player.x, game.player.y);
  } catch (e) { /* a fresh atlas is fine too */ }
})();

const keys = new Set();
let mouse = { x: W / 2, y: H / 2, down: false };
window.addEventListener('keydown', e => {
  keys.add(e.key.toLowerCase()); initAudio(); game.started = true;
  if (e.key.toLowerCase() === 'm') game.mapOpen = !game.mapOpen;
  if (e.key === 'Escape') game.mapOpen = false;
  if (e.key.toLowerCase() === 'e') interact();
  if (e.key.toLowerCase() === 'f') fish();
  if (e.key === ' ') { attack(); e.preventDefault(); }
});
window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
canvas.addEventListener('mousedown', e => {
  initAudio(); game.started = true;
  if (game.mapOpen) { atlasTravel(e.clientX, e.clientY); return; }
  attack();
});
function atlasTravel(mx, my) {
  const r = atlasRect(W, H);
  const wx = (mx - r.x) / r.w * WORLD.w, wy = (my - r.y) / r.h * WORLD.h;
  let best = null, bd = Infinity;
  for (const d of DISTRICTS) {
    const dist = Math.hypot(d.x - wx, d.y - wy);
    if (dist < bd) { bd = dist; best = d; }
  }
  if (!best || bd > 340) return;
  if (!game.visited.has(best.id)) { toast(`Chart ${best.name} on foot first, then the atlas can take you`); return; }
  if (best.id !== game.district.id) {
    if (game.player.coins < 10) { toast('Fast travel costs 10 coins — the road is free'); return; }
    game.player.coins -= 10;
  }
  const p = game.player;
  p.x = best.x; p.y = best.y + 60;
  if (game.mounted) { game.mounted.x = p.x; game.mounted.y = p.y; game.mounted.speed = 0; }
  game.cam.x = p.x; game.cam.y = p.y; game.district = best; game.mapOpen = false;
  sfx.travel(); banner(best.name, best.blurb); computeRoute(); saveGame();
}
function nearWater(x, y) {
  for (let a = 0; a < 8; a++)
    if (isWater(x + Math.cos(a * 0.785) * 84, y + Math.sin(a * 0.785) * 84)) return true;
  return isWater(x, y);
}
function fish() {
  const p = game.player;
  if (game.mounted) return;
  if (game.fishing) {
    if (game.fishing.phase === 'bite') {
      const catchCoins = 6 + Math.floor(Math.random() * 13);
      p.coins += catchCoins; sfx.fish();
      toast(`🎣 Caught a silver trout! +${catchCoins} coins`);
      game.fishing = null; saveGame();
    } else { game.fishing = null; toast('Reeled in too soon — the fish shrug'); }
    return;
  }
  if (!nearWater(p.x, p.y)) { toast('Find water first — lake, river or sea'); return; }
  game.fishing = { phase: 'wait', t: 1.1 + Math.random() * 1.6 };
  sfx.plip(); toast('🎣 Line cast… wait for the bite, then press F');
}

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
      const errand = ERRANDS.find(e2 => e2.giver === n.name);
      if (!game.errand && errand && !game.errandsDone.has(errand.giver)) {
        game.errand = errand;
        game.dialogue.line = `Errand for you: ${errand.task}. It pays ${errand.reward} coins — tracked under your task.`;
        sfx.errand();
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
    banner('★ THE ATLAS IS COMPLETE ★', `All ${QUESTS.length} tasks done · ${p.coins} coins · the Reach is charted`);
  } else {
    game.quest = QUESTS[game.questIndex];
    banner(`Task complete: ${q.title}`, `+${q.reward} coins · Next: ${game.quest.title} — ${game.quest.task}`);
    computeRoute();
  }
  saveGame();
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
  ctx.fillText('Chart 12 districts and 24 landmarks across one open continent.', W / 2, H / 2 - 8, W - 80);
  ctx.fillText('Walk, ride, drive, sail, sled — or fly the sky balloon.', W / 2, H / 2 + 20, W - 80);
  ctx.fillStyle = '#ffe9a8'; ctx.font = '800 19px system-ui';
  ctx.fillText('Press any key or click to begin · WASD move · E talk/ride · M atlas', W / 2, H / 2 + 66, W - 80);
}

function update(dt) {
  const p = game.player;
  game.time += dt;
  if (!isShot) { // screenshot staging freezes the clock and the weather
    game.dayT += dt / 240; // a full day every four minutes
    if (game.dayT >= 1) { game.dayT -= 1; game.day++; }
    game.weatherT -= dt;
  }
  if (game.weatherT <= 0) {
    game.weatherT = 35 + Math.random() * 40;
    const b = biomeAt(p.x, p.y);
    const roll = Math.random();
    game.weather =
      b === 'snow' && roll < 0.62 ? 'snow' :
      (b === 'desert' || b === 'steppe') && roll < 0.36 ? 'dust' :
      (b === 'marsh' || b === 'lake') && roll < 0.42 ? 'fog' :
      (b === 'marsh' || b === 'forest' || b === 'crystal') && roll < 0.5 ? 'rain' : 'clear';
  }
  if (game.banner) { game.banner.t -= dt; if (game.banner.t <= 0) game.banner = null; }
  if (game.dialogue) { game.dialogue.t -= dt; if (game.dialogue.t <= 0) game.dialogue = null; }
  if (game.toastT > 0) { game.toastT -= dt; if (game.toastT <= 0) game.toast = ''; }
  if (game.fishing) {
    game.fishing.t -= dt;
    if (game.fishing.phase === 'wait' && game.fishing.t <= 0) {
      game.fishing = { phase: 'bite', t: 0.85 };
      sfx.plip(); toast('🎣 Bite! Press F now!');
    } else if (game.fishing.phase === 'bite' && game.fishing.t <= 0) {
      game.fishing = null; toast('It slipped away… cast again with F');
    }
  }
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
    const maxSpeed = { boat: 330, raft: 265, horse: 430, wagon: 400, balloon: 315,
      sled: (isIce(v.x, v.y) || biomeAt(v.x, v.y) === 'snow') ? 475 : 325 }[v.kind] ?? 380;
    if (moving) {
      const target = Math.atan2(my, mx);
      let da = ((target - v.dir) % 6.283 + 9.425) % 6.283 - 3.142;
      v.dir += Math.max(-2.6 * dt, Math.min(2.6 * dt, da * 4 * dt));
      v.speed = Math.min(maxSpeed * (boost ? 1.45 : 1), v.speed + 420 * dt);
    } else if (!isShot) v.speed = Math.max(0, v.speed - 300 * dt);
    const nx = isShot ? v.x : v.x + Math.cos(v.dir) * v.speed * dt;
    const ny = isShot ? v.y : v.y + Math.sin(v.dir) * v.speed * dt;
    const water = isWater(nx, ny);
    const floats = v.kind === 'boat' || v.kind === 'raft';
    const passable = v.kind === 'balloon' ? true
      : floats ? water
      : !water || isIce(nx, ny);
    if (passable) { v.x = nx; v.y = ny; }
    else v.speed *= 0.4;
    if (Math.abs(v.speed) > 60) { // travel sounds: hooves, splashes, bells
      stepSfxT -= dt;
      if (stepSfxT <= 0) {
        stepSfxT = v.kind === 'balloon' ? 1.6 : 0.34;
        if (floats) sfx.splash(); else if (v.kind === 'balloon' || v.kind === 'sled') sfx.bell(); else sfx.hoof();
      }
    }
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
  if (!isShot) {
    game.cam.x += (p.x - game.cam.x) * Math.min(1, dt * 4.5);
    game.cam.y += (p.y - game.cam.y) * Math.min(1, dt * 4.5);
  }
  game.cam.x = Math.max(W / 2 - 200, Math.min(WORLD.w - W / 2 + 200, game.cam.x));
  game.cam.y = Math.max(H / 2 - 160, Math.min(WORLD.h - H / 2 + 160, game.cam.y));

  // district discovery banner
  const d = districtAt(p.x, p.y);
  if (d.id !== game.district.id && Math.hypot(p.x - d.x, p.y - d.y) < d.r) {
    game.district = d;
    const first = !game.visited.has(d.id);
    game.visited.add(d.id);
    banner(d.name, first ? `${d.blurb} · district ${game.visited.size}/${DISTRICTS.length} charted` : d.blurb);
    if (first) { sfx.discover(); saveGame(); }
  }
  for (const lm of LANDMARKS) {
    if (!p.discovered.has(lm.id) && Math.hypot(lm.x - p.x, lm.y - p.y) < 190) {
      p.discovered.add(lm.id); p.coins += 15; sfx.discover();
      toast(`◆ Landmark discovered: ${lm.name} · +15 coins (${p.discovered.size}/${LANDMARKS.length})`);
      saveGame();
    }
  }
  for (const s of world.shards) {
    if (!s.taken && Math.hypot(s.x - p.x, s.y - p.y) < 44) {
      s.taken = true; p.shards++; p.coins += 5; sfx.shard();
      toast(`★ Star shard ${p.shards}/${world.shards.length} · +5 coins`);
    }
  }
  if (game.quest && Math.hypot(game.quest.target[0] - p.x, game.quest.target[1] - p.y) < 120) {
    completeQuest();
  }
  if (game.errand && Math.hypot(game.errand.target[0] - p.x, game.errand.target[1] - p.y) < 115) {
    p.coins += game.errand.reward;
    game.errandsDone.add(game.errand.giver);
    sfx.errand();
    toast(`✉ Errand done: ${game.errand.task} · +${game.errand.reward} coins`);
    game.errand = null; saveGame();
  }
  routeT -= dt;
  if (routeT <= 0) { routeT = 1.2; computeRoute(); }

  // --- townsfolk wander their streets (frozen for screenshot staging)
  for (const n of isShot ? [] : world.npcs) {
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
  for (const f of isShot ? [] : world.foes) {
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
    if (!game.prompt && nearWater(p.x, p.y)) game.prompt = 'F — cast a fishing line';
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
    game.cam.x = opts.camX ?? x; game.cam.y = opts.camY ?? y;
    game.questIndex = questIndex; game.quest = QUESTS[questIndex];
    game.district = districtAt(x, y);
    p.coins = opts.coins ?? 340; p.shards = opts.shards ?? 23;
    p.discovered = new Set(LANDMARKS.slice(0, opts.found ?? 6).map(l => l.id));
    game.visited = new Set(DISTRICTS.slice(0, opts.visited ?? 9).map(d => d.id));
    game.errand = opts.errand ? ERRANDS[opts.errand] : null;
    game.dayT = opts.dayT ?? 0.38; game.weather = opts.weather ?? 'clear';
    game.day = opts.day ?? 3;
    if (opts.mount !== undefined) {
      const v = world.vehicles[opts.mount];
      v.x = x; v.y = y; v.dir = dir; v.speed = 260;
      game.mounted = v;
    }
    // park extra vehicles in frame and gather named townsfolk nearby
    for (const [idx, vx, vy, vdir] of opts.park || []) {
      const v = world.vehicles[idx];
      v.x = vx; v.y = vy; v.dir = vdir; v.speed = 0;
    }
    for (const [name, nx, ny] of opts.npcs || []) {
      const n = world.npcs.find(nn => nn.name === name);
      if (n) { n.x = nx; n.y = ny; n.tx = nx; n.ty = ny; n.wait = 999; n.dir = Math.atan2(y - ny, x - nx); n.walk = 2.1; }
    }
    // a trail of star shards along the road for the eye to follow
    (opts.shardTrail || []).forEach(([sx, sy], i) => {
      world.shards[i].x = sx; world.shards[i].y = sy; world.shards[i].taken = false;
    });
    world.shards.forEach((sh, i) => {
      if (i >= (opts.shardTrail || []).length && Math.hypot(sh.x - x, sh.y - y) < 150) sh.x += 900;
    });
    if (opts.dialogue) game.dialogue = { ...opts.dialogue, t: 99 };
    if (opts.banner) game.banner = { ...opts.banner, t: 99 };
    if (opts.map) game.mapOpen = true;
    computeRoute();
  };
  if (shot === '1') // cover: sunset wagon ride into Port Lumen toward the lighthouse
    stage(1090, 3070, Math.PI - 0.18, 0, { mount: 0, found: 2, visited: 3, shards: 9, coins: 145,
      camX: 790, camY: 3190, dayT: 0.665, errand: 2,
      park: [[4, 1260, 3170, 2.9], [2, 1010, 3470, 0.2]],
      npcs: [['Mara the Cartographer', 820, 3120], ['Fisher Tomas', 940, 3260], ['Lighthouse Keeper Ruth', 630, 3330]],
      shardTrail: [[980, 3030], [870, 3060], [760, 3100], [650, 3180], [540, 3300]],
      banner: { text: 'Port Lumen', sub: 'Fishing harbor, lighthouse and the ferry quay' } });
  if (shot === '2') // sky balloon over Sunspire Arch, route west to the gold mine
    stage(4200, 920, 2.85, 11, { mount: 5, found: 11, visited: 8, shards: 47, coins: 512, dayT: 0.44,
      camX: 4300, camY: 865,
      park: [[3, 4060, 1090, 0.35], [8, 4380, 1080, 0.9]],
      npcs: [['Captain Rosa', 4330, 990], ['Tea Merchant Lin', 4420, 900]],
      shardTrail: [[4080, 830], [3980, 770], [3900, 720]] });
  if (shot === '3') // husky sled across Frostmere ice at aurora dusk, snow falling
    stage(2720, 640, -2.05, 6, { mount: 6, found: 8, visited: 6, shards: 31, coins: 388, dayT: 0.86,
      weather: 'snow', camX: 2680, camY: 565,
      park: [[1, 2280, 680, 0.6]],
      npcs: [['Sister Yuki', 2540, 545], ['Glassblower Mira', 2880, 610]],
      shardTrail: [[2660, 600], [2630, 520]],
      dialogue: { name: 'Sister Yuki · shrine keeper', line: 'Cross the snowfield to the Aurora Shrine. Follow the golden route on your map, traveller.' } });
  if (shot === '4') // the full atlas: 12 districts, 24 landmarks, gold route to Coral Bay
    stage(3480, 1460, -0.5, 17, { mount: 5, map: true, found: 20, visited: 12, shards: 96, coins: 940, dayT: 0.4 });
}
requestAnimationFrame(frame);
