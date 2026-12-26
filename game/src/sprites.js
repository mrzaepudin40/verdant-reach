// Vector sprites: people, vehicles, wildlife and landmark structures.
// Everything is drawn with canvas paths at render time — no image files,
// so the game stays a handful of static text files and loads offline.

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(20,30,20,0.28)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.29); ctx.fill();
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// A little traveller with cloak, satchel, map scroll and walking legs.
export function drawPerson(ctx, x, y, opts) {
  const { color = '#c94f4f', walk = 0, dir = 0, scale = 1, hero = false, swing = 0 } = opts;
  const s = scale, bob = Math.abs(Math.sin(walk)) * 2.2 * s;
  shadow(ctx, x, y + 14 * s, 13 * s, 5 * s);
  const flip = Math.cos(dir) < 0 ? -1 : 1;
  ctx.save(); ctx.translate(x, y - bob); ctx.scale(flip * s, s);
  // legs
  ctx.strokeStyle = '#3a3f4a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const legSwing = Math.sin(walk) * 7;
  ctx.beginPath(); ctx.moveTo(-3, 2); ctx.lineTo(-3 + legSwing, 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(3, 2); ctx.lineTo(3 - legSwing, 14); ctx.stroke();
  // cloak / tunic
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(-9, 6); ctx.quadraticCurveTo(-11, -14, 0, -16);
  ctx.quadraticCurveTo(11, -14, 9, 6); ctx.quadraticCurveTo(0, 10, -9, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.moveTo(-9, 6); ctx.quadraticCurveTo(-11, -14, -2, -16);
  ctx.quadraticCurveTo(-5, 0, -4, 8); ctx.closePath(); ctx.fill();
  // belt + satchel
  ctx.fillStyle = '#5a3d22'; ctx.fillRect(-8, -1, 16, 3.4);
  ctx.fillStyle = '#8a5a2e'; rr(ctx, 4, 1, 8, 7, 2); ctx.fill();
  // arm (swings a map-staff when attacking)
  ctx.strokeStyle = color; ctx.lineWidth = 4.6;
  const armA = swing > 0 ? -2.2 + swing * 3.4 : Math.sin(walk) * 0.5 + 0.4;
  ctx.beginPath(); ctx.moveTo(7, -10);
  ctx.lineTo(7 + Math.cos(armA) * 11, -10 + Math.sin(armA) * 11); ctx.stroke();
  if (hero) { // map-staff
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 3;
    const hx = 7 + Math.cos(armA) * 11, hy = -10 + Math.sin(armA) * 11;
    ctx.beginPath(); ctx.moveTo(hx, hy - 14); ctx.lineTo(hx + 4, hy + 10); ctx.stroke();
    ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(hx, hy - 16, 4, 0, 6.29); ctx.fill();
  }
  // head + hat
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(0, -21, 7.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = hero ? '#2e6f6a' : '#5a4632';
  ctx.beginPath(); ctx.ellipse(0, -25.5, 10.5, 3.4, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-6, -25); ctx.quadraticCurveTo(0, -36, 6, -25); ctx.closePath(); ctx.fill();
  if (hero) { ctx.fillStyle = '#ffd76a'; ctx.fillRect(-6, -27, 12, 2.4); }
  if (hero) { // red scarf streaming behind the cartographer
    ctx.fillStyle = '#c94f4f';
    ctx.beginPath(); ctx.moveTo(-4, -15);
    ctx.quadraticCurveTo(-16, -13 + Math.sin(walk * 1.4) * 2, -20, -7 + Math.sin(walk * 1.4 + 1) * 3);
    ctx.quadraticCurveTo(-11, -8, -4, -10); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawVehicle(ctx, v, t) {
  const { x, y, dir, kind, color } = v;
  ctx.save(); ctx.translate(x, y);
  // the balloon hangs upright whatever its heading; everything else turns
  ctx.rotate(kind === 'balloon' ? Math.sin(t * 0.7) * 0.045 : dir);
  ctx.scale(1.22, 1.22);
  if (kind === 'wagon') {
    shadow(ctx, 0, 16, 42, 12);
    // horse team
    for (const off of [-13, 13]) {
      ctx.fillStyle = '#6b4630';
      ctx.beginPath(); ctx.ellipse(52, off, 20, 9, 0, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.ellipse(74, off - 2, 9, 5.5, 0.4, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#3d2817'; ctx.fillRect(40, off - 3, 22, 3);
      ctx.strokeStyle = '#54371f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      const gallop = Math.sin(t * 9 + off) * (Math.abs(v.speed) > 4 ? 7 : 0);
      for (const lx of [40, 62]) for (const sgn of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(lx, off + sgn * 6);
        ctx.lineTo(lx + gallop * sgn, off + sgn * 13); ctx.stroke();
      }
    }
    ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(18, -8); ctx.lineTo(44, -13); ctx.moveTo(18, 8); ctx.lineTo(44, 13); ctx.stroke();
    // wagon bed + canopy + cargo
    ctx.fillStyle = color; rr(ctx, -34, -20, 54, 40, 6); ctx.fill();
    ctx.fillStyle = '#f3e6c8'; ctx.beginPath();
    ctx.moveTo(-32, -20); ctx.quadraticCurveTo(-8, -34, 16, -20);
    ctx.lineTo(16, 20); ctx.quadraticCurveTo(-8, 34, -32, 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(180,120,60,0.35)';
    for (let i = 0; i < 4; i++) ctx.fillRect(-28 + i * 12, -22, 5, 44);
    ctx.fillStyle = '#8a5a2e'; rr(ctx, -38, -14, 12, 28, 3); ctx.fill(); // crates
    ctx.fillStyle = '#c94f4f'; ctx.beginPath(); ctx.arc(-32, 0, 5, 0, 6.29); ctx.fill();
    // wheels
    for (const [wx, wy] of [[-22, -24], [-22, 24], [12, -24], [12, 24]]) {
      ctx.fillStyle = '#4a3220'; ctx.beginPath(); ctx.arc(wx, wy, 9, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#c9a15e'; ctx.lineWidth = 2.4;
      const a = t * (v.speed || 0) / 9;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(wx, wy);
        ctx.lineTo(wx + Math.cos(a + i * 2.1) * 8, wy + Math.sin(a + i * 2.1) * 8); ctx.stroke();
      }
    }
  } else if (kind === 'horse') {
    shadow(ctx, 0, 14, 30, 9);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 12, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(30, -6, 12, 7, 0.5, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#2e2118'; ctx.fillRect(8, -12, 20, 5); // mane
    ctx.beginPath(); ctx.moveTo(-24, -2); ctx.quadraticCurveTo(-40, 4, -36, 16);
    ctx.quadraticCurveTo(-28, 8, -22, 4); ctx.closePath(); ctx.fill(); // tail
    ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round';
    const gallop = Math.sin(t * 10) * (Math.abs(v.speed) > 4 ? 9 : 0);
    for (const [lx, sgn] of [[-16, -1], [-16, 1], [16, -1], [16, 1]]) {
      ctx.beginPath(); ctx.moveTo(lx, sgn * 8); ctx.lineTo(lx + gallop * sgn, sgn * 16); ctx.stroke();
    }
    ctx.fillStyle = '#a05a2c'; rr(ctx, -10, -10, 20, 20, 4); ctx.fill(); // saddle
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(-10, -2, 20, 3);
  } else if (kind === 'balloon') {
    // Sky balloon: striped envelope high above its ground shadow, ropes,
    // wicker basket and a burner flame. It flies over water and canyon alike.
    ctx.fillStyle = 'rgba(20,30,20,0.22)';
    ctx.beginPath(); ctx.ellipse(26, 34, 34, 11, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 2.4;
    for (const ox of [-16, -6, 6, 16]) { ctx.beginPath(); ctx.moveTo(ox, -64); ctx.lineTo(ox * 0.55, -26); ctx.stroke(); }
    const stripes = [color, '#f3e6c8', '#e8b34b', '#f3e6c8', color];
    stripes.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(0, -104, 44 - Math.abs(i - 2) * 11, 46, 0, 0, 6.29);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath(); ctx.ellipse(-16, -122, 13, 24, -0.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffd76a'; ctx.font = '900 17px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('★', 0, -98);
    ctx.fillStyle = '#8a5a2e'; rr(ctx, -17, -28, 34, 24, 4); ctx.fill();
    ctx.strokeStyle = '#6a4630'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-17, -22 + i * 6); ctx.lineTo(17, -22 + i * 6); ctx.stroke(); }
    const flame = 7 + Math.sin(t * 11) * 2.4 + (Math.abs(v.speed) > 4 ? 3 : 0);
    ctx.fillStyle = '#ffb03c';
    ctx.beginPath(); ctx.moveTo(-5, -30); ctx.quadraticCurveTo(0, -30 - flame * 2, 5, -30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c94f4f';
    ctx.beginPath(); ctx.moveTo(17, -24); ctx.lineTo(34, -19 + Math.sin(t * 6) * 2); ctx.lineTo(17, -13); ctx.closePath(); ctx.fill();
  } else if (kind === 'sled') {
    // Frostmere sled: long runners, bench, lantern and a husky in harness.
    shadow(ctx, 0, 15, 40, 10);
    ctx.strokeStyle = '#8a5a2e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const sgn of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(-34, sgn * 13); ctx.lineTo(26, sgn * 13);
      ctx.quadraticCurveTo(38, sgn * 13, 40, sgn * 6); ctx.stroke();
    }
    ctx.fillStyle = '#a8763e'; rr(ctx, -30, -14, 52, 28, 5); ctx.fill();
    ctx.fillStyle = color; rr(ctx, -26, -11, 30, 22, 4); ctx.fill(); // blanket bench
    ctx.fillStyle = '#c94f4f'; rr(ctx, -30, -13, 10, 26, 3); ctx.fill(); // backrest
    ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(24, 0, 5, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,215,106,0.35)'; ctx.beginPath(); ctx.arc(24, 0, 13, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(22, -8); ctx.lineTo(46, -5); ctx.moveTo(22, 8); ctx.lineTo(46, 5); ctx.stroke();
    // husky
    ctx.fillStyle = '#dfe9f2';
    ctx.beginPath(); ctx.ellipse(58, 0, 17, 9, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(76, -4, 8, 6, 0.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#6a7a9b';
    ctx.beginPath(); ctx.ellipse(56, -3, 14, 6, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(70, -10); ctx.lineTo(74, -17); ctx.lineTo(78, -9); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#dfe9f2'; ctx.lineWidth = 4;
    const trot = Math.sin(t * 12) * (Math.abs(v.speed) > 4 ? 7 : 0);
    for (const [lx, sgn] of [[48, -1], [48, 1], [66, -1], [66, 1]]) {
      ctx.beginPath(); ctx.moveTo(lx, sgn * 6); ctx.lineTo(lx + trot * sgn, sgn * 13); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(42, -2); ctx.quadraticCurveTo(32, -10, 36, -16); ctx.stroke(); // tail
  } else if (kind === 'raft') {
    // Mirror Lake raft: lashed logs, a crate, a lantern and a small sail.
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(-4, 0, 44, 22, 0, 0, 6.29); ctx.fill();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#8a6a42' : '#a8763e';
      rr(ctx, -38, -18 + i * 8, 76, 7, 3.5); ctx.fill();
    }
    ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-26, -20); ctx.lineTo(-26, 20); ctx.moveTo(24, -20); ctx.lineTo(24, 20); ctx.stroke();
    ctx.fillStyle = '#a8763e'; rr(ctx, -34, -12, 16, 16, 3); ctx.fill();
    ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(8, -46); ctx.stroke();
    ctx.fillStyle = '#fdf6e0';
    ctx.beginPath(); ctx.moveTo(10, -44); ctx.quadraticCurveTo(34, -30, 12, -10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5fd0a5';
    ctx.beginPath(); ctx.moveTo(8, -46); ctx.lineTo(24, -41); ctx.lineTo(8, -36); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(34, 12, 4.5, 0, 6.29); ctx.fill();
  } else { // boat
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(-6, 0, 46, 20, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(-40, -14); ctx.quadraticCurveTo(30, -18, 52, 0);
    ctx.quadraticCurveTo(30, 18, -40, 14); ctx.quadraticCurveTo(-48, 0, -40, -14); ctx.fill();
    ctx.fillStyle = '#8a5a2e'; rr(ctx, -34, -11, 66, 22, 5); ctx.fill();
    ctx.fillStyle = '#a8763e'; for (let i = 0; i < 5; i++) ctx.fillRect(-30 + i * 14, -11, 3, 22);
    // mast + sail
    ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(6, -52); ctx.stroke();
    ctx.fillStyle = '#fdf6e0';
    ctx.beginPath(); ctx.moveTo(8, -50); ctx.quadraticCurveTo(38, -34, 10, -12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c94f4f';
    ctx.beginPath(); ctx.moveTo(6, -52); ctx.lineTo(24, -47); ctx.lineTo(6, -42); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(-36, 0, 4.5, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

const FOE_STYLE = {
  wolf:     { body: '#6a707c', accent: '#454b56', r: 15 },
  scorpion: { body: '#b06a2c', accent: '#7a4416', r: 15 },
  wraith:   { body: '#cfe6ff', accent: '#7fb2e8', r: 15 },
  slime:    { body: '#5fd06a', accent: '#37994a', r: 15 },
  golem:    { body: '#7a7f9e', accent: '#b18cff', r: 18 },
  skeleton: { body: '#e8e2d0', accent: '#9a927c', r: 14 },
  boar:     { body: '#8a5a3c', accent: '#5f3c24', r: 16 },
  crab:     { body: '#d95f4b', accent: '#a83c2a', r: 14 },
};
export function drawFoe(ctx, f, t) {
  const st = FOE_STYLE[f.kind] || FOE_STYLE.slime;
  const bob = Math.abs(Math.sin(f.walk)) * 3;
  shadow(ctx, f.x, f.y + st.r * 0.8, st.r, 5);
  ctx.save(); ctx.translate(f.x, f.y - bob);
  if (f.hit > 0) ctx.globalAlpha = 0.55;
  ctx.fillStyle = st.body;
  ctx.beginPath(); ctx.ellipse(0, 0, st.r, st.r * 0.82, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = st.accent;
  if (f.kind === 'wolf' || f.kind === 'boar') {
    ctx.beginPath(); ctx.ellipse(st.r * 0.8, -3, 9, 7, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-st.r, -2); ctx.lineTo(-st.r - 12, -8); ctx.lineTo(-st.r + 2, 4); ctx.fill();
    if (f.kind === 'boar') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(st.r + 4, 2, 3.4, 0, 6.29); ctx.fill(); }
  } else if (f.kind === 'scorpion') {
    ctx.strokeStyle = st.accent; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-st.r, 0); ctx.quadraticCurveTo(-st.r - 16, -18, -st.r - 4, -26); ctx.stroke();
    ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(-st.r - 4, -27, 4.5, 0, 6.29); ctx.fill();
    for (const sgn of [-1, 1]) { ctx.beginPath(); ctx.arc(st.r + 6, sgn * 12, 7, 0, 6.29); ctx.fill(); }
  } else if (f.kind === 'crystal' || f.kind === 'golem') {
    ctx.fillStyle = st.accent;
    for (const [ox, h] of [[-8, 22], [0, 30], [8, 20]]) {
      ctx.beginPath(); ctx.moveTo(ox - 6, -6); ctx.lineTo(ox, -6 - h); ctx.lineTo(ox + 6, -6); ctx.closePath(); ctx.fill();
    }
  } else if (f.kind === 'wraith') {
    ctx.fillStyle = 'rgba(207,230,255,0.75)';
    ctx.beginPath(); ctx.moveTo(-st.r, 10);
    for (let i = 0; i <= 4; i++) ctx.quadraticCurveTo(-st.r + i * 8 + 4, 18 + Math.sin(t * 4 + i) * 3, -st.r + (i + 1) * 8, 10);
    ctx.lineTo(st.r, -st.r); ctx.quadraticCurveTo(0, -st.r - 12, -st.r, -st.r); ctx.closePath(); ctx.fill();
  } else if (f.kind === 'crab') {
    for (const sgn of [-1, 1]) { ctx.beginPath(); ctx.arc(st.r * 0.9, sgn * 14, 8, 0, 6.29); ctx.fill(); }
  }
  // eyes
  ctx.fillStyle = '#1c2430';
  ctx.beginPath(); ctx.arc(5, -4, 2.6, 0, 6.29); ctx.arc(12, -4, 2.6, 0, 6.29); ctx.fill();
  ctx.restore();
  if (f.hp < f.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(f.x - 16, f.y - st.r - 16, 32, 5);
    ctx.fillStyle = '#e84f4f'; ctx.fillRect(f.x - 15, f.y - st.r - 15, 30 * Math.max(0, f.hp / f.maxHp), 3);
  }
}
