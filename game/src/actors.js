// The two characters, drawn in code: Pip the turkey and Farmer Hollis.
import { GROUND_Y } from './config.js';
import { circle, ellipse, fillRound } from './paint.js';

const TAIL = ['#5b3420', '#7a4a2a', '#5b3420', '#8b5a2f', '#5b3420', '#7a4a2a', '#5b3420'];

/**
 * Draw the turkey with its left edge at x and its feet at feetY. `pose` carries the turkey's
 * state (ducking, onGround, runCycle, vy, hurt, boost, sprinting, squash, blink) and `time`.
 */
export function drawTurkey(ctx, pose, x, feetY, time, scale = 1) {
  const flicker = pose.hurt > 0 && Math.floor(time * 18) % 2 === 0;
  ctx.save();
  if (flicker) ctx.globalAlpha = 0.45;
  const cx = x + 27;
  ctx.translate(cx, feetY);
  const squash = pose.ducking ? 0.62 : 1 + (pose.squash || 0) * -0.3;
  ctx.scale(scale * (pose.ducking ? 1.18 : 1 - (pose.squash || 0) * -0.15), scale * squash);

  if (pose.boost > 0 || pose.sprinting) {
    ctx.strokeStyle = pose.boost > 0 ? 'rgba(255,220,80,0.8)' : 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 4;
    for (let line = 0; line < 3; line += 1) {
      const length = 30 + ((time * 400 + line * 23) % 40);
      ctx.beginPath();
      ctx.moveTo(-50 - length, -30 - line * 14);
      ctx.lineTo(-44, -30 - line * 14);
      ctx.stroke();
    }
  }

  // Legs.
  const stride = pose.onGround ? Math.sin(pose.runCycle) : 0.5;
  ctx.strokeStyle = '#e88a1e';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const swing = pose.onGround ? stride * side * 12 : side * 6 - 4;
    ctx.beginPath();
    ctx.moveTo(-2 + side * 5, -18);
    ctx.lineTo(-2 + side * 5 + swing, -2);
    ctx.lineTo(-2 + side * 5 + swing + 9, 0);
    ctx.stroke();
  }

  // Fan tail.
  const fanSpread = pose.onGround ? 1 : 1.12;
  for (let index = 0; index < TAIL.length; index += 1) {
    const angle = -Math.PI + 0.25 + (index / (TAIL.length - 1)) * 1.6 * fanSpread + Math.sin(time * 6) * 0.03;
    ctx.save();
    ctx.translate(-14, -42);
    ctx.rotate(angle);
    ellipse(ctx, 26, 0, 30, 10, TAIL[index]);
    ellipse(ctx, 40, 0, 12, 8, '#d47a2c');
    ellipse(ctx, 50, 0, 7, 7, '#f6deb0');
    ctx.restore();
  }

  // Body, breast and wing.
  ellipse(ctx, -2, -36, 27, 24, '#6b3f22');
  ellipse(ctx, 8, -32, 17, 18, '#8a5430');
  const wingLift = pose.onGround ? Math.sin(pose.runCycle * 2) * 0.1 : Math.sin(time * 30) * 0.7 - 0.3;
  ctx.save();
  ctx.translate(-6, -40);
  ctx.rotate(wingLift);
  ellipse(ctx, -2, 4, 18, 11, '#4e2c17');
  ellipse(ctx, -10, 8, 8, 6, '#c4742c');
  ctx.restore();

  // Neck and head.
  const headBob = pose.onGround ? Math.sin(pose.runCycle * 2) * 2 : -2;
  const headX = pose.ducking ? 32 : 20;
  const headY = pose.ducking ? -38 : -70 + headBob;
  ctx.strokeStyle = '#c99a8a';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(10, -46);
  ctx.quadraticCurveTo(14, (headY - 46) / 2 - 6, headX, headY);
  ctx.stroke();
  circle(ctx, headX, headY, 12, '#d9b0a3');
  // Snood over the beak and the wattle under it.
  ellipse(ctx, headX + 9, headY + 2, 3.5, 9, '#d6283b', -0.3);
  ellipse(ctx, headX + 5, headY + 13, 5, 8, '#c51f33');
  ctx.beginPath();
  ctx.moveTo(headX + 9, headY - 3);
  ctx.lineTo(headX + 22, headY + 1);
  ctx.lineTo(headX + 9, headY + 4);
  ctx.fillStyle = '#f2b233';
  ctx.fill();
  const blink = (pose.blink || 0) > 3.25;
  if (blink) {
    ctx.strokeStyle = '#2a140c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(headX - 1, headY - 3);
    ctx.lineTo(headX + 7, headY - 3);
    ctx.stroke();
  } else {
    circle(ctx, headX + 3, headY - 3, 5, '#ffffff');
    circle(ctx, headX + 4.5, headY - 3, 2.6, '#1b0e08');
  }
  if (pose.hurt > 0) {
    // A worried brow after a hit.
    ctx.strokeStyle = '#2a140c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(headX - 3, headY - 11);
    ctx.lineTo(headX + 7, headY - 8);
    ctx.stroke();
  }
  ctx.restore();
}

