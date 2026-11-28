// A simple autopilot that plays the real rules: it reads the course just ahead and jumps, flaps,
// ducks, sprints and hides as a player would. The screenshot scenes use it to play a run forward.
import { PX_PER_M, TURKEY } from './config.js';
import { KINDS, hazardBox } from './hazards.js';

const HANGING = new Set(['laundry', 'beam', 'shelf']);
const TALL = new Set(['wagon', 'oven']);

/**
 * Controls for this step. `memory` keeps the pilot's own state between steps; `plan` may set
 * hide: true (hide at the next spot) and sneak: true (leave once the farmer turns away).
 */
export function autopilot(run, memory, plan = {}) {
  const { turkey, farmer } = run;
  const controls = { jumpPressed: false, jumpHeld: false, duckHeld: false, sprintHeld: false, hidePressed: false };
  const left = run.distance * PX_PER_M + 8;
  const right = left + TURKEY.width - 16;
  const speedPx = Math.max(1, run.turkeySpeed * PX_PER_M);

  if (turkey.hidden) {
    const searching = farmer.mode === 'search' && farmer.gap < 3;
    memory.hiddenFor = (memory.hiddenFor ?? 0) + 1 / 60;
    if (plan.sneak && searching && farmer.facing === -1 && memory.hiddenFor > (plan.minHide ?? 2)) controls.hidePressed = true;
    return controls;
  }
  if (plan.hide && run.canHide && !memory.usedHide) {
    memory.usedHide = true;
    controls.hidePressed = true;
    return controls;
  }

  for (const entity of run.entities) {
    if (!entity.active || KINDS[entity.kind].pickup || KINDS[entity.kind].hide) continue;
    const box = hazardBox(entity) ?? (entity.kind === 'oven' || entity.kind === 'dropKnife' ? fallbackBox(entity) : null);
    if (!box || entity.kind === 'mud') continue;
    if (entity.kind === 'thrownKnife') {
      const behind = left - box.right;
      if (box.left > right + 4 || behind > 400) continue;
      const closing = Math.max(1, (entity.speed - run.turkeySpeed) * PX_PER_M);
      const reach = behind / closing;
      if (entity.high) { if (reach < 0.45) controls.duckHeld = true; }
      else if (reach < 0.2 && turkey.onGround) controls.jumpPressed = true;
      else if (!turkey.onGround && reach < 0.3) controls.jumpHeld = true;
      continue;
    }
    const ahead = box.left - right;
    if (ahead > 260 || box.right < left - 4) continue;
    const drift = (KINDS[entity.kind].drift ?? 0) * PX_PER_M;
    const time = ahead / (speedPx + drift);
    if (HANGING.has(entity.kind)) {
      if (time < 0.22) controls.duckHeld = true;
    } else if (TALL.has(entity.kind)) {
      if (turkey.onGround && time < 0.2) controls.jumpPressed = true;
      if (!turkey.onGround && box.right > left) {
        controls.jumpHeld = true;
        if (turkey.flaps > 0 && turkey.vy > 60 && turkey.feetY > box.top - 50) controls.jumpPressed = true;
      }
    } else if (turkey.onGround && time < 0.16) {
      controls.jumpPressed = true;
    }
  }
  // Never jump into something hanging overhead: duck under it first.
  const overhead = run.entities.some((entity) => entity.active && HANGING.has(entity.kind)
    && entity.x * PX_PER_M + entity.w > left && entity.x * PX_PER_M - right < speedPx * 0.55);
  if (overhead && turkey.onGround) controls.jumpPressed = false;
  if (!turkey.onGround) controls.duckHeld = false;
  if (controls.duckHeld && controls.jumpPressed && turkey.onGround) controls.duckHeld = false;
  controls.sprintHeld = farmer.gap < (plan.sprintGap ?? 9) && turkey.stamina > 0.25;
  return controls;
}

/** An oven or a hanging knife that cannot hurt yet still has a place on the floor. */
function fallbackBox(entity) {
  const leftEdge = entity.x * PX_PER_M;
  return { left: leftEdge, right: leftEdge + entity.w, top: 520, bottom: 600 };
}
