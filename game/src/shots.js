// The screenshot scenes behind ?shot=title|chase|hide|escape. Each plays the real rules forward
// from a fixed seed with the autopilot at the controls until a moment worth showing, and holds
// that frame, so the same address always gives the same picture of real play.
import { STEP, VIEW } from './config.js';
import { autopilot } from './autopilot.js';
import { createRun, farmerScreenX, screenX, stepRun } from './run.js';

const LIMIT_SECONDS = 400;

/** Play `run` forward until `wanted(run)` holds (or the limit), steering with the autopilot. */
function playUntil(run, wanted, plan = {}) {
  const memory = {};
  while (run.time < LIMIT_SECONDS) {
    stepRun(run, autopilot(run, memory, plan), STEP);
    run.sounds.length = 0;
    if (wanted(run)) return true;
  }
  return false;
}

const onScreen = (run, kind, test = () => true) => run.entities.some((entity) => entity.active && entity.kind === kind
  && screenX(run, entity.x) > 560 && screenX(run, entity.x) < VIEW.width - 160 && test(entity));

const SCENES = {
  title: () => ({ screen: 'title', run: null, time: 3.1, save: { best: 5235, stars: 3, escapes: 2, reached: 2 } }),

  /** The kitchen: the farmer at Pip's heels with a knife raised, an oven blasting ahead. */
  chase: (seed) => {
    const run = createRun(seed);
    playUntil(run, (r) => r.stageIndex === 2 && !r.outcome && r.farmer.mode === 'chase' && r.farmer.warn > 0.3
      && farmerScreenX(r) > 150 && onScreen(r, 'oven', (oven) => oven.state === 'blast'));
    return { screen: 'play', run, time: run.time };
  },

  /** Hiding in the barn while Farmer Hollis searches with his lantern, the suspicion meter rising. */
  hide: (seed) => {
    const run = createRun(seed, 1);
    playUntil(run, (r) => r.turkey.hidden && r.farmer.mode === 'search' && r.farmer.facing === 1 && r.farmer.searchMeter > 0.45,
      { hide: true, sneak: true, minHide: 99 });
    return { screen: 'play', run, time: run.time };
  },

  /** Out of the back door: the escape screen with its stars and tally. */
  escape: (seed) => {
    const run = createRun(seed);
    playUntil(run, (r) => r.outcome && r.endTimer > 2.4);
    return { screen: 'end', run, time: run.time, newBest: true, save: { best: 0, stars: 0, escapes: 0, reached: 0 } };
  },

  /** Caught: the farmer wins this one. */
  caught: (seed) => {
    const run = createRun(seed);
    playUntil(run, (r) => r.outcome && r.endTimer > 2.4);
    return { screen: 'end', run, time: run.time, newBest: false, save: { best: 5235, stars: 3, escapes: 2, reached: 2 } };
  },
};

/** Read ?shot=<scene>&seed=<n> from the address; null for an ordinary game. */
export function readShotScene(search) {
  const params = new URLSearchParams(search);
  const name = params.get('shot');
  if (!name || !SCENES[name]) return null;
  const seed = Number(params.get('seed') ?? 2) >>> 0;
  return { name, build: () => SCENES[name](seed) };
}
