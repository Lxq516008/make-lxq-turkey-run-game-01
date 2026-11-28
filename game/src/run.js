// One run of the escape: the rules that tie the turkey, the farmer and the course together.
import { ESCAPE_M, FARMER, FARMER_SCREEN, GROUND_Y, KNIFE, PX_PER_M, SCORE, STAGES, TURKEY, TURKEY_SCREEN_X } from './config.js';
import { EFFECT_HIT, EFFECT_SLOW, KINDS, hazardBox, makeEntity, overlaps, updateEntity } from './hazards.js';
import { buildCourse, stageIndexAt } from './level.js';
import { makeRandom } from './random.js';
import { createTurkey, hurtTurkey, stepTurkey, turkeyBox, turkeySpeed } from './turkey.js';
import { createFarmer, farmerFoundTurkey, stepFarmer, tripFarmer, turkeyLeavesHiding } from './farmer.js';
import { createEffects, dustPuff, emberPuff, featherBurst, flash, popup, shake, showBanner, sparkle, stepEffects } from './effects.js';

/** Kinds the farmer can trip over as he runs through them. */
const TRIPPABLE = new Set(['fence', 'pitchfork', 'pot', 'barrel', 'rollingPin', 'mud']);

export function createRun(seed, startStage = 0) {
  const random = makeRandom(seed);
  const start = STAGES[startStage];
  const run = {
    seed,
    random,
    startStage,
    entities: buildCourse(random).filter((entity) => entity.x > start.from + 12),
    turkey: createTurkey(),
    farmer: null,
    fx: createEffects(),
    distance: start.from,
    time: 0,
    bonus: 0,
    corn: 0,
    closeCalls: 0,
    slips: 0,
    hits: 0,
    stageIndex: startStage,
    basePace: start.speed,
    turkeySpeed: 0,
    events: [],
    sounds: [],
    outcome: null,
    endTimer: 0,
    canHide: false,
    hideKind: null,
  };
  run.farmer = createFarmer(random);
  const subtitles = ['Stage 1 of 3 — run for the barn!', 'Stage 2 of 3 — mind the beams!', 'Stage 3 of 3 — the back door is close!'];
  showBanner(run.fx, start.name, subtitles[startStage]);
  return run;
}

/** The run's score so far: a point a metre plus every bonus earned. */
export function runScore(run) {
  return Math.floor(run.distance * SCORE.perMetre) + run.bonus;
}

/** Screen x of the farmer's feet: the gap is shown compressed so he stays in view. */
export function farmerScreenX(run) {
  return TURKEY_SCREEN_X - FARMER_SCREEN.base - run.farmer.gap * FARMER_SCREEN.perMetre;
}

/** The farmer's course position in metres, matching where he is drawn. */
export function farmerCourseX(run) {
  return run.distance + (farmerScreenX(run) - TURKEY_SCREEN_X) / PX_PER_M;
}

/** Screen x of a course position in metres. */
export function screenX(run, metres) {
  return TURKEY_SCREEN_X + (metres - run.distance) * PX_PER_M;
}

/** Advance the run by one fixed step. `controls` holds this step's held and pressed actions. */
export function stepRun(run, controls, dt) {
  const { turkey, farmer, fx, random } = run;
  run.events.length = 0;
  stepEffects(fx, dt);
  if (run.outcome) {
    run.endTimer += dt;
    if (run.outcome === 'escaped') run.distance += STAGES[2].speed * dt;
    stepTurkey(turkey, {}, dt);
    turkey.runCycle += dt * 12;
    return;
  }
  run.time += dt;

  const stageIndex = stageIndexAt(run.distance);
  if (stageIndex !== run.stageIndex) enterStage(run, stageIndex);
  const stage = STAGES[stageIndex];
  const stageProgress = (run.distance - stage.from) / (stage.to - stage.from);
  run.basePace = stage.speed + Math.max(0, stageProgress) * 0.9;

  handleHiding(run, controls);
  for (const happening of stepTurkey(turkey, controls, dt)) {
    run.sounds.push(happening);
    if (happening === 'land') dustPuff(fx, TURKEY_SCREEN_X + 27, GROUND_Y, 5, random);
  }
  run.turkeySpeed = turkeySpeed(turkey, run.basePace);
  run.distance += run.turkeySpeed * dt;
  turkey.runCycle += dt * run.turkeySpeed * 1.25;
  if (turkey.onGround && run.turkeySpeed > 0 && random.chance(dt * 9)) dustPuff(fx, TURKEY_SCREEN_X + 8, GROUND_Y - 2, 1, random);

  updateCourse(run, dt);
  collide(run);
  farmerTrips(run);

  for (const event of stepFarmer(farmer, run, dt, random)) handleFarmerEvent(run, event);
  for (const event of run.events) {
    if (event.type === 'knifeDrop') run.sounds.push('knifeDrop');
    if (event.type === 'knifeStick') { run.sounds.push('knifeStick'); shake(fx, 0.25); }
  }

  if (run.distance >= ESCAPE_M) finish(run, 'escaped');
}

