// Rendering: terrain, roads, props, landmarks, HUD, minimap and full map.
// The camera is a soft top-down view with tall props and long shadows so
// screenshots read as a place with depth, not a flat tile grid.
import { WORLD, DISTRICTS, LANDMARKS, ROADS, QUESTS, BIOME_STYLE } from './data.js';
import { biomeAt, isWater, isIce, makeRng, RIVER } from './world.js';
import { drawPerson, drawVehicle, drawFoe } from './sprites.js';

const TILE = 64;
const tileNoise = makeRng(777);
const NOISE = Array.from({ length: 4096 }, () => tileNoise());

export function drawWorld(ctx, game, W, H) {
  const cam = game.cam, t = game.time;
  const x0 = cam.x - W / 2, y0 = cam.y - H / 2;
  // --- terrain tiles with per-tile shade variation
  const tx0 = Math.floor(x0 / TILE), ty0 = Math.floor(y0 / TILE);
  for (let ty = ty0; ty < ty0 + H / TILE + 2; ty++) {
    for (let tx = tx0; tx < tx0 + W / TILE + 2; tx++) {
      const wx = tx * TILE, wy = ty * TILE;
      const biome = biomeAt(wx + TILE / 2, wy + TILE / 2);
      const style = BIOME_STYLE[biome];
      const n = NOISE[((tx * 73 + ty * 149) & 4095 + 4096) % 4096];
      ctx.fillStyle = n > 0.62 ? style.ground : style.ground2;
      ctx.fillRect(wx - x0, wy - y0, TILE + 1, TILE + 1);
      const fx = wx - x0 + 8 + n * 44, fy = wy - y0 + 10 + ((n * 37) % 1) * 42;
      if (biome === 'water') {
        ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2;
        const wyy = wy - y0 + 14 + n * 36 + Math.sin(t * 1.6 + tx + ty) * 3;
        ctx.beginPath(); ctx.moveTo(wx - x0 + 6, wyy);
        ctx.quadraticCurveTo(wx - x0 + 32, wyy - 6, wx - x0 + 58, wyy); ctx.stroke();
        if (!isWater(wx + TILE / 2, wy - 40) || !isWater(wx + TILE / 2, wy + TILE + 40)) {
          ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3; // shore foam
          ctx.beginPath(); ctx.moveTo(wx - x0, wy - y0 + 4 + Math.sin(t * 2 + tx) * 2);
          ctx.lineTo(wx - x0 + TILE, wy - y0 + 4 + Math.cos(t * 2 + tx) * 2); ctx.stroke();
        }
      } else if (biome === 'snow') {
        if (n > 0.55) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(fx, fy, 3, 3); ctx.fillRect(fx + 18, fy + 22, 2.4, 2.4); }
      } else if (biome === 'desert' || biome === 'sand' || biome === 'steppe') {
        ctx.strokeStyle = 'rgba(146,104,52,0.35)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(fx - 12, fy); ctx.quadraticCurveTo(fx, fy - 5, fx + 14, fy); ctx.stroke();
        if (biome === 'steppe' && n > 0.4) { ctx.fillStyle = 'rgba(232,179,75,0.8)'; ctx.fillRect(fx + 8, fy + 14, 3, 6); }
      } else if (biome === 'crystal') {
        if (n > 0.5) { ctx.fillStyle = 'rgba(200,170,255,0.75)'; ctx.fillRect(fx, fy, 3.4, 3.4); }
      } else { // grass tufts and wildflower dots
        ctx.strokeStyle = 'rgba(30,70,30,0.4)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(fx, fy + 6); ctx.lineTo(fx - 3, fy - 4);
        ctx.moveTo(fx + 5, fy + 6); ctx.lineTo(fx + 7, fy - 5);
        ctx.stroke();
        if (n > 0.78) { ctx.fillStyle = ['#ffd76a', '#e86a9e', '#ffffff'][tx & 1 ? 0 : (ty & 1 ? 1 : 2)]; ctx.beginPath(); ctx.arc(fx + 16, fy + 16, 2.6, 0, 6.29); ctx.fill(); }
      }
    }
  }
  // ice lake sheen
  if (isIce(cam.x, cam.y) || Math.hypot(cam.x - 2920, cam.y - 820) < 900) {
    ctx.fillStyle = 'rgba(210,235,255,0.85)';
    ctx.beginPath(); ctx.ellipse(2920 - x0, 820 - y0, 380, 240, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(2620 - x0 + i * 90, 700 - y0 + i * 34);
      ctx.lineTo(2760 - x0 + i * 90, 740 - y0 + i * 30); ctx.stroke();
    }
  }
  // --- River Lumen: banks, water, animated current
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [width, color] of [[96, '#c9b078'], [80, '#2e6f9e'], [62, '#357cae']]) {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath();
    RIVER.forEach(([rx, ry], i) => i ? ctx.lineTo(rx - x0, ry - y0) : ctx.moveTo(rx - x0, ry - y0));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.setLineDash([16, 30]);
  ctx.lineDashOffset = -t * 46;
  ctx.beginPath();
  RIVER.forEach(([rx, ry], i) => i ? ctx.lineTo(rx - x0, ry - y0) : ctx.moveTo(rx - x0, ry - y0));
  ctx.stroke(); ctx.setLineDash([]);
  // --- town plazas: cobbled ellipses at every district centre
  for (const d of DISTRICTS) {
    const px = d.x - x0, py = d.y - y0;
    if (px < -260 || px > W + 260 || py < -220 || py > H + 220) continue;
    ctx.fillStyle = 'rgba(216,198,160,0.85)';
    ctx.beginPath(); ctx.ellipse(px, py, 168, 124, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(146,120,78,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(px, py, 168, 124, 0, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(px, py, 112, 80, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = 'rgba(146,120,78,0.5)';
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * 6.283;
      ctx.beginPath(); ctx.arc(px + Math.cos(a) * 140, py + Math.sin(a) * 102, 4, 0, 6.29); ctx.fill();
    }
  }
  // --- roads: wide dirt ribbon with lighter centre and edge stones
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [width, color] of [[64, '#9a7c50'], [52, '#b89468'], [40, '#c9a876']]) {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    for (const road of ROADS) {
      ctx.beginPath();
      road.forEach(([rx, ry], i) => i ? ctx.lineTo(rx - x0, ry - y0) : ctx.moveTo(rx - x0, ry - y0));
      ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(255,246,220,0.5)'; ctx.lineWidth = 3; ctx.setLineDash([18, 22]);
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([rx, ry], i) => i ? ctx.lineTo(rx - x0, ry - y0) : ctx.moveTo(rx - x0, ry - y0));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // edge stones marching along every road
  ctx.fillStyle = 'rgba(120,96,64,0.75)';
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const len = Math.hypot(bx - ax, by - ay), steps = Math.floor(len / 92);
      const nx = -(by - ay) / len, ny = (bx - ax) / len;
      for (let k = 0; k <= steps; k++) {
        const tt = steps ? k / steps : 0;
        for (const side of [-36, 36]) {
          const sx2 = ax + (bx - ax) * tt + nx * side - x0, sy2 = ay + (by - ay) * tt + ny * side - y0;
          if (sx2 < -10 || sx2 > W + 10 || sy2 < -10 || sy2 > H + 10) continue;
          ctx.beginPath(); ctx.arc(sx2, sy2, 3.6, 0, 6.29); ctx.fill();
        }
      }
    }
  }
  // plank bridge where the south road crosses the River Lumen
  {
    const bx = 1704 - x0, by = 3036 - y0;
    if (bx > -160 && bx < W + 160 && by > -120 && by < H + 120) {
      ctx.save(); ctx.translate(bx, by); ctx.rotate(-0.06);
      ctx.fillStyle = '#8a6a42'; ctx.fillRect(-78, -30, 156, 60);
      ctx.fillStyle = '#a8763e';
      for (let i = 0; i < 9; i++) ctx.fillRect(-72 + i * 17, -30, 4, 60);
      ctx.strokeStyle = '#6a4a2c'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-78, -34); ctx.lineTo(78, -34); ctx.moveTo(-78, 34); ctx.lineTo(78, 34); ctx.stroke();
      ctx.restore();
    }
  }

  // --- route guidance: glowing path from player to quest target
  if (game.route && game.route.length > 1) {
    ctx.strokeStyle = 'rgba(255,215,106,0.9)'; ctx.lineWidth = 5; ctx.setLineDash([4, 14]);
    ctx.lineDashOffset = -t * 40;
    ctx.beginPath();
    game.route.forEach(([rx, ry], i) => i ? ctx.lineTo(rx - x0, ry - y0) : ctx.moveTo(rx - x0, ry - y0));
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ffe9a8';
    for (const [rx, ry] of game.route.slice(1, -1)) {
      ctx.beginPath(); ctx.arc(rx - x0, ry - y0, 4.4, 0, 6.29); ctx.fill();
    }
  }

  // --- sorted scene: props, shards, foes, npcs, vehicles, player
  for (const p of game.world.props) {
    if (p.kind !== 'field') continue;
    if (p.x > x0 - 320 && p.x < x0 + W + 320 && p.y > y0 - 260 && p.y < y0 + H + 260)
      drawProp(ctx, p, p.x - x0, p.y - y0, t);
  }
  const scene = [];
  for (const p of game.world.props) {
    if (p.kind === 'field') continue;
    if (p.x > x0 - 160 && p.x < x0 + W + 160 && p.y > y0 - 220 && p.y < y0 + H + 160)
      scene.push({ y: p.y, draw: () => drawProp(ctx, p, p.x - x0, p.y - y0, t) });
  }
  for (const s of game.world.shards) {
    if (s.taken || s.x < x0 - 60 || s.x > x0 + W + 60 || s.y < y0 - 60 || s.y > y0 + H + 60) continue;
    scene.push({ y: s.y, draw: () => drawShard(ctx, s.x - x0, s.y - y0 + Math.sin(t * 2.4 + s.phase) * 4, t) });
  }
  for (const f of game.world.foes) {
    if (f.hp <= 0 || f.x < x0 - 80 || f.x > x0 + W + 80 || f.y < y0 - 80 || f.y > y0 + H + 80) continue;
    scene.push({ y: f.y, draw: () => drawFoe(ctx, { ...f, x: f.x - x0, y: f.y - y0 }, t) });
  }
  for (const n of game.world.npcs) {
    if (n.x < x0 - 80 || n.x > x0 + W + 80 || n.y < y0 - 80 || n.y > y0 + H + 80) continue;
    scene.push({ y: n.y, draw: () => {
      drawPerson(ctx, n.x - x0, n.y - y0, { color: n.color, walk: n.walk, dir: n.dir, scale: 1.05 });
      label(ctx, n.name, n.x - x0, n.y - y0 - 52, 'rgba(20,28,38,0.72)', '#fff', 11);
    }});
  }
  for (const v of game.world.vehicles) {
    if (v.x < x0 - 220 || v.x > x0 + W + 220 || v.y < y0 - 300 || v.y > y0 + H + 220) continue;
    scene.push({ y: v.y, draw: () => drawVehicle(ctx, { ...v, x: v.x - x0, y: v.y - y0 }, t) });
  }
  const p = game.player;
  if (!game.mounted) {
    scene.push({ y: p.y + 1, draw: () => drawPerson(ctx, p.x - x0, p.y - y0,
      { color: '#2e8f86', walk: p.walk, dir: p.dir, scale: 1.25, hero: true, swing: p.swing }) });
  } else {
    const lift = { horse: 24, balloon: 34, sled: 14, raft: 12, boat: 16, wagon: 16 }[game.mounted.kind] ?? 16;
    scene.push({ y: p.y + 2, draw: () => drawPerson(ctx, p.x - x0, p.y - y0 - lift,
      { color: '#2e8f86', walk: 0, dir: p.dir, scale: 1.2, hero: true }) });
  }
  scene.sort((a, b) => a.y - b.y).forEach(o => o.draw());

  // landmark name plates + quest beacon
  for (const lm of LANDMARKS) {
    const sx = lm.x - x0, sy = lm.y - y0;
    if (sx < -140 || sx > W + 140 || sy < -140 || sy > H + 140) continue;
    if (game.quest && lm.name === game.quest.targetName) continue; // quest label covers it
    label(ctx, '◆ ' + lm.name, sx, sy - 118, 'rgba(46,32,12,0.78)', '#ffd76a', 13);
  }
  const q = game.quest;
  if (q) {
    const sx = q.target[0] - x0, sy = q.target[1] - y0;
    const beam = ctx.createLinearGradient(sx, sy - 320, sx, sy);
    beam.addColorStop(0, 'rgba(255,215,106,0)');
    beam.addColorStop(1, 'rgba(255,215,106,0.34)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(sx - 15, sy); ctx.lineTo(sx - 5, sy - 320);
    ctx.lineTo(sx + 5, sy - 320); ctx.lineTo(sx + 15, sy); ctx.closePath(); ctx.fill();
    const pulse = 26 + Math.sin(t * 3.2) * 7;
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(sx, sy, pulse, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.moveTo(sx, sy - 74 - Math.sin(t * 3.2) * 6);
    ctx.lineTo(sx - 13, sy - 100 - Math.sin(t * 3.2) * 6);
    ctx.lineTo(sx + 13, sy - 100 - Math.sin(t * 3.2) * 6); ctx.closePath(); ctx.fill();
    label(ctx, '★ ' + q.targetName, sx, sy - 112, 'rgba(90,58,0,0.85)', '#ffe9a8', 14);
  }
  drawSkyLife(ctx, game, W, H, x0, y0);
  // district banner handled in HUD; weather + day tint
  drawWeather(ctx, game, W, H);
}

function label(ctx, text, x, y, bg, fg, size) {
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 16;
  x = Math.max(w / 2 + 4, Math.min(ctx.canvas.width - w / 2 - 4, x));
  y = Math.max(size + 8, Math.min(ctx.canvas.height - 8, y));
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - size - 4, w, size + 10, 7); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
}

function drawShard(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2) * 0.3);
  ctx.fillStyle = 'rgba(255,215,106,0.35)';
  ctx.beginPath(); ctx.arc(0, 0, 17 + Math.sin(t * 3) * 3, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 6 : 13, a = i * Math.PI / 5 - Math.PI / 2;
    i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(-2, -3, 3.4, 0, 6.29); ctx.fill();
  ctx.restore();
}

