// Synthesised sound, no audio files: a cannon's boom, a splash, a coin's
// clink and a hull's groan, all from one WebAudio context, made on the first
// gesture so the browser's autoplay rules stay happy.
let context = null;

function ac() {
  if (context === null) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

function tone(freq, dur, type, gain, slideTo) {
  const ctx = ac();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  amp.gain.setValueAtTime(gain, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

function noise(dur, gain, lowpass) {
  const ctx = ac();
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.connect(filter);
  filter.connect(amp);
  amp.connect(ctx.destination);
  src.start();
}

export function playCannon() {
  noise(0.5, 0.5, 420);
  tone(90, 0.4, 'sine', 0.4, 38);
}

export function playSplash() {
  noise(0.3, 0.25, 900);
}

export function playCoin() {
  tone(880, 0.09, 'sine', 0.18);
  setTimeout(() => tone(1318, 0.12, 'sine', 0.15), 70);
}

export function playHit() {
  noise(0.25, 0.35, 300);
  tone(140, 0.25, 'sawtooth', 0.2, 60);
}