function enterStage(run, stageIndex) {
  run.stageIndex = stageIndex;
  const stage = STAGES[stageIndex];
  const subtitles = ['Stage 1 of 3 — run for the barn!', 'Stage 2 of 3 — mind the beams!', 'Stage 3 of 3 — the back door is close!'];
  showBanner(run.fx, stage.name, subtitles[stageIndex]);
  run.sounds.push('stage');
  run.events.push({ type: 'stage', stageIndex });
}

function handleHiding(run, controls) {
  const { turkey, farmer, fx, random } = run;
  const box = turkeyBox(turkey, run.distance);
  const spot = run.entities.find((entity) => KINDS[entity.kind].hide && entity.active
    && box.right > entity.x * PX_PER_M + 14 && box.left < entity.x * PX_PER_M + entity.w - 14);
  run.canHide = Boolean(spot) && turkey.onGround && !turkey.hidden;
  run.hideKind = spot ? spot.kind : null;
  if (!controls.hidePressed) return;
  if (turkey.hidden) {
    turkey.hidden = false;
    turkey.hideSpot = null;
    const outcome = turkeyLeavesHiding(farmer, random);
    if (outcome === 'slip') {
      run.slips += 1;
      run.bonus += SCORE.slipAway;
      popup(fx, TURKEY_SCREEN_X + 20, GROUND_Y - 120, `Slipped away! +${SCORE.slipAway}`, '#9cff8a', 30);
      run.sounds.push('slip');
    } else if (outcome === 'spotted') {
      popup(fx, TURKEY_SCREEN_X + 20, GROUND_Y - 120, 'SPOTTED!', '#ff5a3c', 34);
      flash(fx, '#ff3b1f', 0.35);
      run.sounds.push('spotted');
    }
    return;
  }
  if (run.canHide) {
    turkey.hidden = true;
    turkey.hideSpot = spot;
    turkey.ducking = false;
    run.sounds.push('hide');
    popup(fx, TURKEY_SCREEN_X + 20, GROUND_Y - 150, 'Hiding... wait till he turns!', '#fff1b8', 24);
  }
}

function updateCourse(run, dt) {
  for (const entity of run.entities) {
    if (!entity.active) continue;
    const ahead = entity.x - run.distance;
    if (ahead > 60 || ahead < -45) continue;
    updateEntity(entity, dt, run);
    if (entity.kind === 'oven' && entity.state === 'blast' && ahead < 30 && ahead > -12) {
      if (run.random.chance(dt * 30)) emberPuff(run.fx, screenX(run, entity.x), GROUND_Y - 30, run.random);
      if (!entity.roared) { entity.roared = true; if (ahead < 25) run.sounds.push('oven'); }
    }
    if (entity.kind === 'oven' && entity.state !== 'blast') entity.roared = false;
  }
  // Drop what is far behind, so the list stays short.
  if (run.random.chance(dt * 2)) run.entities = run.entities.filter((entity) => entity.x > run.distance - 50);
}