const ROOFS = ['#b5523c', '#8a5a8e', '#3f7d8c', '#c98a3c', '#6a8a4f', '#a03c50'];
function drawProp(ctx, p, x, y, t) {
  const s = p.s;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const sh = (rx, ry) => { ctx.fillStyle = 'rgba(20,30,20,0.25)'; ctx.beginPath(); ctx.ellipse(6, 4, rx, ry, 0, 0, 6.29); ctx.fill(); };
  switch (p.kind) {
    case 'house': {
      sh(38, 12);
      ctx.fillStyle = ['#f3e6c8', '#eed9b8', '#e8dcc8', '#f0e0cc'][Math.floor(p.hue * 4)];
      ctx.fillRect(-30, -34, 60, 40);
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(14, -34, 16, 40);
      ctx.fillStyle = ROOFS[Math.floor(p.hue * ROOFS.length)];
      ctx.beginPath(); ctx.moveTo(-38, -32); ctx.lineTo(0, -62); ctx.lineTo(38, -32); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.moveTo(-38, -32); ctx.lineTo(0, -62); ctx.lineTo(0, -32); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6a4630'; ctx.fillRect(-7, -18, 14, 24);
      ctx.fillStyle = '#ffd76a'; ctx.fillRect(-24, -24, 11, 11); ctx.fillRect(13, -24, 11, 11);
      ctx.strokeStyle = '#6a4630'; ctx.lineWidth = 2;
      ctx.strokeRect(-24, -24, 11, 11); ctx.strokeRect(13, -24, 11, 11);
      ctx.fillStyle = '#9a9a9a'; ctx.fillRect(16, -58, 9, 16); // chimney
      if (p.hue > 0.45) { // striped shop awning over the door
        const awn = ROOFS[Math.floor(p.hue * 11) % ROOFS.length];
        for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#f3e6c8' : awn; ctx.fillRect(-16 + i * 6.4, -21, 6.4, 7); }
      }
      ctx.fillStyle = '#e86a9e'; // flower boxes under the windows
      for (const ox of [-20, 17]) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(ox + i * 4.4, -11, 2.2, 0, 6.29); ctx.fill(); }
      break;
    }
    case 'pine': case 'snowpine': {
      sh(22, 7);
      ctx.fillStyle = '#5a3d22'; ctx.fillRect(-4, -14, 8, 18);
      const greens = p.kind === 'snowpine' ? ['#3d6b5e', '#4a7d6c', '#5c8f7a'] : ['#2e5d34', '#386e3e', '#45804a'];
      greens.forEach((g, i) => {
        ctx.fillStyle = g;
        const w = 30 - i * 8, top = -66 + i * 4, base = -12 - i * 16;
        ctx.beginPath(); ctx.moveTo(-w, base); ctx.lineTo(0, top - i * 8); ctx.lineTo(w, base); ctx.closePath(); ctx.fill();
      });
      if (p.kind === 'snowpine') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-8, -74); ctx.lineTo(0, -86); ctx.lineTo(8, -74); ctx.closePath(); ctx.fill(); }
      break;
    }
    case 'oak': case 'orchard': case 'willow': case 'eldertree': {
      const big = p.kind === 'eldertree' ? 1.9 : 1;
      ctx.scale(big, big); sh(30, 9);
      ctx.fillStyle = '#5f4128';
      ctx.beginPath(); ctx.moveTo(-7, 4); ctx.quadraticCurveTo(-4, -30, -14, -44);
      ctx.lineTo(-6, -48); ctx.quadraticCurveTo(0, -34, 2, -20);
      ctx.quadraticCurveTo(6, -36, 14, -46); ctx.lineTo(18, -40);
      ctx.quadraticCurveTo(8, -26, 7, 4); ctx.closePath(); ctx.fill();
      const greens = p.kind === 'willow' ? ['#5e9e52', '#6fb262', '#82c472'] : ['#3f7d36', '#4c8f40', '#5da34c'];
      [[0, -58, 34], [-24, -44, 24], [24, -46, 25], [0, -40, 27]].forEach(([cx, cy, r], i) => {
        ctx.fillStyle = greens[i % 3]; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.fill();
      });
      ctx.fillStyle = 'rgba(255,255,220,0.20)';
      ctx.beginPath(); ctx.arc(-12, -62, 16, 0, 6.29); ctx.fill();
      if (p.kind === 'orchard') { ctx.fillStyle = '#e84f4f'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-24 + (i * 37) % 48, -66 + (i * 23) % 36, 3.4, 0, 6.29); ctx.fill(); } }
      if (p.kind === 'eldertree') { ctx.fillStyle = '#ffd76a'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-30 + i * 10, -50 + Math.sin(t * 2 + i) * 4, 3, 0, 6.29); ctx.fill(); } }
      break;
    }
    case 'palm': {
      sh(20, 6);
      ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 4); ctx.quadraticCurveTo(6, -26, 14, -46); ctx.stroke();
      ctx.strokeStyle = '#3f9e52'; ctx.lineWidth = 5;
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + p.hue;
        ctx.beginPath(); ctx.moveTo(14, -46);
        ctx.quadraticCurveTo(14 + Math.cos(a) * 26, -46 + Math.sin(a) * 12 - 8, 14 + Math.cos(a) * 38, -46 + Math.sin(a) * 20 + 8);
        ctx.stroke();
      }
      break;
    }
    case 'cactus': {
      sh(14, 5); ctx.fillStyle = '#3f8f5a';
      ctx.beginPath(); ctx.roundRect(-7, -46, 14, 50, 7); ctx.fill();
      ctx.beginPath(); ctx.roundRect(-20, -32, 10, 22, 5); ctx.fill();
      ctx.beginPath(); ctx.roundRect(11, -38, 10, 26, 5); ctx.fill();
      ctx.fillStyle = '#e86a9e'; ctx.beginPath(); ctx.arc(0, -48, 4.5, 0, 6.29); ctx.fill();
      break;
    }
    case 'crystal': {
      sh(20, 6);
      const cols = ['#9b7ede', '#b18cff', '#7e5ec9'];
      [[-14, 34], [0, 52], [14, 38]].forEach(([ox, h], i) => {
        ctx.fillStyle = cols[i];
        ctx.beginPath(); ctx.moveTo(ox - 9, 2); ctx.lineTo(ox, -h); ctx.lineTo(ox + 9, 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.moveTo(ox, -h); ctx.lineTo(ox + 4, -h * 0.4); ctx.lineTo(ox, 0); ctx.closePath(); ctx.fill();
      });
      ctx.fillStyle = 'rgba(177,140,255,0.30)';
      ctx.beginPath(); ctx.arc(0, -26, 26 + Math.sin(t * 2.2 + p.hue * 6) * 4, 0, 6.29); ctx.fill();
      break;
    }
    case 'rock': case 'mesa': case 'ice': case 'pillar': case 'bones': {
      sh(22, 7);
      if (p.kind === 'mesa') {
        ctx.fillStyle = '#b06a42'; ctx.beginPath();
        ctx.moveTo(-34, 4); ctx.lineTo(-24, -44); ctx.lineTo(24, -44); ctx.lineTo(34, 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#c97e52'; ctx.fillRect(-24, -44, 48, 9);
        ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(-28, -24, 56, 6);
      } else if (p.kind === 'pillar') {
        ctx.fillStyle = '#cfc8b4'; ctx.fillRect(-9, -52, 18, 56);
        ctx.fillStyle = '#b8b09a'; ctx.fillRect(-13, -58, 26, 9); ctx.fillRect(-13, -2, 26, 7);
        ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-3, -50); ctx.lineTo(-3, -4); ctx.moveTo(4, -50); ctx.lineTo(4, -4); ctx.stroke();
      } else if (p.kind === 'bones') {
        ctx.strokeStyle = '#efe8d4'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-14 + i * 9, 0, 11, 3.4, 6.0); ctx.stroke(); }
        ctx.fillStyle = '#efe8d4'; ctx.beginPath(); ctx.ellipse(18, -4, 10, 7, 0.4, 0, 6.29); ctx.fill();
      } else {
        ctx.fillStyle = p.kind === 'ice' ? '#bfe0f5' : '#8a8f98';
        ctx.beginPath(); ctx.moveTo(-22, 4); ctx.lineTo(-12, -20); ctx.lineTo(4, -28);
        ctx.lineTo(20, -12); ctx.lineTo(24, 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath(); ctx.moveTo(-12, -20); ctx.lineTo(4, -28); ctx.lineTo(6, -6); ctx.lineTo(-8, -4); ctx.closePath(); ctx.fill();
      }
      break;
    }
    case 'wheat': case 'reed': case 'flower': {
      ctx.strokeStyle = p.kind === 'reed' ? '#4a7d4f' : '#d9b45e'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const ox = -18 + i * 4.5, sway = Math.sin(t * 1.8 + p.hue * 9 + i) * 3;
        ctx.beginPath(); ctx.moveTo(ox, 4); ctx.quadraticCurveTo(ox + sway, -14, ox + sway * 1.6, -26); ctx.stroke();
        if (p.kind === 'flower') { ctx.fillStyle = ['#e86a9e', '#ffd76a', '#b18cff'][i % 3]; ctx.beginPath(); ctx.arc(ox + sway * 1.6, -28, 3.6, 0, 6.29); ctx.fill(); }
      }
      break;
    }
    case 'fence': {
      ctx.fillStyle = '#8a6a42';
      for (let i = 0; i < 4; i++) ctx.fillRect(-26 + i * 16, -16, 5, 20);
      ctx.fillRect(-28, -13, 58, 4); ctx.fillRect(-28, -4, 58, 4);
      break;
    }
    case 'lamp': {
      ctx.strokeStyle = '#3a3f4a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -38); ctx.stroke();
      ctx.fillStyle = 'rgba(255,205,90,0.35)'; ctx.beginPath(); ctx.arc(0, -42, 15, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(0, -42, 6, 0, 6.29); ctx.fill();
      break;
    }
    case 'crate': case 'stump': case 'sheep': {
      if (p.kind === 'sheep') {
        sh(16, 5); ctx.fillStyle = '#f5f0e6';
        ctx.beginPath(); ctx.ellipse(0, -10, 17, 12, 0, 0, 6.29); ctx.fill();
        ctx.fillStyle = '#4a4038'; ctx.beginPath(); ctx.arc(17, -13, 6.5, 0, 6.29); ctx.fill();
      } else if (p.kind === 'stump') {
        ctx.fillStyle = '#8a6a42'; ctx.beginPath(); ctx.ellipse(0, -6, 13, 9, 0, 0, 6.29); ctx.fill();
        ctx.fillStyle = '#c9a876'; ctx.beginPath(); ctx.ellipse(0, -11, 12, 6, 0, 0, 6.29); ctx.fill();
      } else {
        sh(16, 5); ctx.fillStyle = '#a8763e'; ctx.fillRect(-14, -24, 28, 28);
        ctx.strokeStyle = '#7a5226'; ctx.lineWidth = 3; ctx.strokeRect(-14, -24, 28, 28);
        ctx.beginPath(); ctx.moveTo(-14, -24); ctx.lineTo(14, 4); ctx.moveTo(14, -24); ctx.lineTo(-14, 4); ctx.stroke();
      }
      break;
    }
    case 'lighthouse': {
      sh(30, 10);
      ctx.fillStyle = '#f5f0e6'; ctx.beginPath();
      ctx.moveTo(-20, 6); ctx.lineTo(-13, -96); ctx.lineTo(13, -96); ctx.lineTo(20, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c94f4f';
      ctx.beginPath(); ctx.moveTo(-18, -24); ctx.lineTo(18, -24); ctx.lineTo(16, -48); ctx.lineTo(-16, -48); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-15, -70); ctx.lineTo(15, -70); ctx.lineTo(14, -90); ctx.lineTo(-14, -90); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2e3440'; ctx.fillRect(-12, -112, 24, 17);
      ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(0, -104, 7, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(255,215,106,0.20)';
      const beam = Math.sin(t * 0.5) * 0.7;
      ctx.beginPath(); ctx.moveTo(0, -104);
      ctx.lineTo(Math.cos(beam) * 260, -104 + Math.sin(beam) * 90 - 34);
      ctx.lineTo(Math.cos(beam) * 260, -104 + Math.sin(beam) * 90 + 34); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2e3440'; ctx.beginPath(); ctx.moveTo(-15, -112); ctx.lineTo(0, -128); ctx.lineTo(15, -112); ctx.closePath(); ctx.fill();
      break;
    }
    case 'windmill': {
      sh(36, 11);
      ctx.fillStyle = '#e8dcc8'; ctx.beginPath();
      ctx.moveTo(-26, 6); ctx.lineTo(-16, -84); ctx.lineTo(16, -84); ctx.lineTo(26, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a5a2e'; ctx.beginPath(); ctx.moveTo(-20, -82); ctx.lineTo(0, -104); ctx.lineTo(20, -82); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6a4630'; ctx.fillRect(-8, -26, 16, 32);
      ctx.fillStyle = '#ffd76a'; ctx.fillRect(-5, -58, 10, 12);
      ctx.save(); ctx.translate(0, -88); ctx.rotate(t * 0.45);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#f3e6c8'; ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(9, -14); ctx.lineTo(9, -58); ctx.lineTo(0, -58); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 2.4; ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case 'field': {
      const cols = [['#e3c46a', '#d9b45e'], ['#9b7ede', '#8a6ad0'], ['#a8763e', '#96682f'], ['#7db254', '#6da348']];
      const [c1, c2] = cols[Math.floor(p.hue * 4) % 4];
      ctx.fillStyle = c1; ctx.globalAlpha = 0.55;
      ctx.beginPath(); ctx.ellipse(0, 0, 86, 52, p.hue * 1.2, 0, 6.29); ctx.fill();
      ctx.globalAlpha = 0.8; ctx.strokeStyle = c2; ctx.lineWidth = 5;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath(); ctx.moveTo(-72, i * 14); ctx.quadraticCurveTo(0, i * 14 - 10, 72, i * 14); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'bush': case 'fern': {
      sh(18, 6);
      const greens = ['#3f7d36', '#4c8f40', '#5da34c'];
      [[-12, -8, 13], [10, -10, 15], [0, -18, 16]].forEach(([cx, cy, r], i) => {
        ctx.fillStyle = greens[i]; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.fill();
      });
      if (p.kind === 'bush') { ctx.fillStyle = '#e84f4f'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-14 + (i * 29) % 28, -22 + (i * 17) % 18, 2.6, 0, 6.29); ctx.fill(); } }
      break;
    }
    case 'mushroom': {
      sh(14, 5);
      for (const [ox, h, r] of [[-10, 14, 9], [4, 22, 13], [15, 11, 7]]) {
        ctx.fillStyle = '#f3e6c8'; ctx.fillRect(ox - 3, -h, 6, h + 4);
        ctx.fillStyle = p.hue > 0.5 ? '#9b7ede' : '#c94f4f';
        ctx.beginPath(); ctx.arc(ox, -h, r, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath(); ctx.arc(ox - r * 0.4, -h - r * 0.4, 2, 0, 6.29); ctx.arc(ox + r * 0.35, -h - r * 0.25, 1.6, 0, 6.29); ctx.fill();
      }
      break;
    }
    case 'barrel': {
      sh(13, 5); ctx.fillStyle = '#8a5a2e';
      ctx.beginPath(); ctx.ellipse(0, -11, 12, 15, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-11, -18); ctx.lineTo(11, -18); ctx.moveTo(-12, -5); ctx.lineTo(12, -5); ctx.stroke();
      ctx.fillStyle = '#a8763e'; ctx.beginPath(); ctx.ellipse(0, -25, 9, 4, 0, 0, 6.29); ctx.fill();
      break;
    }
    case 'haystack': {
      sh(24, 8); ctx.fillStyle = '#e3c46a';
      ctx.beginPath(); ctx.moveTo(-26, 4); ctx.quadraticCurveTo(0, -44, 26, 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#c9a84e'; ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-20 + i * 4, -2 - i * 8); ctx.quadraticCurveTo(0, -14 - i * 8, 20 - i * 4, -2 - i * 8); ctx.stroke(); }
      break;
    }
    case 'tent': {
      sh(28, 9);
      ctx.fillStyle = ['#c96a4f', '#4f7ec9', '#5f9e60'][Math.floor(p.hue * 3) % 3];
      ctx.beginPath(); ctx.moveTo(-30, 4); ctx.lineTo(0, -38); ctx.lineTo(30, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.moveTo(-30, 4); ctx.lineTo(0, -38); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3a2c1e';
      ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(0, -18); ctx.lineTo(8, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(0, -40, 3.4, 0, 6.29); ctx.fill();
      break;
    }
    case 'statue': {
      sh(16, 6); ctx.fillStyle = '#b8b09a'; ctx.fillRect(-13, -8, 26, 12);
      ctx.fillStyle = '#cfc8b4';
      ctx.beginPath(); ctx.moveTo(-8, -8); ctx.quadraticCurveTo(-10, -34, 0, -38);
      ctx.quadraticCurveTo(10, -34, 8, -8); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -44, 7, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#cfc8b4'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(7, -30); ctx.lineTo(20, -44); ctx.stroke();
      ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(21, -46, 3.6, 0, 6.29); ctx.fill();
      break;
    }
    case 'well': {
      sh(20, 7); ctx.fillStyle = '#9a9a9a';
      ctx.beginPath(); ctx.ellipse(0, -6, 19, 12, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#2e6f9e'; ctx.beginPath(); ctx.ellipse(0, -9, 13, 7.5, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#6a4a2c'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(-16, -36); ctx.moveTo(16, -6); ctx.lineTo(16, -36); ctx.stroke();
      ctx.fillStyle = '#b5523c';
      ctx.beginPath(); ctx.moveTo(-22, -34); ctx.lineTo(0, -50); ctx.lineTo(22, -34); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a5a2e'; ctx.fillRect(-5, -24, 10, 9);
      break;
    }
    case 'stall': {
      sh(30, 9); ctx.fillStyle = '#a8763e'; ctx.fillRect(-26, -16, 52, 20);
      ctx.fillStyle = '#8a5a2e'; ctx.fillRect(-26, -16, 52, 5);
      const goods = ['#e84f4f', '#e8b34b', '#5fd06a', '#9b7ede'];
      for (let i = 0; i < 7; i++) { ctx.fillStyle = goods[(i + Math.floor(p.hue * 4)) % 4]; ctx.beginPath(); ctx.arc(-20 + i * 6.6, -19, 4.2, 0, 6.29); ctx.fill(); }
      ctx.strokeStyle = '#6a4a2c'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-24, -14); ctx.lineTo(-24, -40); ctx.moveTo(24, -14); ctx.lineTo(24, -40); ctx.stroke();
      const awn = ROOFS[Math.floor(p.hue * ROOFS.length) % ROOFS.length];
      for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#f3e6c8' : awn; ctx.beginPath(); ctx.moveTo(-30 + i * 10, -40); ctx.lineTo(-25 + i * 10, -52); ctx.lineTo(-20 + i * 10, -40); ctx.closePath(); ctx.fill(); }
      break;
    }
    case 'sunflower': {
      ctx.strokeStyle = '#4a7d3c'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      for (const ox of [-12, 2, 14]) {
        const sway = Math.sin(t * 1.6 + p.hue * 8 + ox) * 2.4;
        ctx.beginPath(); ctx.moveTo(ox, 4); ctx.quadraticCurveTo(ox + sway, -16, ox + sway * 1.6, -30); ctx.stroke();
        ctx.fillStyle = '#e8b34b';
        for (let i = 0; i < 8; i++) { const a = i * 0.785; ctx.beginPath(); ctx.ellipse(ox + sway * 1.6 + Math.cos(a) * 7, -32 + Math.sin(a) * 7, 4.6, 2.6, a, 0, 6.29); ctx.fill(); }
        ctx.fillStyle = '#6a4630'; ctx.beginPath(); ctx.arc(ox + sway * 1.6, -32, 5, 0, 6.29); ctx.fill();
      }
      break;
    }
    case 'snowman': {
      sh(15, 5); ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, -9, 13, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -27, 9.5, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#1c2430';
      ctx.beginPath(); ctx.arc(-3, -29, 1.7, 0, 6.29); ctx.arc(3, -29, 1.7, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#e86a3c';
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(11, -24); ctx.lineTo(0, -23); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c94f4f'; ctx.fillRect(-8, -20, 16, 4.4);
      ctx.strokeStyle = '#6a4a2c'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-11, -14); ctx.lineTo(-22, -22); ctx.moveTo(11, -14); ctx.lineTo(22, -20); ctx.stroke();
      break;
    }
    case 'campfire': {
      ctx.fillStyle = 'rgba(255,160,60,0.30)';
      ctx.beginPath(); ctx.arc(0, -8, 26 + Math.sin(t * 5 + p.hue * 9) * 4, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#8a8f98';
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; ctx.beginPath(); ctx.arc(Math.cos(a) * 15, Math.sin(a) * 6, 4.4, 0, 6.29); ctx.fill(); }
      ctx.strokeStyle = '#6a4a2c'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-10, 2); ctx.lineTo(10, -4); ctx.moveTo(10, 2); ctx.lineTo(-10, -4); ctx.stroke();
      const fl = 15 + Math.sin(t * 9 + p.hue * 7) * 4;
      ctx.fillStyle = '#e86a3c';
      ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(0, -fl * 1.7, 8, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath(); ctx.moveTo(-4.4, 0); ctx.quadraticCurveTo(0, -fl, 4.4, 0); ctx.closePath(); ctx.fill();
      break;
    }
    case 'milepost': {
      ctx.fillStyle = '#6a4a2c'; ctx.fillRect(-3, -30, 6, 34);
      ctx.fillStyle = '#f3e6c8'; ctx.beginPath(); ctx.roundRect(-11, -44, 22, 16, 3); ctx.fill();
      ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(-11, -44, 22, 16, 3); ctx.stroke();
      ctx.fillStyle = '#c94f4f'; ctx.font = '900 12px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('◆', 0, -32);
      break;
    }
    case 'sawmill': case 'dock': case 'gate': case 'shrine': case 'arch': case 'bridge': case 'tower': case 'ruins': case 'signpost': case 'icelake':
    case 'pier': case 'observatory': case 'balloonport': case 'stones': case 'market': case 'bell': case 'cathedral': case 'waterfall': case 'chapel': case 'mine': {
      drawLandmark(ctx, p.kind, t);
      break;
    }
    default: break;
  }
  ctx.restore();
}

function drawLandmark(ctx, kind, t) {
  const sh = (rx, ry) => { ctx.fillStyle = 'rgba(20,30,20,0.25)'; ctx.beginPath(); ctx.ellipse(8, 6, rx, ry, 0, 0, 6.29); ctx.fill(); };
  if (kind === 'sawmill') {
    sh(52, 14); ctx.fillStyle = '#a8763e'; ctx.fillRect(-46, -40, 92, 46);
    ctx.fillStyle = '#6a4630'; ctx.beginPath(); ctx.moveTo(-54, -38); ctx.lineTo(0, -70); ctx.lineTo(54, -38); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#cfd6de'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(26, -22, 17, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#8a5a2e'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(-34 + i * 8, 12, 16, 6, 0, 0, 6.29); ctx.fill(); }
  } else if (kind === 'dock') {
    ctx.fillStyle = '#8a6a42'; ctx.fillRect(-70, -8, 140, 20);
    ctx.fillStyle = '#a8763e'; for (let i = 0; i < 8; i++) ctx.fillRect(-66 + i * 17, -8, 3, 20);
    for (const ox of [-56, 0, 56]) { ctx.fillStyle = '#6a4a2c'; ctx.fillRect(ox, 8, 7, 22); }
    ctx.fillStyle = '#c94f4f'; ctx.fillRect(-8, -40, 16, 32);
    ctx.fillStyle = '#fff'; ctx.font = '700 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText('FERRY', 0, -20);
  } else if (kind === 'gate') {
    sh(48, 12);
    ctx.fillStyle = '#8a6a42'; ctx.fillRect(-44, -64, 10, 70); ctx.fillRect(34, -64, 10, 70);
    ctx.fillStyle = '#a8763e'; ctx.fillRect(-52, -76, 104, 16);
    ctx.fillStyle = '#fff3d6'; ctx.font = '800 13px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('EMBERFALL', 0, -63);
    ctx.fillStyle = '#e84f4f'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-38 + i * 15, -52, 4, 0, 6.29); ctx.fill(); }
  } else if (kind === 'shrine') {
    sh(40, 12);
    ctx.fillStyle = '#dfe9f2'; ctx.beginPath(); ctx.ellipse(0, 2, 46, 14, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#7fb2e8';
    for (const [ox, h] of [[-22, 44], [0, 66], [22, 48]]) {
      ctx.beginPath(); ctx.moveTo(ox - 10, 0); ctx.lineTo(ox, -h); ctx.lineTo(ox + 10, 0); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(95,255,190,0.65)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-70, -92);
    ctx.quadraticCurveTo(0, -122 + Math.sin(t * 1.4) * 8, 70, -92); ctx.stroke();
    ctx.strokeStyle = 'rgba(150,130,255,0.5)';
    ctx.beginPath(); ctx.moveTo(-70, -80); ctx.quadraticCurveTo(0, -106, 70, -80); ctx.stroke();
  } else if (kind === 'arch') {
    sh(56, 14); ctx.fillStyle = '#c97e52';
    ctx.beginPath(); ctx.moveTo(-52, 6); ctx.lineTo(-38, -78); ctx.quadraticCurveTo(0, -104, 38, -78);
    ctx.lineTo(52, 6); ctx.lineTo(26, 6); ctx.quadraticCurveTo(20, -52, 0, -58);
    ctx.quadraticCurveTo(-20, -52, -26, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(-44, -60, 88, 7);
  } else if (kind === 'bridge') {
    ctx.fillStyle = '#8a6a42'; ctx.fillRect(-92, -12, 184, 22);
    ctx.strokeStyle = '#6a4a2c'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-92, -26); ctx.lineTo(92, -26); ctx.stroke();
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(-88 + i * 22, -26); ctx.lineTo(-88 + i * 22, -10); ctx.stroke(); }
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.beginPath(); ctx.ellipse(0, 34, 92, 12, 0, 0, 6.29); ctx.fill();
  } else if (kind === 'tower') {
    sh(28, 10); ctx.fillStyle = '#5e7d5a';
    ctx.beginPath(); ctx.moveTo(-18, 6); ctx.lineTo(-12, -92); ctx.lineTo(12, -92); ctx.lineTo(18, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3f5d3c'; ctx.beginPath(); ctx.moveTo(-20, -90); ctx.lineTo(0, -118); ctx.lineTo(20, -90); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(160,255,190,0.35)'; ctx.beginPath(); ctx.arc(0, -80, 24, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#c8ffd9'; ctx.beginPath(); ctx.arc(0, -80, 8, 0, 6.29); ctx.fill();
  } else if (kind === 'ruins') {
    sh(60, 16);
    ctx.fillStyle = '#cfc8b4';
    ctx.fillRect(-46, -96, 20, 102); ctx.fillRect(28, -72, 18, 78); ctx.fillRect(-14, -52, 16, 58);
    ctx.fillStyle = '#b8b09a'; ctx.fillRect(-52, -106, 32, 12); ctx.fillRect(22, -80, 30, 10);
    ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(-36, -116, 7, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.20)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-40, -90); ctx.lineTo(-34, -30); ctx.moveTo(36, -66); ctx.lineTo(32, -20); ctx.stroke();
  } else if (kind === 'signpost') {
    ctx.fillStyle = '#6a4a2c'; ctx.fillRect(-4, -62, 8, 68);
    const signs = [['PORT LUMEN', -1, -56], ['FROSTMERE', 1, -44], ['SUNSPIRE', 1, -32], ['MISTFEN', -1, -20]];
    ctx.font = '700 10px system-ui';
    for (const [txt, sgn, oy] of signs) {
      ctx.fillStyle = '#a8763e';
      ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(sgn * 58, oy); ctx.lineTo(sgn * 68, oy + 6);
      ctx.lineTo(sgn * 58, oy + 12); ctx.lineTo(0, oy + 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff3d6'; ctx.textAlign = 'center'; ctx.fillText(txt, sgn * 30, oy + 9);
    }
  } else if (kind === 'icelake') {
    ctx.fillStyle = '#8a5a2e'; ctx.fillRect(-4, -34, 8, 40);
    ctx.fillStyle = '#c94f4f'; ctx.beginPath(); ctx.moveTo(4, -34); ctx.lineTo(30, -27); ctx.lineTo(4, -20); ctx.closePath(); ctx.fill();
  } else if (kind === 'pier') {
    ctx.fillStyle = '#8a6a42'; ctx.fillRect(-16, -70, 32, 118);
    ctx.fillStyle = '#a8763e'; for (let i = 0; i < 7; i++) ctx.fillRect(-16, -64 + i * 17, 32, 3.4);
    for (const [ox, oy] of [[-20, -58], [20, -58], [-20, 0], [20, 0], [-20, 40], [20, 40]]) {
      ctx.fillStyle = '#6a4a2c'; ctx.fillRect(ox - 3, oy, 7, 22);
    }
    ctx.strokeStyle = '#3a3f4a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(0, 6); ctx.stroke();
    ctx.fillStyle = 'rgba(255,205,90,0.4)'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#c94f4f'; ctx.fillRect(-30, -78, 60, 15);
    ctx.fillStyle = '#fff'; ctx.font = '800 10.5px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('MIRROR LAKE', 0, -67);
  } else if (kind === 'observatory') {
    sh(46, 14); ctx.fillStyle = '#e8dcc8'; ctx.fillRect(-38, -52, 76, 58);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(16, -52, 22, 58);
    ctx.fillStyle = '#4a5a9e';
    ctx.beginPath(); ctx.arc(0, -52, 40, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath(); ctx.arc(-14, -72, 13, 0, 6.29); ctx.fill();
    ctx.save(); ctx.translate(10, -78); ctx.rotate(-0.7);
    ctx.fillStyle = '#c9a15e'; ctx.fillRect(-6, -52, 12, 56);
    ctx.fillStyle = '#8a6a42'; ctx.fillRect(-8, -58, 16, 9); ctx.restore();
    ctx.fillStyle = '#6a4630'; ctx.fillRect(-8, -26, 16, 32);
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(-28, -40, 11, 13); ctx.fillRect(18, -40, 11, 13);
    ctx.fillStyle = '#ffe9a8'; ctx.font = '900 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('★', 0, -96);
  } else if (kind === 'balloonport') {
    sh(58, 15); ctx.fillStyle = '#c9b078';
    ctx.beginPath(); ctx.ellipse(0, 2, 62, 24, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#a88a54'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 2, 44, 16, 0, 0, 6.29); ctx.stroke();
    for (const ox of [-46, 46]) {
      ctx.strokeStyle = '#6a4a2c'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(ox, 4); ctx.lineTo(ox, -34); ctx.stroke();
      ctx.fillStyle = '#e86a3c';
      ctx.beginPath(); ctx.moveTo(ox, -34); ctx.lineTo(ox + 24, -28 + Math.sin(t * 5 + ox) * 2.4); ctx.lineTo(ox, -21); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#8a5a2e'; ctx.fillRect(-30, -14, 18, 18); ctx.fillRect(14, -11, 15, 15);
    ctx.fillStyle = '#c94f4f'; ctx.beginPath(); ctx.arc(-21, -18, 5, 0, 6.29); ctx.fill();
  } else if (kind === 'stones') {
    sh(56, 14);
    for (const [ox, h, tilt] of [[-42, 58, -0.06], [-15, 76, 0.03], [14, 66, -0.03], [42, 50, 0.07]]) {
      ctx.save(); ctx.translate(ox, 4); ctx.rotate(tilt);
      ctx.fillStyle = '#9aa0a8'; ctx.beginPath(); ctx.roundRect(-11, -h, 22, h, 6); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(-11, -h, 7, h);
      ctx.fillStyle = '#ffd76a'; ctx.font = '900 13px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('◆', 0, -h + 20);
      ctx.restore();
    }
    ctx.fillStyle = '#8a9098'; ctx.fillRect(-26, -86, 52, 11);
  } else if (kind === 'market') {
    sh(64, 15);
    for (const [ox, awn] of [[-44, '#c94f4f'], [0, '#3f7d8c'], [44, '#e8b34b']]) {
      ctx.fillStyle = '#a8763e'; ctx.fillRect(ox - 24, -18, 48, 24);
      const goods = ['#fdf6e0', '#e86a9e', '#5fd0a5'];
      for (let i = 0; i < 6; i++) { ctx.fillStyle = goods[i % 3]; ctx.beginPath(); ctx.arc(ox - 17 + i * 6.8, -21, 4, 0, 6.29); ctx.fill(); }
      ctx.strokeStyle = '#6a4a2c'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(ox - 22, -16); ctx.lineTo(ox - 22, -44); ctx.moveTo(ox + 22, -16); ctx.lineTo(ox + 22, -44); ctx.stroke();
      for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#f3e6c8' : awn; ctx.beginPath(); ctx.moveTo(ox - 27 + i * 10.8, -44); ctx.lineTo(ox - 21.6 + i * 10.8, -58); ctx.lineTo(ox - 16.2 + i * 10.8, -44); ctx.closePath(); ctx.fill(); }
    }
    ctx.fillStyle = '#2e6f9e'; ctx.fillRect(-34, -82, 68, 16);
    ctx.fillStyle = '#fff'; ctx.font = '800 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('PEARL MARKET', 0, -70);
  } else if (kind === 'bell') {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.ellipse(0, 8, 52, 16, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e86a9e';
    for (const [ox, r] of [[-34, 12], [30, 14], [0, 10]]) { ctx.beginPath(); ctx.arc(ox, 6, r, Math.PI, 0); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = '#6a4a2c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-26, 8); ctx.lineTo(-18, -52); ctx.moveTo(26, 8); ctx.lineTo(18, -52); ctx.moveTo(-24, -50); ctx.lineTo(24, -50); ctx.stroke();
    const sway = Math.sin(t * 1.3) * 0.09;
    ctx.save(); ctx.translate(0, -50); ctx.rotate(sway);
    ctx.fillStyle = '#c9a15e';
    ctx.beginPath(); ctx.moveTo(-7, 0); ctx.quadraticCurveTo(-20, 22, -22, 38);
    ctx.lineTo(22, 38); ctx.quadraticCurveTo(20, 22, 7, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8c87a'; ctx.fillRect(-23, 36, 46, 7);
    ctx.fillStyle = '#8a6a42'; ctx.beginPath(); ctx.arc(0, 48, 6, 0, 6.29); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#c94f4f'; ctx.beginPath(); ctx.arc(38, -6, 7, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(32, -8, 12, 4);
  } else if (kind === 'cathedral') {
    sh(58, 16); ctx.fillStyle = '#d8d0bc'; ctx.fillRect(-46, -64, 92, 70);
    ctx.fillStyle = 'rgba(0,0,0,0.13)'; ctx.fillRect(22, -64, 24, 70);
    ctx.fillStyle = '#8a5a8e';
    ctx.beginPath(); ctx.moveTo(-54, -62); ctx.lineTo(0, -96); ctx.lineTo(54, -62); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#cfc8b4'; ctx.fillRect(-13, -128, 26, 52);
    ctx.fillStyle = '#8a5a8e';
    ctx.beginPath(); ctx.moveTo(-18, -126); ctx.lineTo(0, -156); ctx.lineTo(18, -126); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(-2.4, -172, 4.8, 18); ctx.fillRect(-8, -166, 16, 4.8);
    ctx.beginPath(); ctx.arc(0, -104, 10, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#7fb2e8'; ctx.beginPath(); ctx.arc(0, -104, 6.4, 0, 6.29); ctx.fill();
    for (const ox of [-32, 24]) {
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath(); ctx.moveTo(ox, -18); ctx.lineTo(ox, -44); ctx.quadraticCurveTo(ox + 7, -54, ox + 14, -44); ctx.lineTo(ox + 14, -18); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#5a3d22';
    ctx.beginPath(); ctx.moveTo(-11, 6); ctx.lineTo(-11, -30); ctx.quadraticCurveTo(0, -42, 11, -30); ctx.lineTo(11, 6); ctx.closePath(); ctx.fill();
  } else if (kind === 'waterfall') {
    sh(52, 14); ctx.fillStyle = '#7a7f9e';
    ctx.beginPath(); ctx.moveTo(-56, 6); ctx.lineTo(-42, -88); ctx.lineTo(42, -88); ctx.lineTo(56, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9b7ede';
    for (const [ox, h] of [[-38, 34], [36, 42], [0, 26]]) {
      ctx.beginPath(); ctx.moveTo(ox - 8, -80); ctx.lineTo(ox, -80 - h); ctx.lineTo(ox + 8, -80); ctx.closePath(); ctx.fill();
    }
    const grad = ctx.createLinearGradient(0, -84, 0, 10);
    grad.addColorStop(0, 'rgba(190,230,255,0.95)'); grad.addColorStop(1, 'rgba(120,190,240,0.75)');
    ctx.fillStyle = grad; ctx.fillRect(-17, -84, 34, 92);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const yy = -80 + ((t * 130 + i * 26) % 88);
      ctx.beginPath(); ctx.moveTo(-13 + i * 8, yy); ctx.lineTo(-13 + i * 8, yy + 15); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(0, 10, 38, 11, 0, 0, 6.29); ctx.fill();
  } else if (kind === 'chapel') {
    sh(42, 13); ctx.fillStyle = '#f3e6c8'; ctx.fillRect(-34, -46, 68, 52);
    ctx.fillStyle = '#b5523c';
    ctx.beginPath(); ctx.moveTo(-42, -44); ctx.lineTo(0, -74); ctx.lineTo(42, -44); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8dcc8'; ctx.fillRect(-9, -96, 18, 34);
    ctx.fillStyle = '#b5523c';
    ctx.beginPath(); ctx.moveTo(-13, -94); ctx.lineTo(0, -114); ctx.lineTo(13, -94); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(-2, -128, 4, 15); ctx.fillRect(-6.5, -123, 13, 4);
    ctx.beginPath(); ctx.arc(0, -80, 7, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#6a4630';
    ctx.beginPath(); ctx.moveTo(-8, 6); ctx.lineTo(-8, -22); ctx.quadraticCurveTo(0, -31, 8, -22); ctx.lineTo(8, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e84f4f';
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-26 + i * 13, 2, 3.4, 0, 6.29); ctx.fill(); }
  } else if (kind === 'mine') {
    sh(54, 15); ctx.fillStyle = '#b06a42';
    ctx.beginPath(); ctx.moveTo(-58, 6); ctx.lineTo(-40, -72); ctx.lineTo(40, -72); ctx.lineTo(58, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c97e52'; ctx.fillRect(-40, -72, 80, 10);
    ctx.fillStyle = '#2c2118';
    ctx.beginPath(); ctx.moveTo(-24, 6); ctx.lineTo(-24, -34); ctx.quadraticCurveTo(0, -52, 24, -34); ctx.lineTo(24, 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6a4a2c'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-28, 6); ctx.lineTo(-28, -38); ctx.moveTo(28, 6); ctx.lineTo(28, -38); ctx.moveTo(-32, -40); ctx.lineTo(32, -40); ctx.stroke();
    ctx.fillStyle = '#ffd76a'; ctx.font = '800 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('GOLD MINE', 0, -46);
    ctx.strokeStyle = '#8a8f98'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-9, 34); ctx.lineTo(-4, 6); ctx.moveTo(9, 34); ctx.lineTo(4, 6); ctx.stroke();
    ctx.fillStyle = '#7a5226'; ctx.fillRect(-16, 2, 32, 15);
    ctx.fillStyle = '#ffd76a';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-11 + i * 4.4, 1 - (i % 2) * 3, 3.2, 0, 6.29); ctx.fill(); }
  }
}

// Drifting cloud shadows, bird flocks and dusk fireflies: the sky is alive.
function drawSkyLife(ctx, game, W, H, x0, y0) {
  const t = game.time;
  for (let i = 0; i < 12; i++) {
    const cx = ((i * 613 + t * (13 + i % 4 * 4)) % (WORLD.w + 700)) - 350 - x0;
    const cy = ((i * 389) % (WORLD.h + 400)) - 200 - y0;
    if (cx < -320 || cx > W + 320 || cy < -200 || cy > H + 200) continue;
    ctx.fillStyle = 'rgba(24,36,48,0.13)';
    ctx.beginPath(); ctx.ellipse(cx + 46, cy + 40, 128, 40, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    for (const [ox, oy, r] of [[-70, 6, 44], [-24, -8, 58], [34, -4, 52], [82, 8, 38]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, r, r * 0.42, 0, 0, 6.29); ctx.fill();
    }
  }
  // three bird flocks crossing the continent on slow circuits
  ctx.strokeStyle = 'rgba(28,36,48,0.75)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (let f = 0; f < 3; f++) {
    const fx = ((t * (26 + f * 7) + f * 1900) % (WORLD.w + 600)) - 300 - x0;
    const fy = 700 + f * 1050 + Math.sin(t * 0.24 + f * 2.1) * 150 - y0;
    if (fx < -260 || fx > W + 260 || fy < -120 || fy > H + 120) continue;
    for (let b = 0; b < 7; b++) {
      const bx = fx - Math.abs(b - 3) * 30, by = fy + Math.abs(b - 3) * 15;
      const flap = Math.sin(t * 9 + b * 1.3) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 10, by - flap); ctx.quadraticCurveTo(bx, by + 3, bx, by);
      ctx.quadraticCurveTo(bx, by + 3, bx + 10, by - flap); ctx.stroke();
    }
  }
  // fireflies in the marsh, hollow and lakeshore as light fades
  const dark = Math.max(0, Math.abs(game.dayT - 0.5) * 2 - 0.4);
  if (dark > 0.05) {
    const rng = makeRng(99);
    for (let i = 0; i < 90; i++) {
      const wx = 3800 + rng() * 1200, wy = 1700 + rng() * 1900;
      const sx = wx - x0 + Math.sin(t * 1.7 + i * 2.3) * 16;
      const sy = wy - y0 - 22 + Math.cos(t * 2.2 + i) * 11;
      if (sx < 0 || sx > W || sy < 0 || sy > H) continue;
      ctx.fillStyle = `rgba(190,255,150,${(0.35 + 0.55 * Math.abs(Math.sin(t * 2.6 + i * 1.7))).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(sx, sy, 2.6, 0, 6.29); ctx.fill();
    }
  }
}

function drawWeather(ctx, game, W, H) {
  const { dayT, weather } = game;
  // dawn/dusk warmth and a low sun glow on the horizon side
  const golden = Math.max(0, 1 - Math.abs(Math.abs(dayT - 0.5) - 0.21) * 6.5);
  if (golden > 0.03) {
    ctx.fillStyle = `rgba(255,150,64,${(golden * 0.17).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    const sunX = dayT < 0.5 ? W * 0.9 : W * 0.1; // east at dawn, west at dusk
    const g2 = ctx.createRadialGradient(sunX, H * 0.3, 10, sunX, H * 0.3, H * 0.85);
    g2.addColorStop(0, `rgba(255,196,96,${(golden * 0.42).toFixed(3)})`);
    g2.addColorStop(1, 'rgba(255,150,64,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = `rgba(255,226,160,${(golden * 0.95).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(sunX, H * 0.3, 30, 0, 6.29); ctx.fill();
  }
  // dusk/night tint: dayT 0..1, noon at 0.5
  const dark = Math.max(0, Math.abs(dayT - 0.5) * 2 - 0.55) * 0.85;
  if (dark > 0.02) {
    ctx.fillStyle = `rgba(16,22,52,${dark.toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    // stars + moon
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const rng = makeRng(42);
    for (let i = 0; i < 90; i++) ctx.fillRect(rng() * W, rng() * H * 0.5, 2, 2);
    ctx.fillStyle = '#fdf6d8'; ctx.beginPath(); ctx.arc(W - 120, 74, 26, 0, 6.29); ctx.fill();
    ctx.fillStyle = `rgba(16,22,52,${(dark + 0.2).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(W - 108, 66, 22, 0, 6.29); ctx.fill();
  }
  if (weather === 'rain') {
    ctx.strokeStyle = 'rgba(190,220,255,0.55)'; ctx.lineWidth = 2;
    const rng = makeRng(Math.floor(game.time * 8));
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = rng() * W, y = rng() * H;
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
  }
  if (weather === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    const rng = makeRng(Math.floor(game.time * 6));
    for (let i = 0; i < 170; i++) {
      const x = (rng() * W + Math.sin(game.time * 1.4 + i) * 22 + W) % W;
      const y = (rng() * H + game.time * (26 + (i % 5) * 9)) % H;
      ctx.beginPath(); ctx.arc(x, y, 1.8 + (i % 3), 0, 6.29); ctx.fill();
    }
  }
  if (weather === 'dust') {
    ctx.fillStyle = 'rgba(222,176,110,0.20)'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(240,205,145,0.5)'; ctx.lineWidth = 2.4;
    const rng = makeRng(Math.floor(game.time * 10));
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = rng() * W, y = rng() * H;
      ctx.moveTo(x, y); ctx.lineTo(x + 34 + rng() * 30, y - 4);
    }
    ctx.stroke();
  }
  if (weather === 'fog') {
    for (let i = 0; i < 7; i++) {
      const fy = ((i * 173 + game.time * 9) % (H + 180)) - 90;
      const g3 = ctx.createLinearGradient(0, fy - 56, 0, fy + 56);
      g3.addColorStop(0, 'rgba(226,238,232,0)');
      g3.addColorStop(0.5, 'rgba(226,238,232,0.34)');
      g3.addColorStop(1, 'rgba(226,238,232,0)');
      ctx.fillStyle = g3; ctx.fillRect(0, fy - 56, W, 112);
    }
  }
  // soft vignette for a cinematic frame
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,16,24,0.30)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

// ---------------- HUD ----------------
export function drawHud(ctx, game, W, H) {
  const p = game.player, q = game.quest;
  // top-left: title + district + clock
  panel(ctx, 16, 14, 330, 74);
  ctx.fillStyle = '#ffd76a'; ctx.font = '900 21px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('VERDANT REACH', 30, 42);
  ctx.fillStyle = '#e8f2e4'; ctx.font = '600 13.5px system-ui';
  ctx.fillText(`${game.district.name} — ${game.district.blurb}`, 30, 63, 300);
  ctx.fillStyle = '#bcd8ff'; ctx.font = '600 12px system-ui';
  const hh = Math.floor(game.dayT * 24), mm = Math.floor((game.dayT * 24 - hh) * 60);
  const wxLabel = { rain: '☂ rain', snow: '❄ snow', dust: '≋ dust wind', fog: '☁ mist', clear: '☀ clear' }[game.weather] || '☀ clear';
  const charted = Math.round(100 * (p.discovered.size / LANDMARKS.length * 0.5 + (game.visited ? game.visited.size / DISTRICTS.length : 0) * 0.3 + game.questIndex / QUESTS.length * 0.2));
  ctx.fillText(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}  ${wxLabel}  ·  Day ${game.day}  ·  Atlas ${charted}% charted`, 30, 80, 300);

  // compass
  panel(ctx, W / 2 - 150, 14, 300, 34);
  ctx.font = '800 14px system-ui'; ctx.textAlign = 'center';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  dirs.forEach((d, i) => {
    let rel = ((i * Math.PI / 4 - (p.dir + Math.PI / 2)) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    if (Math.abs(rel) > 1.25) return;
    ctx.fillStyle = d === 'N' ? '#ffd76a' : '#dfe9f2';
    ctx.fillText(d, W / 2 + rel * 105, 37);
  });
  if (q) { // quest marker on compass
    let rel = ((Math.atan2(q.target[1] - p.y, q.target[0] - p.x) + Math.PI / 2 - (p.dir + Math.PI / 2)) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    rel = Math.max(-1.3, Math.min(1.3, rel));
    ctx.fillStyle = '#ffd76a'; ctx.font = '900 16px system-ui';
    ctx.fillText('★', W / 2 + rel * 105, 37);
  }

  // top-right: quest tracker
  if (q) {
    panel(ctx, W - 356, 14, 340, game.errand ? 122 : 96);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd76a'; ctx.font = '900 13px system-ui';
    ctx.fillText(`★ TASK ${game.questIndex + 1}/${QUESTS.length} — ${q.title.toUpperCase()}`, W - 340, 38, 308);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px system-ui';
    wrapText(ctx, q.task, W - 340, 59, 308, 19);
    const dist = Math.round(Math.hypot(q.target[0] - p.x, q.target[1] - p.y) / 10);
    ctx.fillStyle = '#bcd8ff'; ctx.font = '700 13px system-ui';
    ctx.fillText(`→ ${q.targetName} · ${dist} m · reward ${q.reward} coins`, W - 340, 100, 308);
    if (game.errand) {
      const ed = Math.round(Math.hypot(game.errand.target[0] - p.x, game.errand.target[1] - p.y) / 10);
      ctx.fillStyle = '#c8ffd9'; ctx.font = '700 12.5px system-ui';
      ctx.fillText(`✉ Errand: ${game.errand.task} · ${ed} m`, W - 340, 122, 308);
    }
  } else {
    panel(ctx, W - 356, 14, 340, 64);
    ctx.fillStyle = '#ffd76a'; ctx.font = '900 15px system-ui'; ctx.textAlign = 'left';
    ctx.fillText('★ ATLAS COMPLETE — free roam!', W - 340, 42);
    ctx.fillStyle = '#fff'; ctx.font = '600 13px system-ui';
    ctx.fillText('Every road charted. The Reach is yours.', W - 340, 63);
  }

  // bottom-left: vitals + satchel
  panel(ctx, 16, H - 104, 320, 88);
  bar(ctx, 30, H - 88, 200, 13, p.hp / p.maxHp, '#e84f4f', `♥ ${Math.ceil(p.hp)}/${p.maxHp}`);
  bar(ctx, 30, H - 66, 200, 11, p.stamina / 100, '#5fd06a', '⚡ stamina');
  ctx.fillStyle = '#ffe9a8'; ctx.font = '800 15px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(`● ${p.coins} coins ·  ★ ${p.shards}/${game.world.shards.length} shards  ◆ ${p.discovered.size}/${LANDMARKS.length} landmarks`, 30, H - 32, 292);
  ctx.fillStyle = '#cfe0cc'; ctx.font = '600 12px system-ui';
  ctx.fillText(game.mounted ? `Riding ${game.mounted.name} · ${Math.round(Math.abs(game.mounted.speed) / 10)} km/h — E dismount · Shift boost`
    : 'WASD move · Shift run · E talk / ride · F fish · Click attack · M map', 30, H - 50 + 34, 292);

  drawMinimap(ctx, game, W - 272, H - 272, 256);
  if (game.banner) {
    ctx.save(); ctx.globalAlpha = Math.min(1, game.banner.t);
    panel(ctx, W / 2 - 280, 118, 560, 58);
    ctx.fillStyle = '#ffd76a'; ctx.font = '900 24px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(game.banner.text, W / 2, 146, 530);
    ctx.fillStyle = '#e8f2e4'; ctx.font = '600 14px system-ui';
    ctx.fillText(game.banner.sub, W / 2, 167, 530);
    ctx.restore();
  }
  if (game.dialogue) {
    panel(ctx, W / 2 - 380, H - 196, 760, 76);
    ctx.fillStyle = '#ffd76a'; ctx.font = '900 16px system-ui'; ctx.textAlign = 'left';
    ctx.fillText(game.dialogue.name, W / 2 - 356, H - 166);
    ctx.fillStyle = '#fff'; ctx.font = '600 16px system-ui';
    wrapText(ctx, '“' + game.dialogue.line + '”', W / 2 - 356, H - 142, 712, 21);
  }
  if (game.prompt) {
    ctx.font = '800 15px system-ui';
    const w = ctx.measureText(game.prompt).width + 34;
    panel(ctx, W / 2 - w / 2, H - 252, w, 36);
    ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center';
    ctx.fillText(game.prompt, W / 2, H - 229);
  }
  if (game.toast) {
    ctx.font = '800 16px system-ui';
    const w = ctx.measureText(game.toast).width + 36;
    panel(ctx, W / 2 - w / 2, 186, w, 38);
    ctx.fillStyle = '#c8ffd9'; ctx.textAlign = 'center';
    ctx.fillText(game.toast, W / 2, 211);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(14,24,32,0.78)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.45)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.stroke();
}
function bar(ctx, x, y, w, h, frac, color, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.01) { ctx.beginPath(); ctx.roundRect(x, y, w * Math.max(0.04, Math.min(1, frac)), h, h / 2); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.font = '800 11.5px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(text, x + w + 10, y + h - 1.5);
}
function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, yy); line = ''; yy += lh; }
    line += word + ' ';
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

// ---------------- maps ----------------
export function drawMinimap(ctx, game, x, y, size) {
  panel(ctx, x - 8, y - 8, size + 16, size * 0.78 + 34);
  ctx.fillStyle = '#ffd76a'; ctx.font = '900 12.5px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('◆ VERDANT REACH — M for atlas', x, y + 8);
  ctx.fillStyle = '#ffd76a'; ctx.font = '900 13px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText('N ↑', x + size, y + 8); ctx.textAlign = 'left';
  drawMapInto(ctx, game, x, y + 16, size, size * 0.78, false);
}
export function atlasRect(W, H) {
  const mw = Math.min(W - 140, (H - 176) * WORLD.w / WORLD.h), mh = mw * WORLD.h / WORLD.w;
  return { x: (W - mw) / 2, y: (H - mh) / 2 - 16, w: mw, h: mh };
}
export function drawFullMap(ctx, game, W, H) {
  ctx.fillStyle = 'rgba(10,16,24,0.72)'; ctx.fillRect(0, 0, W, H);
  const { x, y, w: mw, h: mh } = atlasRect(W, H);
  panel(ctx, x - 18, y - 54, mw + 36, mh + 92);
  ctx.fillStyle = '#ffd76a'; ctx.font = '900 26px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('◆  THE CARTOGRAPHER’S ATLAS — VERDANT REACH', W / 2, y - 18, mw);
  drawMapInto(ctx, game, x, y, mw, mh, true);
  ctx.fillStyle = '#e8f2e4'; ctx.font = '700 14.5px system-ui';
  const q = game.quest;
  ctx.fillText(q ? `★ Task ${game.questIndex + 1}/${QUESTS.length}: ${q.task}  →  ${q.targetName}   ·   Click a charted district to travel   ·   M / Esc close`
                 : 'Atlas complete — click a district to travel · M / Esc to close', W / 2, y + mh + 28, mw);
  // legend, compass rose and scale bar dress the atlas like a real chart
  ctx.textAlign = 'left'; ctx.font = '700 12.5px system-ui';
  panel(ctx, x + 8, y + mh - 34, 548, 27);
  const legend = [['#ffd76a', '★ task'], ['#ffd76a', '◆ landmark'], ['#f5e6bd', '— road'], ['#ffbe2e', '┄ golden route'], ['#ffffff', '➤ you']];
  legend.forEach(([c, txt], i) => {
    ctx.fillStyle = c; ctx.fillText(txt, x + 18 + i * 108, y + mh - 16);
  });
  const cx = x + mw - 44, cy = y + 46;
  ctx.strokeStyle = 'rgba(255,215,106,0.85)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(cx, cy, 30, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.moveTo(cx, cy - 36); ctx.lineTo(cx - 7, cy); ctx.lineTo(cx + 7, cy); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8f2e4';
  ctx.beginPath(); ctx.moveTo(cx, cy + 36); ctx.lineTo(cx - 7, cy); ctx.lineTo(cx + 7, cy); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx - 36, cy); ctx.lineTo(cx, cy - 7); ctx.lineTo(cx, cy + 7); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx + 36, cy); ctx.lineTo(cx, cy - 7); ctx.lineTo(cx, cy + 7); ctx.closePath(); ctx.fill();
  ctx.font = '900 15px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd76a';
  ctx.fillText('N', cx, cy - 42);
  const barW = mw * 1000 / WORLD.w;
  ctx.fillStyle = '#14202c'; ctx.fillRect(x + mw - barW - 14, y + mh - 22, barW / 2, 7);
  ctx.fillStyle = '#f5e6bd'; ctx.fillRect(x + mw - barW / 2 - 14, y + mh - 22, barW / 2, 7);
  ctx.strokeStyle = 'rgba(20,32,44,0.8)'; ctx.lineWidth = 1.2;
  ctx.strokeRect(x + mw - barW - 14, y + mh - 22, barW, 7);
  ctx.fillStyle = '#fff'; ctx.font = '700 11px system-ui';
  ctx.fillText('100 m', x + mw - barW / 2 - 14, y + mh - 28);
}
function drawMapInto(ctx, game, x, y, w, h, detailed) {
  const sx = v => x + v / WORLD.w * w, sy = v => y + v / WORLD.h * h;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.clip();
  // biome blobs
  ctx.fillStyle = '#2e6f9e'; ctx.fillRect(x, y, w, h);
  for (const d of DISTRICTS) {
    ctx.fillStyle = BIOME_STYLE[d.biome].ground;
    ctx.beginPath(); ctx.ellipse(sx(d.x), sy(d.y), d.r / WORLD.w * w * 1.02, d.r / WORLD.h * h * 1.02, 0, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#2e6f9e';
  ctx.beginPath(); ctx.ellipse(sx(1620), sy(2520), 430 / WORLD.w * w, 300 / WORLD.h * h, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(sx(4620), sy(3300), 360 / WORLD.w * w, 260 / WORLD.h * h, 0, 0, 6.29); ctx.fill();
  ctx.fillRect(x, sy(3520), w, h);
  ctx.strokeStyle = '#2e6f9e'; ctx.lineWidth = detailed ? 7 : 4.4; ctx.lineCap = 'round';
  ctx.beginPath();
  RIVER.forEach(([rx, ry], i) => i ? ctx.lineTo(sx(rx), sy(ry)) : ctx.moveTo(sx(rx), sy(ry)));
  ctx.stroke();
  ctx.fillStyle = 'rgba(210,235,255,0.9)';
  ctx.beginPath(); ctx.ellipse(sx(2920), sy(820), 380 / WORLD.w * w, 240 / WORLD.h * h, 0, 0, 6.29); ctx.fill();
  // roads
  ctx.strokeStyle = '#f5e6bd'; ctx.lineWidth = detailed ? 4.2 : 2.6; ctx.lineCap = 'round';
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([rx, ry], i) => i ? ctx.lineTo(sx(rx), sy(ry)) : ctx.moveTo(sx(rx), sy(ry)));
    ctx.stroke();
  }
  // route to quest
  if (game.route && game.route.length > 1) {
    ctx.strokeStyle = '#ffbe2e'; ctx.lineWidth = detailed ? 5.4 : 3.6; ctx.setLineDash([7, 7]);
    ctx.beginPath();
    game.route.forEach(([rx, ry], i) => i ? ctx.lineTo(sx(rx), sy(ry)) : ctx.moveTo(sx(rx), sy(ry)));
    ctx.stroke(); ctx.setLineDash([]);
  }
  // districts + landmarks (labels dodge each other so the chart stays legible)
  ctx.textAlign = 'center';
  const labelBoxes = [];
  const labelFree = (cx, cy, text, size) => {
    const w = text.length * size * 0.58, box = [cx - w / 2, cy - size, cx + w / 2, cy + 4];
    if (labelBoxes.some(b => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) return false;
    labelBoxes.push(box); return true;
  };
  for (const d of DISTRICTS) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx(d.x), sy(d.y), detailed ? 5 : 3.4, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(20,28,38,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
    if (detailed && labelFree(sx(d.x), sy(d.y) - 13, d.name, 14)) {
      ctx.font = '800 14px system-ui'; ctx.fillStyle = '#14202c';
      ctx.strokeStyle='rgba(20,28,38,0.9)'; ctx.lineWidth=3.4; ctx.strokeText(d.name, sx(d.x), sy(d.y) - 13);
      ctx.fillStyle = '#fff'; ctx.fillText(d.name, sx(d.x), sy(d.y) - 13);
    }
  }
  for (const lm of LANDMARKS) {
    const found = game.player.discovered.has(lm.id);
    ctx.fillStyle = found ? '#ffd76a' : 'rgba(255,255,255,0.55)';
    ctx.save(); ctx.translate(sx(lm.x), sy(lm.y)); ctx.rotate(Math.PI / 4);
    const r = detailed ? 5 : 3.4; ctx.fillRect(-r / 1.4, -r / 1.4, r * 1.42, r * 1.42); ctx.restore();
    if (detailed && found && labelFree(sx(lm.x), sy(lm.y) + 18, lm.name, 11)) {
      ctx.font = '700 11px system-ui'; ctx.strokeStyle = 'rgba(20,28,38,0.85)'; ctx.lineWidth = 3; ctx.strokeText(lm.name, sx(lm.x), sy(lm.y) + 18); ctx.fillStyle = '#ffe9a8';
      ctx.fillText(lm.name, sx(lm.x), sy(lm.y) + 18);
    }
  }
  // vehicles
  ctx.font = detailed ? '15px system-ui' : '10px system-ui';
  for (const v of game.world.vehicles) {
    ctx.fillText({ boat: '⛵', raft: '🛶', horse: '🐴', balloon: '🎈', sled: '🛷' }[v.kind] || '🛒', sx(v.x), sy(v.y) + 4);
  }
  // quest star + player arrow
  const q = game.quest;
  if (q) {
    ctx.fillStyle = '#ffd76a'; ctx.font = `900 ${detailed ? 26 : 17}px system-ui`;
    ctx.fillText('★', sx(q.target[0]), sy(q.target[1]) + 8);
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(sx(q.target[0]), sy(q.target[1]), (detailed ? 17 : 11) + Math.sin(game.time * 3) * 2.4, 0, 6.29); ctx.stroke();
  }
  const p = game.player;
  ctx.fillStyle = 'rgba(255,255,255,0.28)'; // view cone
  ctx.beginPath(); ctx.moveTo(sx(p.x), sy(p.y));
  ctx.arc(sx(p.x), sy(p.y), detailed ? 44 : 30, p.dir - 0.55, p.dir + 0.55);
  ctx.closePath(); ctx.fill();
  ctx.save(); ctx.translate(sx(p.x), sy(p.y)); ctx.rotate(p.dir);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#14202c'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(detailed ? 13 : 9, 0); ctx.lineTo(-8, -7); ctx.lineTo(-4, 0); ctx.lineTo(-8, 7); ctx.closePath();
  ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,215,106,0.6)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.stroke();
}
