// Tiny synth: footsteps, chimes, combat thuds, a wandering lute loop over
// soft pad chords, dawn birdsong, hoofbeats, splashes and balloon bells.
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
const CHORDS = [[130.8, 196.0, 261.6], [110.0, 164.8, 220.0], [87.3, 130.8, 174.6], [98.0, 146.8, 196.0]];
function playNote() {
  if (!ctx || document.hidden) return;
  const n = MELODY[noteIdx++ % MELODY.length];
  tone(SCALE[n], 0.55, 'triangle', 0.055);
  if (noteIdx % 8 === 0) tone(SCALE[n] / 2, 1.4, 'sine', 0.05);
  if (noteIdx % 16 === 0) { // pad chord under the lute, one per phrase
    const chord = CHORDS[(noteIdx / 16) % CHORDS.length | 0];
    chord.forEach(f => tone(f, 3.6, 'sine', 0.028));
  }
  if (Math.random() < 0.05) { // a bird answers the lute
    const f = 2100 + Math.random() * 900;
    tone(f, 0.12, 'sine', 0.022, 500);
    setTimeout(() => tone(f * 1.12, 0.1, 'sine', 0.018, -350), 130);
  }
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
  hoof() { tone(70 + Math.random() * 24, 0.06, 'sine', 0.045, -24); },
  splash() { tone(420 + Math.random() * 160, 0.18, 'sine', 0.035, -260); },
  bell() { tone(1046, 0.7, 'sine', 0.07); tone(1568, 0.5, 'sine', 0.04); },
  errand() { [659, 880, 1175].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.11), i * 95)); },
  plip() { tone(880, 0.14, 'sine', 0.09, -520); },
  fish() { [784, 988, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sine', 0.1), i * 80)); },
  travel() { tone(523, 0.8, 'triangle', 0.08, 260); setTimeout(() => tone(784, 0.7, 'triangle', 0.07), 160); },
};
