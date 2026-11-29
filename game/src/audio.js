// TUMBLEWORKS — all sound is synthesised at run time with WebAudio: no
// audio files ship with the game. A thud is filtered noise, a pop is a
// quick pitch blip, a boom is a low sine drop with noise, and a win is a
// short arpeggio. The context is created lazily on the first user gesture.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function noiseBuffer(ac, seconds) {
  const buffer = ac.createBuffer(1, ac.sampleRate * seconds, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function playNoise(ac, { duration, frequency, gain, type = 'lowpass' }) {
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer(ac, duration);
  const filter = ac.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
  src.stop(ac.currentTime + duration);
}

function playTone(ac, { from, to, duration, gain, type = 'sine' }) {
  const osc = ac.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, ac.currentTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), ac.currentTime + duration);
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + duration);
}

export function playThud(strength) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const s = Math.max(0.05, Math.min(1, strength));
  playNoise(ac, { duration: 0.12, frequency: 300 + s * 500, gain: 0.12 + s * 0.25 });
}

export function playPop() {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  playTone(ac, { from: 520, to: 940, duration: 0.09, gain: 0.14, type: 'triangle' });
}

export function playBoom() {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  playTone(ac, { from: 160, to: 38, duration: 0.5, gain: 0.4 });
  playNoise(ac, { duration: 0.4, frequency: 900, gain: 0.25, type: 'bandpass' });
}

export function playClick() {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  playTone(ac, { from: 900, to: 700, duration: 0.05, gain: 0.08, type: 'square' });
}

export function playWin() {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const notes = [523, 659, 784, 1047];
  notes.forEach((freq, i) => {
    setTimeout(() => {
      playTone(ac, { from: freq, to: freq, duration: 0.22, gain: 0.16, type: 'triangle' });
    }, i * 110);
  });
}