/** Two eyes peeking out of a hiding spot, glancing towards the farmer. */
export function drawPeekingEyes(ctx, x, y, time, worried) {
  const glance = Math.sin(time * 2.2) > 0 ? -2 : 1;
  for (const offset of [0, 16]) {
    circle(ctx, x + offset, y, 7, '#ffffff');
    circle(ctx, x + offset + glance, y + 1, 3.4, '#1b0e08');
  }
  if (worried) {
    ctx.strokeStyle = '#2a140c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 12);
    ctx.lineTo(x + 4, y - 9);
    ctx.moveTo(x + 22, y - 9);
    ctx.lineTo(x + 32, y - 12);
    ctx.stroke();
  }
}

/**
 * Draw Farmer Hollis standing at x (the middle of his feet) facing `facing` (1 right, -1 left).
 * `pose` carries mode, runCycle and warn (arm raised to throw); `holding` draws a caught turkey.
 */
export function drawFarmer(ctx, pose, x, time, options = {}) {
  ctx.save();
  ctx.translate(x, GROUND_Y);
  if (pose.mode === 'trip') {
    ctx.translate(30, -10);
    ctx.rotate(1.25);
  }
  ctx.scale(pose.facing ?? 1, 1);
  const running = pose.mode === 'chase' || pose.mode === 'search' || pose.mode === 'trip';
  const cycle = running ? Math.sin(pose.runCycle) : 0;

  // Legs in overalls, with boots.
  for (const side of [-1, 1]) {
    const swing = cycle * side * 22;
    ctx.save();
    ctx.translate(side * 8, -82);
    ctx.rotate(swing * 0.02);
    fillRound(ctx, -11, 0, 22, 74, 8, '#3d5a8a');
    fillRound(ctx, -12, 66, 30, 16, 6, '#3a2416');
    ctx.restore();
  }
  // Shirt, overall bib and straps.
  fillRound(ctx, -32, -170, 64, 96, 22, '#c23b2a');
  ctx.strokeStyle = 'rgba(90,20,14,0.55)';
  ctx.lineWidth = 4;
  for (let line = -24; line <= 24; line += 16) {
    ctx.beginPath();
    ctx.moveTo(line, -166);
    ctx.lineTo(line, -80);
    ctx.stroke();
  }
  for (let line = -150; line <= -90; line += 18) {
    ctx.beginPath();
    ctx.moveTo(-30, line);
    ctx.lineTo(30, line);
    ctx.stroke();
  }
  fillRound(ctx, -26, -132, 52, 58, 8, '#4a6aa0');
  ctx.fillStyle = '#4a6aa0';
  ctx.fillRect(-24, -168, 9, 40);
  ctx.fillRect(15, -168, 9, 40);
  circle(ctx, -19, -132, 4, '#f2c94c');
  circle(ctx, 19, -132, 4, '#f2c94c');
  fillRound(ctx, -10, -118, 20, 16, 4, '#3d5a8a');

  // Back arm with the carving fork, front arm with the knife (raised to throw on a warning).
  const backSwing = running ? -cycle * 0.5 : 0.2;
  drawArm(ctx, -26, -160, backSwing + 0.3, () => drawFork(ctx));
  const throwing = (pose.warn ?? 0) > 0;
  const searching = pose.mode === 'search';
  const frontAngle = throwing ? -2.4 : searching ? -1.6 : running ? cycle * 0.6 - 0.4 : 0.5;
  drawArm(ctx, 26, -160, frontAngle, () => (searching ? drawLantern(ctx, time) : drawCarvingKnife(ctx)));

  // Head: face, beard, nose, brows and a straw hat.
  circle(ctx, 4, -194, 26, '#f2c29b');
  ellipse(ctx, 8, -176, 24, 16, '#c8692a');
  ellipse(ctx, 22, -192, 8, 7, '#e0786a');
  circle(ctx, 12, -202, 3.6, '#1b0e08');
  ctx.strokeStyle = '#7a3b1a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (pose.mode === 'confused') {
    ctx.moveTo(4, -214);
    ctx.quadraticCurveTo(12, -220, 20, -212);
  } else {
    ctx.moveTo(4, -214);
    ctx.lineTo(20, -206);
  }
  ctx.stroke();
  ellipse(ctx, 2, -216, 44, 9, '#e8c55a');
  fillRound(ctx, -22, -246, 46, 32, 12, '#e8c55a');
  ctx.fillStyle = '#b8402e';
  ctx.fillRect(-22, -224, 46, 7);
  if (options.holding) {
    ctx.save();
    ctx.translate(40, -150);
    ctx.rotate(0.4);
    options.holding();
    ctx.restore();
  }
  ctx.restore();
}

