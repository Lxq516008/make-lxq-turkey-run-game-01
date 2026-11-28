// Every kind of thing on the course: its size, how it moves, and what touching it does to the turkey.
import { GROUND_Y, KNIFE, OVEN, PX_PER_M } from './config.js';

/** What a hazard does on contact. */
export const EFFECT_HIT = 'hit';
export const EFFECT_SLOW = 'slow';
export const EFFECT_NONE = 'none';

/**
 * Kind table. w and h are in pixels; y is the top edge (pixels from the canvas top) when the
 * kind always sits in one place; `drift` is extra leftward speed in m/s for things that roll.
 */
export const KINDS = {
  fence: { w: 30, h: 66, effect: EFFECT_HIT, label: 'fence' },
  wagon: { w: 86, h: 86, effect: EFFECT_HIT, label: 'hay wagon' },
  mud: { w: 170, h: 14, effect: EFFECT_SLOW, label: 'mud' },
  laundry: { w: 120, h: 110, y: GROUND_Y - 158, effect: EFFECT_HIT, label: 'laundry line' },
  pitchfork: { w: 30, h: 84, effect: EFFECT_HIT, label: 'pitchfork' },
  barrel: { w: 58, h: 58, effect: EFFECT_HIT, drift: 2.2, spins: true, label: 'rolling barrel' },
  beam: { w: 150, h: 120, y: GROUND_Y - 168, effect: EFFECT_HIT, label: 'low beam' },
  pot: { w: 74, h: 52, effect: EFFECT_HIT, label: 'stock pot' },
  rollingPin: { w: 86, h: 26, effect: EFFECT_HIT, drift: 5.5, spins: true, label: 'rolling pin' },
  shelf: { w: 160, h: 112, y: GROUND_Y - 160, effect: EFFECT_HIT, label: 'pot shelf' },
  oven: { w: OVEN.width, h: OVEN.flameHeight, effect: EFFECT_HIT, cycles: true, label: 'oven' },
  dropKnife: { w: 22, h: 62, effect: EFFECT_HIT, falls: true, label: 'carving knife' },
  thrownKnife: { w: KNIFE.width, h: KNIFE.height, effect: EFFECT_HIT, label: 'carving knife' },
  haystack: { w: 120, h: 96, hide: true, effect: EFFECT_NONE, label: 'haystack' },
  hayloft: { w: 120, h: 104, hide: true, effect: EFFECT_NONE, label: 'hay pile' },
  pantry: { w: 116, h: 150, hide: true, effect: EFFECT_NONE, label: 'pantry cupboard' },
  corn: { w: 26, h: 34, pickup: 'corn', effect: EFFECT_NONE },
  golden: { w: 30, h: 38, pickup: 'golden', effect: EFFECT_NONE },
  pie: { w: 40, h: 30, pickup: 'pie', effect: EFFECT_NONE },
};

/** Make one course entity of `kind` at world position `x` (metres, its left edge). */
export function makeEntity(kind, x, options = {}) {
  const spec = KINDS[kind];
  const entity = {
    kind,
    x,
    w: spec.w,
    h: spec.h,
    y: options.y ?? spec.y ?? GROUND_Y - spec.h,
    effect: spec.effect,
    active: true,
    touched: false,
    passed: false,
    spin: 0,
    phase: options.phase ?? 0,
    state: 'idle',
    fallY: 0,
    fallSpeed: 0,
  };
  if (spec.falls) {
    entity.state = 'armed';
    entity.fallY = 40;
  }
  return entity;
}

/** The oven's door cycle at time `t`: 'closed', 'warn' (glowing, about to blast) or 'blast'. */
export function ovenStateAt(t) {
  const period = OVEN.closed + OVEN.warn + OVEN.blast;
  const local = ((t % period) + period) % period;
  if (local < OVEN.closed) return 'closed';
  if (local < OVEN.closed + OVEN.warn) return 'warn';
  return 'blast';
}

/** Advance one entity by `dt` seconds; `run` carries the turkey's distance and the clock. */
export function updateEntity(entity, dt, run) {
  const spec = KINDS[entity.kind];
  if (spec.drift && run.distance > entity.x - 34) entity.x -= spec.drift * dt;
  if (spec.spins) entity.spin += dt * (spec.drift * PX_PER_M) / (entity.h / 2);
  if (spec.cycles) entity.state = ovenStateAt(run.time + entity.phase);
  if (spec.falls) updateDropKnife(entity, dt, run);
  if (entity.kind === 'thrownKnife') {
    entity.x += entity.speed * dt;
    entity.spin += dt * 14;
    if (entity.x > run.distance + 40) entity.active = false;
  }
}

/** A knife hanging over the kitchen floor drops when the turkey comes near, then sticks upright. */
function updateDropKnife(entity, dt, run) {
  if (entity.state === 'armed' && entity.x - run.distance < 8.5) {
    entity.state = 'falling';
    run.events.push({ type: 'knifeDrop', entity });
  }
  if (entity.state === 'falling') {
    entity.fallSpeed += 2600 * dt;
    entity.fallY += entity.fallSpeed * dt;
    const floorTop = GROUND_Y - entity.h + 18;
    if (entity.fallY >= floorTop) {
      entity.fallY = floorTop;
      entity.state = 'stuck';
      run.events.push({ type: 'knifeStick', entity });
    }
  }
  entity.y = entity.fallY;
}

/**
 * The box that hurts, in world pixels relative to the course (x in metres times PX_PER_M), or
 * null when the entity cannot hurt right now (a closed oven, a knife still hanging).
 */
export function hazardBox(entity) {
  const left = entity.x * PX_PER_M;
  if (entity.kind === 'oven') {
    if (entity.state !== 'blast') return null;
    return { left: left + 8, right: left + entity.w - 8, top: GROUND_Y - entity.h, bottom: GROUND_Y };
  }
  if (entity.kind === 'dropKnife') {
    if (entity.state === 'armed') return null;
    return { left: left + 4, right: left + entity.w - 4, top: entity.y + 6, bottom: entity.y + entity.h };
  }
  if (entity.kind === 'laundry' || entity.kind === 'beam' || entity.kind === 'shelf') {
    // Only the hanging part hurts; the posts at either end are scenery.
    return { left: left + 6, right: left + entity.w - 6, top: entity.y, bottom: entity.y + entity.h };
  }
  const inset = entity.kind === 'thrownKnife' ? 4 : 6;
  return { left: left + inset, right: left + entity.w - inset, top: entity.y + inset, bottom: entity.y + entity.h };
}

/** True when two boxes overlap. */
export function overlaps(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}