function collide(run) {
  const { turkey, fx, random } = run;
  if (turkey.hidden) return;
  const box = turkeyBox(turkey, run.distance);
  turkey.inMud = false;
  for (const entity of run.entities) {
    if (!entity.active) continue;
    const ahead = entity.x - run.distance;
    if (ahead > 8 || ahead < -8) continue;
    const spec = KINDS[entity.kind];
    if (spec.pickup) {
      const pickBox = { left: entity.x * PX_PER_M, right: entity.x * PX_PER_M + entity.w, top: entity.y, bottom: entity.y + entity.h };
      if (overlaps(box, pickBox)) collect(run, entity);
      continue;
    }
    if (entity.effect === EFFECT_SLOW) {
      const mudBox = { left: entity.x * PX_PER_M + 10, right: entity.x * PX_PER_M + entity.w - 10, top: GROUND_Y - 10, bottom: GROUND_Y + 4 };
      if (overlaps(box, mudBox)) {
        turkey.inMud = true;
        if (turkey.onGround && random.chance(0.2)) dustPuff(fx, TURKEY_SCREEN_X + 20, GROUND_Y, 1, random, 'rgba(92,60,34,0.9)');
      }
      continue;
    }
    if (entity.effect !== EFFECT_HIT) continue;
    const hurtBox = hazardBox(entity);
    if (!hurtBox) continue;
    if (overlaps(box, hurtBox)) {
      if (turkey.hurt <= 0 && !entity.touched) hitTurkey(run, entity);
      entity.touched = true;
      continue;
    }
    trackCloseCall(run, entity, box, hurtBox);
  }
}

/** A clean pass with only a sliver of room earns a close-call bonus. */
function trackCloseCall(run, entity, box, hurtBox) {
  const xOverlap = box.left < hurtBox.right && box.right > hurtBox.left;
  if (xOverlap) {
    const clearance = Math.max(hurtBox.top - box.bottom, box.top - hurtBox.bottom);
    entity.clearance = Math.min(entity.clearance ?? Infinity, clearance);
  } else if (!entity.passed && box.left >= hurtBox.right) {
    entity.passed = true;
    if (!entity.touched && entity.clearance !== undefined && entity.clearance < 26 && run.turkey.hurt <= 0) {
      run.closeCalls += 1;
      run.bonus += SCORE.closeCall;
      popup(run.fx, TURKEY_SCREEN_X + 10, run.turkey.feetY - 100, `Close one! +${SCORE.closeCall}`, '#ffe36a', 22);
    }
  }
}

function collect(run, entity) {
  const { fx, turkey, random } = run;
  entity.active = false;
  const x = screenX(run, entity.x) + entity.w / 2;
  if (entity.kind === 'corn') {
    run.corn += 1;
    run.bonus += SCORE.corn;
    sparkle(fx, x, entity.y + 10, random);
    run.sounds.push('corn');
  } else if (entity.kind === 'golden') {
    run.corn += 1;
    run.bonus += SCORE.golden;
    turkey.boost = TURKEY.boostSeconds;
    turkey.stamina = 1;
    sparkle(fx, x, entity.y + 10, random, '#fff27a');
    popup(fx, x, entity.y - 10, 'GOLDEN CORN! Zoom!', '#ffe14a', 28);
    run.sounds.push('golden');
  } else if (entity.kind === 'pie') {
    run.bonus += SCORE.pie;
    if (turkey.lives < TURKEY.maxLives) {
      turkey.lives += 1;
      popup(fx, x, entity.y - 10, 'Pumpkin pie! +1 feather', '#ffb35c', 26);
    } else popup(fx, x, entity.y - 10, `Pie! +${SCORE.pie}`, '#ffb35c', 24);
    sparkle(fx, x, entity.y + 10, random, '#ff9c3a');
    run.sounds.push('pie');
  }
}

