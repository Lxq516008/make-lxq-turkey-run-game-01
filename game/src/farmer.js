// Farmer Hollis: chases the turkey, throws carving knives, searches hiding spots and trips over things.
import { FARMER } from './config.js';

const CHASE_LINES = ['Come back here, dinner!', 'The oven is already hot!', 'Nobody outruns Hollis!', 'Gravy waits for no bird!', 'Get back in the pan!'];
const THROW_LINES = ['Hold still!', 'Carving time!', 'Duck, will ya?'];
const SEARCH_LINES = ['Here, turkey turkey...', 'I can smell stuffing...', 'Where are you hiding?'];
const CONFUSED_LINES = ["Where'd it go?", 'Huh?!', 'Blasted bird!'];
const TRIP_LINES = ['Whoa—oof!', 'My knee!', 'Who left this here?!'];
const GRAB_LINES = ['Gotcha!—ow, slippery!', 'Got a feather!'];

export function createFarmer(random) {
  return {
    gap: FARMER.startGap,
    mode: 'chase',
    facing: 1,
    lookTimer: 1,
    searchMeter: 0,
    throwTimer: random.range(...FARMER.throwEvery) + 2,
    warn: 0,
    warnHigh: false,
    modeTimer: 0,
    lunge: 0,
    speech: null,
    speechTimer: 0,
    chatterTimer: 3,
    runCycle: 0,
    alerted: false,
  };
}

function say(farmer, random, lines, seconds = 1.8) {
  farmer.speech = random.pick(lines);
  farmer.speechTimer = seconds;
}

/**
 * Advance the farmer one step. `run` gives the turkey state and pace; returns events for the run
 * to act on: throw, grab, found, closeAlert.
 */
export function stepFarmer(farmer, run, dt, random) {
  const events = [];
  const { turkey } = run;
  farmer.speechTimer = Math.max(0, farmer.speechTimer - dt);
  if (farmer.speechTimer === 0) farmer.speech = null;
  farmer.lunge = Math.max(0, farmer.lunge - dt);

  if (turkey.hidden && farmer.mode !== 'search') {
    farmer.mode = 'search';
    farmer.searchMeter = 0;
    farmer.warn = 0;
    farmer.lookTimer = 0.6;
    farmer.facing = 1;
    say(farmer, random, SEARCH_LINES, 2.2);
  }

  let farmerSpeed = 0;
  if (farmer.mode === 'chase') {
    farmerSpeed = run.basePace * FARMER.paceEdge * (farmer.lunge > 0 ? 1.5 : 1);
    if (run.time < 1.2) farmerSpeed *= run.time / 1.2;
    runChatter(farmer, random, dt);
    runThrows(farmer, run, dt, random, events);
  } else if (farmer.mode === 'search') {
    stepSearch(farmer, dt, random, events);
  } else if (farmer.mode === 'confused' || farmer.mode === 'trip') {
    farmer.modeTimer -= dt;
    farmerSpeed = farmer.mode === 'trip' ? run.basePace * 0.25 : 0;
    if (farmer.modeTimer <= 0) farmer.mode = 'chase';
  }

  if (farmer.mode !== 'search') {
    farmer.gap += (run.turkeySpeed - farmerSpeed) * dt;
    if (farmer.gap > FARMER.maxGap) farmer.gap = FARMER.maxGap;
  }
  farmer.runCycle += dt * (farmer.mode === 'search' ? 4 : Math.max(2, farmerSpeed * 1.1));

  const close = farmer.mode === 'chase' && farmer.gap < FARMER.closeAlertGap;
  if (close && !farmer.alerted) events.push({ type: 'closeAlert' });
  farmer.alerted = close;

  if (farmer.mode === 'chase' && farmer.gap <= FARMER.grabGap) {
    events.push({ type: 'grab' });
    farmer.gap = FARMER.regrabGap;
    farmer.mode = 'confused';
    farmer.modeTimer = 0.9;
    say(farmer, random, GRAB_LINES, 1.6);
  }
  return events;
}

function runChatter(farmer, random, dt) {
  farmer.chatterTimer -= dt;
  if (farmer.chatterTimer <= 0 && !farmer.speech) {
    say(farmer, random, CHASE_LINES, 1.9);
    farmer.chatterTimer = random.range(5, 9);
  }
}

function runThrows(farmer, run, dt, random, events) {
  if (farmer.warn > 0) {
    farmer.warn -= dt;
    if (farmer.warn <= 0) {
      events.push({ type: 'throw', high: farmer.warnHigh });
      farmer.throwTimer = random.range(...FARMER.throwEvery) * (run.stageIndex === 2 ? 0.8 : 1);
    }
    return;
  }
  if (farmer.gap > FARMER.throwGap) return;
  farmer.throwTimer -= dt;
  if (farmer.throwTimer <= 0) {
    farmer.warn = FARMER.throwWarn;
    farmer.warnHigh = random.chance(0.45);
    say(farmer, random, THROW_LINES, 1.2);
  }
}

/** Walk up to the hiding spot, then look about: the search meter fills while he faces it. */
function stepSearch(farmer, dt, random, events) {
  if (farmer.gap > FARMER.searchStandGap) {
    farmer.gap = Math.max(FARMER.searchStandGap, farmer.gap - FARMER.searchWalk * dt);
    farmer.facing = 1;
    return;
  }
  farmer.lookTimer -= dt;
  if (farmer.lookTimer <= 0) {
    farmer.facing = -farmer.facing;
    farmer.lookTimer = random.range(...FARMER.lookSeconds) * (farmer.facing === 1 ? 1 : 0.85);
  }
  if (farmer.facing === 1) farmer.searchMeter += FARMER.searchRate * dt;
  else farmer.searchMeter = Math.max(0, farmer.searchMeter - FARMER.searchDecay * dt);
  if (farmer.searchMeter >= 1) {
    events.push({ type: 'found' });
    farmer.searchMeter = 0;
  }
}

/**
 * The turkey leaves its hiding spot. Returns 'slip' when it got away unseen (the farmer is left
 * confused and the turkey gains ground), 'spotted' when he was looking, or 'plain' when he was
 * nowhere near.
 */
export function turkeyLeavesHiding(farmer, random) {
  if (farmer.mode !== 'search') return 'plain';
  const near = farmer.gap <= FARMER.searchStandGap + 2.5;
  if (near && farmer.facing === -1) {
    farmer.mode = 'confused';
    farmer.modeTimer = FARMER.confusedSeconds;
    farmer.gap += FARMER.slipBonusGap * 0.25;
    say(farmer, random, CONFUSED_LINES, 2.2);
    return 'slip';
  }
  farmer.mode = 'chase';
  if (near) {
    farmer.lunge = 1.1;
    say(farmer, random, ['THERE you are!', 'Aha!'], 1.4);
    return 'spotted';
  }
  return 'plain';
}

/** The search found the turkey: it bursts out with the farmer right behind. */
export function farmerFoundTurkey(farmer, random) {
  farmer.mode = 'chase';
  farmer.gap = 4;
  farmer.lunge = 0.6;
  say(farmer, random, ['Found ya!', 'Peekaboo, drumstick!'], 1.5);
}

/** The farmer tumbles over something the turkey cleared. */
export function tripFarmer(farmer, random) {
  if (farmer.mode !== 'chase') return false;
  farmer.mode = 'trip';
  farmer.modeTimer = FARMER.tripSeconds;
  farmer.warn = 0;
  say(farmer, random, TRIP_LINES, 1.4);
  return true;
}
