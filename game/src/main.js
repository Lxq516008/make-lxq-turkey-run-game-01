// Gobble Getaway: the page wiring. Sizes the canvas, runs the fixed-step loop and moves between
// the title, the run, pause and the end screen.
import { STEP, VIEW } from './config.js';
import { createInput } from './input.js';
import { createRun, runScore, runStars, stepRun } from './run.js';
import { drawRun } from './render.js';
import { drawEnd, drawPause, drawTitle } from './screens.js';
import { isMuted, playSound, setMusic, stopMusic, toggleMute, unlockAudio } from './audio.js';
import { loadSave, recordRun } from './save.js';
import { clockSeed } from './random.js';
import { readShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const shot = readShotScene(window.location.search);
const save = loadSave(!shot);

const state = {
  screen: 'title',
  run: null,
  time: 0,
  buttons: [],
  newBest: false,
  lastStage: 0,
};

function fitCanvas() {
  const ratio = window.devicePixelRatio || 1;
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${VIEW.width * scale}px`;
  canvas.style.height = `${VIEW.height * scale}px`;
  canvas.width = Math.round(VIEW.width * scale * ratio);
  canvas.height = Math.round(VIEW.height * scale * ratio);
  state.scale = (canvas.width / VIEW.width);
}

function toCanvas(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return { x: ((clientX - rect.left) / rect.width) * VIEW.width, y: ((clientY - rect.top) / rect.height) * VIEW.height };
}

const input = createInput(canvas, toCanvas);

function announce(text) {
  status.textContent = text;
}

function startRun() {
  unlockAudio();
  state.run = createRun(clockSeed());
  state.screen = 'play';
  state.newBest = false;
  state.lastStage = 0;
  input.clearClicks();
  input.endStep();
  setMusic('run', 0);
  playSound('gobble');
  announce('Run! Farmer Hollis is right behind you.');
}

function goTitle() {
  state.screen = 'title';
  state.run = null;
  input.clearClicks();
  setMusic('title');
  announce('Gobble Getaway. Press Enter to run.');
}

function endRun() {
  const run = state.run;
  state.newBest = recordRun(save, { score: runScore(run), stars: runStars(run), escaped: run.outcome === 'escaped', stageReached: run.stageIndex }, !shot);
  state.screen = 'end';
  stopMusic();
  announce(run.outcome === 'escaped' ? `Escaped with ${runScore(run)} points!` : `Caught at ${Math.floor(run.distance)} metres.`);
}

function clickedButton() {
  const click = input.takeClick();
  if (!click) return null;
  const button = state.buttons.find((b) => click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h);
  if (button) playSound('click');
  return button ? button.id : 'background';
}

function handleMenus() {
  if (input.wasPressed('mute')) toggleMute();
  if (state.screen === 'title') {
    const clicked = clickedButton();
    if (clicked) unlockAudio();
    if (clicked === 'play' || input.wasPressed('confirm')) startRun();
    else if (clicked && !isMuted()) setMusic('title');
    return;
  }
  if (state.screen === 'play') {
    if (input.wasPressed('pause') || input.wasPressed('back')) {
      state.screen = 'pause';
      stopMusic();
      input.clearClicks();
    }
    return;
  }
  if (state.screen === 'pause') {
    const clicked = clickedButton();
    if (clicked === 'resume' || input.wasPressed('pause') || input.wasPressed('confirm')) {
      state.screen = 'play';
      setMusic('run', state.run.stageIndex);
      input.clearClicks();
    } else if (clicked === 'restart' || input.wasPressed('restart')) startRun();
    else if (clicked === 'title' || input.wasPressed('back')) goTitle();
    return;
  }
  if (state.screen === 'end') {
    const clicked = clickedButton();
    if (state.run.endTimer < 0.8) return;
    if (clicked === 'restart' || input.wasPressed('restart') || input.wasPressed('confirm')) startRun();
    else if (clicked === 'title' || input.wasPressed('back')) goTitle();
  }
}

function step() {
  handleMenus();
  if (state.screen === 'play' || state.screen === 'end') {
    const run = state.run;
    const controls = {
      jumpPressed: input.wasPressed('jump'),
      jumpHeld: input.isHeld('jump'),
      duckHeld: input.isHeld('duck'),
      sprintHeld: input.isHeld('sprint'),
      hidePressed: input.wasPressed('hide'),
    };
    if (state.screen === 'play') input.clearClicks();
    stepRun(run, state.screen === 'play' ? controls : {}, STEP);
    for (const sound of run.sounds) playSound(sound);
    run.sounds.length = 0;
    if (run.stageIndex !== state.lastStage) {
      state.lastStage = run.stageIndex;
      setMusic('run', run.stageIndex);
      announce(`Stage ${run.stageIndex + 1}.`);
    }
    if (state.screen === 'play' && run.outcome && run.endTimer > 0.9) endRun();
  }
  input.endStep();
  state.time += STEP;
}

function draw() {
  ctx.setTransform(state.scale, 0, 0, state.scale, 0, 0);
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (state.screen === 'title') {
    state.buttons = drawTitle(ctx, state.time, input.pointer, save);
    return;
  }
  drawRun(ctx, state.run, state.time, { hud: true, muted: isMuted() });
  if (state.screen === 'pause') state.buttons = drawPause(ctx, state.time, input.pointer);
  else if (state.screen === 'end') state.buttons = drawEnd(ctx, state.run, state.time, input.pointer, save, state.newBest);
  else state.buttons = [];
}

let last = performance.now();
let pending = 0;
function frame(now) {
  pending += Math.min(0.25, (now - last) / 1000);
  last = now;
  while (pending >= STEP) {
    step();
    pending -= STEP;
  }
  draw();
  requestAnimationFrame(frame);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);

if (shot) {
  // A screenshot scene: play the real rules forward to a fixed moment and hold that frame.
  const scene = shot.build();
  state.screen = scene.screen;
  state.run = scene.run;
  state.time = scene.time;
  state.newBest = scene.newBest ?? false;
  if (scene.save) Object.assign(save, scene.save);
  input.pointer.inside = false;
  draw();
  document.body.dataset.ready = '1';
} else {
  goTitle();
  requestAnimationFrame(frame);
}
