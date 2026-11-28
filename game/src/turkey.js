// The turkey: running, jumping, flapping, gliding, ducking, sprinting and hiding.
import { GROUND_Y, PX_PER_M, TURKEY } from './config.js';

export function createTurkey() {
  return {
    feetY: GROUND_Y,
    vy: 0,
    onGround: true,
    flaps: 1,
    ducking: false,
    gliding: false,
    sprinting: false,
    hidden: false,
    hideSpot: null,
    lives: TURKEY.lives,
    hurt: 0,
    stumble: 0,
    boost: 0,
    inMud: false,
    stamina: 1,
    runCycle: 0,
    squash: 0,
    blink: 0,
  };
}

/**
 * Apply one step of controls and physics. `controls` holds held/pressed booleans; returns a list
 * of sound-worthy happenings ('jump', 'flap', 'land').
 */
export function stepTurkey(turkey, controls, dt) {
  const happenings = [];
  if (turkey.hidden) {
    turkey.vy = 0;
    turkey.feetY = GROUND_Y;
    return happenings;
  }

  if (controls.jumpPressed) {
    if (turkey.onGround) {
      turkey.vy = -TURKEY.jumpSpeed;
      turkey.onGround = false;
      turkey.squash = -0.25;
      happenings.push('jump');
    } else if (turkey.flaps > 0) {
      turkey.vy = -TURKEY.flapSpeed;
      turkey.flaps -= 1;
      happenings.push('flap');
    }
  }

  turkey.ducking = controls.duckHeld && turkey.onGround;
  turkey.gliding = !turkey.onGround && controls.jumpHeld && turkey.vy > 0 && !controls.duckHeld;

  if (!turkey.onGround) {
    if (controls.duckHeld) turkey.vy += TURKEY.fastFall * dt;
    turkey.vy += TURKEY.gravity * dt;
    if (turkey.gliding) turkey.vy = Math.min(turkey.vy, TURKEY.glideFall);
    turkey.feetY += turkey.vy * dt;
    if (turkey.feetY >= GROUND_Y) {
      turkey.feetY = GROUND_Y;
      turkey.vy = 0;
      turkey.onGround = true;
      turkey.flaps = 1;
      turkey.squash = 0.3;
      happenings.push('land');
    }
  }

  turkey.sprinting = controls.sprintHeld && turkey.stamina > 0.02 && turkey.stumble <= 0;
  if (turkey.sprinting) turkey.stamina = Math.max(0, turkey.stamina - TURKEY.sprintDrain * dt);
  else turkey.stamina = Math.min(1, turkey.stamina + TURKEY.sprintRegen * dt);

  turkey.hurt = Math.max(0, turkey.hurt - dt);
  turkey.stumble = Math.max(0, turkey.stumble - dt);
  turkey.boost = Math.max(0, turkey.boost - dt);
  turkey.squash *= Math.pow(0.0001, dt);
  turkey.blink = (turkey.blink + dt) % 3.4;
  return happenings;
}

/** How fast the turkey runs this step, in metres a second, from the stage pace and its state. */
export function turkeySpeed(turkey, basePace) {
  if (turkey.hidden) return 0;
  let speed = basePace;
  if (turkey.sprinting) speed *= TURKEY.sprintBoost;
  if (turkey.boost > 0) speed *= TURKEY.boostSpeed;
  if (turkey.stumble > 0) speed *= TURKEY.stumbleSpeed;
  if (turkey.inMud && turkey.onGround) speed *= TURKEY.mudSpeed;
  return speed;
}

/** The turkey's body box in course pixels, shrunk a little so near misses stay near misses. */
export function turkeyBox(turkey, distance) {
  const height = turkey.ducking ? TURKEY.duckHeight : TURKEY.height;
  const left = distance * PX_PER_M + 8;
  return { left, right: left + TURKEY.width - 16, top: turkey.feetY - height + 6, bottom: turkey.feetY };
}

/** Knock the turkey about after a hit: a life lost, a stumble and a moment of safety. */
export function hurtTurkey(turkey) {
  turkey.lives -= 1;
  turkey.hurt = TURKEY.hurtSeconds;
  turkey.stumble = TURKEY.stumbleSeconds;
  turkey.boost = 0;
  if (!turkey.onGround) turkey.vy = Math.max(turkey.vy, 0);
}
