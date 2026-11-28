// Fliprock Isles - Freebuff build 2026-11-28
// Fliprock's sounds, synthesised with Web Audio: mining clicks, a block's thud, a shard's chime,
// the gravity flip's whoosh, and the two endings. No files, no network.
let ctx = null;
let master = null;
let noiseBuffer = null;
let drone = null;
let muted = false;

function makeNoise() {
  const frames = Math.floor(ctx.sampleRate * 1.2);
  noiseBuffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = Math.random() * 2 - 1;
}

function envelope(gain, at, attack, duration, peak) {
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + duration);
}

function tone(freq, duration, { type = 'sine', peak = 0.1, slide = 0, delay = 0 } = {}) {
  if (!ctx) return;
  const at = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(25, freq + slide), at + duration);
  envelope(gain, at, 0.008, duration, peak);
  osc.connect(gain).connect(master);
  osc.start(at);
  osc.stop(at + duration + 0.06);
}

function hiss(duration, { peak = 0.1, cutoff = 1600, sweep = 0, delay = 0 } = {}) {
  if (!ctx || !noiseBuffer) return;
  const at = ctx.currentTime + delay;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, at);
  if (sweep !== 0) filter.frequency.exponentialRampToValueAtTime(Math.max(70, cutoff + sweep), at + duration);
  const gain = ctx.createGain();
  envelope(gain, at, 0.004, duration, peak);
  source.connect(filter).connect(gain).connect(master);
  source.start(at);
  source.stop(at + duration + 0.08);
}

function startDrone() {
  if (!ctx || drone) return;
  const gain = ctx.createGain();
  gain.gain.value = 0.0001;
  gain.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 3);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  const a = ctx.createOscillator();
  const b = ctx.createOscillator();
  a.type = 'sine';
  b.type = 'triangle';
  a.frequency.value = 55;
  b.frequency.value = 82.5;
  const wobble = ctx.createOscillator();
  const wobbleGain = ctx.createGain();
  wobble.frequency.value = 0.06;
  wobbleGain.gain.value = 5;
  wobble.connect(wobbleGain).connect(b.frequency);
  a.connect(filter);
  b.connect(filter);
  filter.connect(gain).connect(master);
  a.start();
  b.start();
  wobble.start();
  drone = { a, b, wobble, gain };
}

export const sfx = {
  unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = muted ? 0.0001 : 0.4;
    master.connect(ctx.destination);
    makeNoise();
    startDrone();
    if (ctx.state === 'suspended') ctx.resume();
  },
  mine(progress) {
    hiss(0.045, { peak: 0.018 + progress * 0.02, cutoff: 700 + progress * 900 });
    tone(80 + progress * 70, 0.05, { type: 'square', peak: 0.025 });
  },
  broken() {
    hiss(0.17, { peak: 0.09, cutoff: 2400, sweep: -1800 });
    tone(140, 0.12, { type: 'triangle', peak: 0.05, slide: -50 });
  },
  place() {
    hiss(0.06, { peak: 0.045, cutoff: 800 });
    tone(170, 0.07, { type: 'square', peak: 0.04, slide: -50 });
  },
  jump() {
    tone(300, 0.11, { peak: 0.04, slide: 190 });
  },
  land() {
    hiss(0.07, { peak: 0.035, cutoff: 450 });
    tone(78, 0.09, { peak: 0.05, slide: -26 });
  },
  flip() {
    hiss(0.6, { peak: 0.09, cutoff: 500, sweep: 2600 });
    tone(196, 0.5, { type: 'sine', peak: 0.07, slide: 160 });
    tone(294, 0.5, { type: 'triangle', peak: 0.04, slide: -140, delay: 0.06 });
  },
  shard() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) =>
      tone(freq, 0.32, { type: 'triangle', peak: 0.08, delay: i * 0.06 }));
    hiss(0.5, { peak: 0.03, cutoff: 5200, sweep: -3000, delay: 0.04 });
  },
  hurt() {
    tone(120, 0.4, { type: 'sawtooth', peak: 0.1, slide: -80 });
    hiss(0.4, { peak: 0.12, cutoff: 900, sweep: -600 });
  },
  heal() {
    tone(392, 0.4, { type: 'sine', peak: 0.06 });
    tone(587.33, 0.5, { type: 'sine', peak: 0.05, delay: 0.1 });
  },
  win() {
    [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) =>
      tone(freq, 0.85, { type: 'triangle', peak: 0.09, delay: i * 0.12 }));
    hiss(1.6, { peak: 0.03, cutoff: 5600, sweep: -4400 });
  },
  lose() {
    [261.63, 220, 174.61, 130.81].forEach((freq, i) =>
      tone(freq, 0.9, { type: 'sawtooth', peak: 0.05, delay: i * 0.18 }));
    hiss(1.4, { peak: 0.12, cutoff: 1200, sweep: -1000 });
  },
  toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0.0001 : 0.4;
    return muted;
  },
  get muted() {
    return muted;
  },
};
