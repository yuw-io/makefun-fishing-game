// Tideledger sound: every effect is synthesised with WebAudio, no audio files.
// The context starts on the first user gesture; ambience is filtered noise swells.

let ctx = null;
let master = null;
let muted = false;
let ambienceOn = false;

export function initAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startAmbience();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}
export function isMuted() { return muted; }

function tone(freq, dur, type = "sine", vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, filterFreq, vol = 0.25, type = "lowpass", delay = 0, sweepTo = null) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(filterFreq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

function startAmbience() {
  if (!ctx || ambienceOn) return;
  ambienceOn = true;
  const len = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {           // pinkish noise for waves
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass"; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.028;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start(); lfo.start();
}

export const sfx = {
  cast() { noiseBurst(0.45, 2400, 0.12, "bandpass", 0, 500); },
  splash(big = false) {
    noiseBurst(big ? 0.55 : 0.32, big ? 900 : 1300, big ? 0.34 : 0.2, "lowpass");
    tone(big ? 180 : 260, 0.18, "sine", 0.08, 70);
  },
  nibble() { tone(880, 0.09, "sine", 0.1, 620); },
  bite() { tone(1320, 0.14, "triangle", 0.22, 990); tone(1760, 0.2, "triangle", 0.16, 1320, 0.07); },
  hook() { tone(520, 0.16, "triangle", 0.22, 880); noiseBurst(0.2, 1600, 0.14, "bandpass"); },
  reelClick() { noiseBurst(0.03, 3200, 0.05, "highpass"); },
  creak(tension01) { tone(90 + tension01 * 160, 0.12, "sawtooth", 0.015 + tension01 * 0.03); },
  snap() { noiseBurst(0.12, 4000, 0.3, "highpass"); tone(1400, 0.25, "square", 0.06, 220); },
  escape() { tone(660, 0.3, "sine", 0.14, 330); noiseBurst(0.3, 800, 0.12, "lowpass", 0.05); },
  catchJingle(rare = 0) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => tone(f, 0.32, "triangle", 0.16, null, i * 0.09));
    if (rare >= 2) [1319, 1568].forEach((f, i) => tone(f, 0.4, "triangle", 0.14, null, 0.36 + i * 0.11));
  },
  coin() { tone(1568, 0.09, "square", 0.05); tone(2093, 0.16, "square", 0.05, null, 0.06); },
  buy() { tone(784, 0.12, "triangle", 0.14); tone(1175, 0.2, "triangle", 0.14, null, 0.08); },
  denied() { tone(220, 0.18, "square", 0.07, 185); },
  page() { noiseBurst(0.16, 2000, 0.07, "bandpass", 0, 900); },
  bell() { tone(1047, 0.9, "sine", 0.16); tone(1568, 0.7, "sine", 0.07, null, 0.02); },
};
