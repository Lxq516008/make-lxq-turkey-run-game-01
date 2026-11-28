// Every sound is synthesised with the Web Audio API: no sound files, nothing to load.

let context = null;
let master = null;
let musicGain = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;
let musicTempo = 132;
let musicMood = 'run';

/** Start audio on the first click or key press (browsers keep it silent until then). */
export function unlockAudio() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return;
  }
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  context = new AudioContextClass();
  master = context.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(context.destination);
  musicGain = context.createGain();
  musicGain.gain.value = 0.32;
  musicGain.connect(master);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(frequency, duration, { type = 'square', volume = 0.3, slide = 0, delay = 0, destination = master } = {}) {
  if (!context) return;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (slide) oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, frequency + slide), start + duration);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function noise(duration, { volume = 0.3, filter = 1200, delay = 0 } = {}) {
  if (!context) return;
  const start = context.currentTime + delay;
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  source.buffer = buffer;
  const band = context.createBiquadFilter();
  band.type = 'lowpass';
  band.frequency.value = filter;
  const gain = context.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(band).connect(gain).connect(master);
  source.start(start);
}

/** A warbling gobble: a quick wobbling slide, three times. */
function gobble(pitch = 1) {
  for (let index = 0; index < 4; index += 1) {
    tone(420 * pitch - index * 30, 0.07, { type: 'sawtooth', volume: 0.16, slide: -160, delay: index * 0.07 });
  }
}

const SOUNDS = {
  jump: () => tone(380, 0.16, { type: 'square', volume: 0.14, slide: 360 }),
  flap: () => { noise(0.12, { volume: 0.22, filter: 2400 }); tone(560, 0.1, { type: 'triangle', volume: 0.12, slide: 300 }); },
  land: () => noise(0.06, { volume: 0.12, filter: 700 }),
  corn: () => { tone(880, 0.07, { type: 'square', volume: 0.1 }); tone(1320, 0.09, { type: 'square', volume: 0.09, delay: 0.05 }); },
  golden: () => [660, 880, 1100, 1320].forEach((f, i) => tone(f, 0.12, { type: 'triangle', volume: 0.16, delay: i * 0.05 })),
  pie: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, { type: 'triangle', volume: 0.18, delay: i * 0.07 })),
  hit: () => { noise(0.22, { volume: 0.4, filter: 900 }); tone(240, 0.25, { type: 'sawtooth', volume: 0.2, slide: -170 }); gobble(1.2); },
  grab: () => { tone(160, 0.3, { type: 'sawtooth', volume: 0.25, slide: -60 }); gobble(1.4); },
  throw: () => { noise(0.3, { volume: 0.18, filter: 3200 }); tone(1500, 0.3, { type: 'sine', volume: 0.08, slide: -900 }); },
  warn: () => { tone(980, 0.08, { type: 'square', volume: 0.12 }); tone(980, 0.08, { type: 'square', volume: 0.12, delay: 0.12 }); },
  spotted: () => { tone(740, 0.12, { type: 'square', volume: 0.2 }); tone(990, 0.22, { type: 'square', volume: 0.2, delay: 0.1 }); },
  hide: () => noise(0.25, { volume: 0.2, filter: 1600 }),
  slip: () => [392, 523, 659].forEach((f, i) => tone(f, 0.12, { type: 'triangle', volume: 0.15, delay: i * 0.06 })),
  trip: () => { noise(0.3, { volume: 0.35, filter: 500 }); tone(200, 0.35, { type: 'triangle', volume: 0.2, slide: -120, delay: 0.05 }); },
  oven: () => noise(0.5, { volume: 0.22, filter: 600 }),
  knifeDrop: () => tone(1800, 0.25, { type: 'sine', volume: 0.08, slide: -1100 }),
  knifeStick: () => { tone(2200, 0.18, { type: 'triangle', volume: 0.12 }); noise(0.05, { volume: 0.2, filter: 4000 }); },
  stage: () => [523, 659, 784].forEach((f, i) => tone(f, 0.2, { type: 'square', volume: 0.12, delay: i * 0.1 })),
  close: () => { tone(110, 0.14, { type: 'sine', volume: 0.35 }); tone(110, 0.14, { type: 'sine', volume: 0.3, delay: 0.2 }); },
  escape: () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.22, { type: 'triangle', volume: 0.2, delay: i * 0.11 })),
  caught: () => [392, 370, 349, 262].forEach((f, i) => tone(f, 0.35, { type: 'sawtooth', volume: 0.16, delay: i * 0.22 })),
  click: () => tone(660, 0.05, { type: 'square', volume: 0.1 }),
  gobble: () => gobble(1),
};

export function playSound(name) {
  if (!context || muted) return;
  const sound = SOUNDS[name];
  if (sound) sound();
}

// The chase tune: a plucky banjo-ish line over an oom-pah bass, quicker in each stage.
const MELODY = [0, 4, 7, 9, 7, 4, 2, 4, 0, 4, 7, 12, 9, 7, 4, 2];
const BASS = [0, 7, 5, 7];
const ROOTS = [196, 220, 247];

function musicTick() {
  if (!context || muted) return;
  const root = ROOTS[Math.min(ROOTS.length - 1, musicMood === 'title' ? 0 : musicMoodIndex)];
  const step = musicStep % 16;
  const note = MELODY[step];
  if (musicMood !== 'title' || step % 2 === 0) {
    tone(root * 2 * Math.pow(2, note / 12), 0.14, { type: 'triangle', volume: 0.22, destination: musicGain });
  }
  if (step % 4 === 0) tone(root / 2 * Math.pow(2, BASS[(step / 4) % 4] / 12), 0.2, { type: 'square', volume: 0.12, destination: musicGain });
  if (step % 2 === 1) noise(0.03, { volume: 0.05, filter: 6000 });
  musicStep += 1;
}

let musicMoodIndex = 0;

/** Play the tune for a mood ('title' or 'run') at the given stage (0 to 2). */
export function setMusic(mood, stageIndex = 0) {
  musicMood = mood;
  musicMoodIndex = stageIndex;
  musicTempo = mood === 'title' ? 112 : 132 + stageIndex * 14;
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = setInterval(musicTick, 60000 / musicTempo / 2);
}

export function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
}
