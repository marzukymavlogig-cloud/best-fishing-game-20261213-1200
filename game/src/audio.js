// WebAudio synthesis: every sound is made in code — splash, plip, reel clicks,
// the snap of a line, a catch jingle, and a soft lake ambience of lapping water.

let ctx = null;
let master = null;
let muted = false;
let ambienceOn = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startAmbience();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.2, freq = 900, q = 0.8, delay = 0, slideTo = null } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = q;
  if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

function startAmbience() {
  if (!ctx || ambienceOn) return;
  ambienceOn = true;
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.055;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.14;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.028;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start(); lfo.start();
}

export const sfx = {
  castWhoosh() { noise(0.35, { gain: 0.14, freq: 1400, slideTo: 500, q: 1.4 }); },
  splash(big = false) { noise(big ? 0.5 : 0.3, { gain: big ? 0.3 : 0.18, freq: 800, slideTo: 240 }); tone(320, 0.18, { gain: 0.06, slideTo: 140 }); },
  nibble() { tone(880, 0.09, { gain: 0.07, slideTo: 620 }); },
  bitePlip() { tone(1240, 0.12, { gain: 0.16, slideTo: 520 }); tone(1860, 0.16, { gain: 0.1, delay: 0.05, slideTo: 900 }); noise(0.16, { gain: 0.12, freq: 1100, slideTo: 400 }); },
  hookSet() { tone(520, 0.14, { type: 'triangle', gain: 0.16, slideTo: 880 }); },
  reelClick() { noise(0.03, { gain: 0.05, freq: 2600, q: 3 }); },
  lineCreak() { tone(190, 0.22, { type: 'sawtooth', gain: 0.035, slideTo: 260 }); },
  snap() { noise(0.12, { gain: 0.3, freq: 3200, q: 2 }); tone(1500, 0.3, { gain: 0.12, slideTo: 300 }); },
  escape() { noise(0.4, { gain: 0.16, freq: 700, slideTo: 200 }); tone(440, 0.35, { gain: 0.08, slideTo: 220 }); },
  catchJingle(rare = false) {
    const notes = rare ? [659, 784, 988, 1319, 1568] : [523, 659, 784, 1047];
    notes.forEach((n, i) => tone(n, 0.34, { type: 'triangle', gain: 0.15, delay: i * 0.09 }));
    noise(0.45, { gain: 0.14, freq: 900, slideTo: 300 });
  },
  coin() { tone(1568, 0.1, { gain: 0.1 }); tone(2093, 0.22, { gain: 0.1, delay: 0.07 }); },
  buy() { tone(784, 0.12, { type: 'triangle', gain: 0.12 }); tone(1175, 0.2, { type: 'triangle', gain: 0.12, delay: 0.08 }); },
  denied() { tone(220, 0.18, { type: 'square', gain: 0.05 }); },
  ui() { tone(740, 0.06, { gain: 0.05 }); },
  dayEnd() { [392, 523, 659, 784].forEach((n, i) => tone(n, 0.6, { type: 'triangle', gain: 0.12, delay: i * 0.16 })); },
};