function drawArm(ctx, x, y, angle, drawTool) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  fillRound(ctx, -8, -4, 16, 58, 8, '#a8301f');
  circle(ctx, 0, 58, 9, '#f2c29b');
  ctx.translate(0, 60);
  drawTool();
  ctx.restore();
}

function drawCarvingKnife(ctx) {
  fillRound(ctx, -4, -4, 8, 22, 3, '#4a2a18');
  ctx.beginPath();
  ctx.moveTo(-5, 16);
  ctx.lineTo(5, 16);
  ctx.lineTo(2, 64);
  ctx.lineTo(-5, 52);
  ctx.closePath();
  ctx.fillStyle = '#dfe7ee';
  ctx.fill();
  ctx.strokeStyle = '#6d7880';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawFork(ctx) {
  fillRound(ctx, -3, -4, 6, 30, 3, '#4a2a18');
  ctx.strokeStyle = '#c6d0d8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 24);
  ctx.lineTo(0, 40);
  ctx.moveTo(-6, 40);
  ctx.lineTo(-6, 58);
  ctx.moveTo(6, 40);
  ctx.lineTo(6, 58);
  ctx.moveTo(-6, 40);
  ctx.lineTo(6, 40);
  ctx.stroke();
}

function drawLantern(ctx, time) {
  circle(ctx, 0, 30, 40 + Math.sin(time * 8) * 3, 'rgba(255,214,110,0.25)');
  fillRound(ctx, -10, 14, 20, 30, 6, '#ffd25c', '#3a1d10', 3);
}

/** A thrown or falling carving knife, its point to the right, centred on (x, y). */
export function drawKnife(ctx, x, y, angle, length = 64) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  fillRound(ctx, -length / 2, -5, length * 0.3, 10, 4, '#4a2a18');
  ctx.beginPath();
  ctx.moveTo(-length / 2 + length * 0.3, -6);
  ctx.lineTo(length / 2, 0);
  ctx.lineTo(-length / 2 + length * 0.3, 7);
  ctx.closePath();
  ctx.fillStyle = '#e8eef3';
  ctx.fill();
  ctx.strokeStyle = '#6d7880';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}
