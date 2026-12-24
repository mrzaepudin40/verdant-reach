// Tiny synth: footsteps, chimes, combat thuds and a wandering lute loop.
// All WebAudio, no files. Starts on first user gesture (browser policy).
let ctx = null, master = null, musicTimer = null, noteIdx = 0;
const SCALE = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3];
const MELODY = [0, 2, 4, 5, 4, 2, 1, 2, 0, 2, 4, 7, 5, 4, 2, 1];

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    musicTimer = setInterval(playNote, 460);
  } catch (e) { /* audio is optional */ }
}
function tone(freq, dur, type = 'sine', vol = 0.16, slide = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g); g.connect(master); o.start(); o.stop(ctx.currentTime + dur);
}
function playNote() {
  if (!ctx || document.hidden) return;
  const n = MELODY[noteIdx++ % MELODY.length];
  tone(SCALE[n], 0.55, 'triangle', 0.055);
  if (noteIdx % 8 === 0) tone(SCALE[n] / 2, 1.4, 'sine', 0.05);
}
export const sfx = {
  step() { tone(90 + Math.random() * 30, 0.07, 'sine', 0.03, -30); },
  swing() { tone(620, 0.14, 'sawtooth', 0.035, -420); },
  hit() { tone(160, 0.16, 'square', 0.09, -80); },
  hurt() { tone(220, 0.22, 'sawtooth', 0.10, -120); },
  shard() { tone(1318, 0.28, 'sine', 0.12); setTimeout(() => tone(1760, 0.34, 'sine', 0.10), 70); },
  quest() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'triangle', 0.13), i * 110)); },
  discover() { tone(784, 0.4, 'triangle', 0.12); setTimeout(() => tone(1175, 0.55, 'triangle', 0.11), 120); },
  mount() { tone(392, 0.25, 'triangle', 0.10); setTimeout(() => tone(523, 0.3, 'triangle', 0.10), 90); },
  coin() { tone(1568, 0.16, 'square', 0.05); },
};