function hitTurkey(run, entity) {
  const { turkey, fx, random } = run;
  hurtTurkey(turkey);
  run.hits += 1;
  featherBurst(fx, TURKEY_SCREEN_X + 27, turkey.feetY - 40, 14, random);
  shake(fx, 0.6);
  flash(fx, '#ff4a2a', 0.45);
  const words = { oven: 'Singed!', thrownKnife: 'Nicked!', dropKnife: 'Yikes!', mud: 'Splat!' };
  popup(fx, TURKEY_SCREEN_X + 20, turkey.feetY - 120, words[entity.kind] ?? 'Ouch!', '#ff8a6a', 30);
  run.sounds.push('hit');
  if (entity.kind === 'thrownKnife') entity.active = false;
  if (turkey.lives <= 0) finish(run, 'caught');
}

/** The farmer has to run through whatever the turkey cleared, and sometimes he goes over. */
function farmerTrips(run) {
  const farmerAt = farmerCourseX(run);
  for (const entity of run.entities) {
    if (entity.farmerPassed || !TRIPPABLE.has(entity.kind)) continue;
    if (entity.x > farmerAt) break;
    entity.farmerPassed = true;
    if (entity.x < farmerAt - 3) continue;
    if (run.random.chance(entity.kind === 'mud' ? 0.45 : 0.25) && tripFarmer(run.farmer, run.random)) {
      run.sounds.push('trip');
      const x = screenX(run, farmerAt);
      if (x > -40) dustPuff(run.fx, x, GROUND_Y, 10, run.random);
      if (x > 0) popup(run.fx, Math.max(80, x), GROUND_Y - 170, 'He tripped!', '#c8f7ff', 24);
    }
  }
}

function handleFarmerEvent(run, event) {
  const { turkey, farmer, fx, random } = run;
  if (event.type === 'throw') {
    const knife = makeEntity('thrownKnife', farmerCourseX(run) + 1, { y: event.high ? KNIFE.highY : KNIFE.lowY });
    knife.speed = run.basePace + KNIFE.speed / PX_PER_M;
    knife.high = event.high;
    run.entities.push(knife);
    run.sounds.push('throw');
  } else if (event.type === 'closeAlert') {
    run.sounds.push('close');
    popup(fx, TURKEY_SCREEN_X - 60, GROUND_Y - 170, 'He is right behind you!', '#ff7a5c', 24);
  } else if (event.type === 'grab') {
    if (turkey.hurt > 0) return;
    hurtTurkey(turkey);
    run.hits += 1;
    featherBurst(fx, TURKEY_SCREEN_X + 10, turkey.feetY - 40, 22, random);
    shake(fx, 0.8);
    flash(fx, '#ff2a14', 0.55);
    popup(fx, TURKEY_SCREEN_X, turkey.feetY - 130, 'GRABBED! Wriggle free!', '#ff6a4a', 30);
    run.sounds.push('grab');
    if (turkey.lives <= 0) finish(run, 'caught');
  } else if (event.type === 'found') {
    turkey.hidden = false;
    turkey.hideSpot = null;
    farmerFoundTurkey(farmer, random);
    hurtTurkey(turkey);
    run.hits += 1;
    featherBurst(fx, TURKEY_SCREEN_X + 27, turkey.feetY - 40, 18, random);
    flash(fx, '#ff2a14', 0.5);
    popup(fx, TURKEY_SCREEN_X, turkey.feetY - 130, 'FOUND YOU!', '#ff5a3c', 34);
    run.sounds.push('spotted');
    if (turkey.lives <= 0) finish(run, 'caught');
  }
}

function finish(run, outcome) {
  if (run.outcome) return;
  run.outcome = outcome;
  run.endTimer = 0;
  if (outcome === 'escaped') {
    run.bonus += SCORE.escape + run.turkey.lives * SCORE.perLife;
    run.turkey.hidden = false;
    run.sounds.push('escape');
  } else {
    run.farmer.gap = 0.4;
    run.farmer.speech = 'Dinner is served!';
    run.farmer.speechTimer = 99;
    run.sounds.push('caught');
  }
}

/** Stars for an escape: one for getting out, one more each for passing the two score marks. */
export function runStars(run) {
  if (run.outcome !== 'escaped') return 0;
  const score = runScore(run);
  return 1 + (score >= SCORE.stars[0] ? 1 : 0) + (score >= SCORE.stars[1] ? 1 : 0);
}

export const RUN_LIMITS = { gapMax: FARMER.maxGap };
