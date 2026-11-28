// Draws the course: every obstacle, hiding spot and pickup, plus the warnings that go with them.
import { GROUND_Y, PX_PER_M, VIEW } from './config.js';
import { drawKnife } from './actors.js';
import { circle, ellipse, fillRound } from './paint.js';

/** Draw every visible entity; `layer` is 'back' (hiding spots, ovens) or 'front' (the rest). */
export function drawCourse(ctx, run, toScreen, layer) {
  for (const entity of run.entities) {
    if (!entity.active) continue;
    const x = toScreen(entity.x);
    if (x > VIEW.width + 60 || x + entity.w < -60) continue;
    const painter = PAINTERS[entity.kind];
    const isBack = entity.kind === 'oven' || entity.kind === 'haystack' || entity.kind === 'hayloft' || entity.kind === 'pantry';
    if (painter && isBack === (layer === 'back')) painter(ctx, entity, x, run);
  }
}

/** The front faces of hiding spots, drawn over a hidden turkey. */
export function drawHideCovers(ctx, run, toScreen) {
  const spot = run.turkey.hideSpot;
  if (!spot) return;
  const x = toScreen(spot.x);
  PAINTERS[spot.kind](ctx, spot, x, run, true);
}

function drawFence(ctx, entity, x) {
  ctx.fillStyle = '#7a4a2a';
  ctx.fillRect(x + 2, entity.y, 10, entity.h);
  ctx.fillRect(x + 18, entity.y + 6, 10, entity.h - 6);
  fillRound(ctx, x - 6, entity.y + 12, entity.w + 12, 10, 3, '#a8683a', '#4a2a18', 2);
  fillRound(ctx, x - 6, entity.y + 38, entity.w + 12, 10, 3, '#a8683a', '#4a2a18', 2);
}

function drawWagon(ctx, entity, x) {
  fillRound(ctx, x, entity.y + 20, entity.w, entity.h - 46, 8, '#b5472e', '#4a2014', 3);
  ctx.fillStyle = '#e3b450';
  for (let index = 0; index < 5; index += 1) ellipse(ctx, x + 14 + index * 23, entity.y + 18, 18, 14, '#e3b450');
  ellipse(ctx, x + 60, entity.y + 4, 30, 14, '#efc85e');
  for (const wheelX of [x + 24, x + entity.w - 24]) {
    circle(ctx, wheelX, GROUND_Y - 20, 20, '#4a2a18');
    circle(ctx, wheelX, GROUND_Y - 20, 13, '#c98a4a');
    circle(ctx, wheelX, GROUND_Y - 20, 4, '#4a2a18');
  }
}

function drawMud(ctx, entity, x) {
  ellipse(ctx, x + entity.w / 2, GROUND_Y + 4, entity.w / 2, 12, '#5a3a22');
  ellipse(ctx, x + entity.w / 2 - 20, GROUND_Y + 1, entity.w / 3, 6, '#6e4a2c');
  circle(ctx, x + 40, GROUND_Y - 2, 5, '#7c5534');
  circle(ctx, x + 120, GROUND_Y, 4, '#7c5534');
}

function drawLaundry(ctx, entity, x, run) {
  ctx.fillStyle = '#6e4428';
  ctx.fillRect(x - 14, entity.y - 30, 8, GROUND_Y - entity.y + 30);
  ctx.fillRect(x + entity.w + 6, entity.y - 30, 8, GROUND_Y - entity.y + 30);
  ctx.strokeStyle = '#efe6d2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 10, entity.y - 24);
  ctx.quadraticCurveTo(x + entity.w / 2, entity.y - 10, x + entity.w + 10, entity.y - 24);
  ctx.stroke();
  const sway = Math.sin(run.time * 3 + entity.x) * 4;
  fillRound(ctx, x + 2, entity.y - 16, 54, entity.h + 16 + sway, 4, '#f4f0e6', '#9a8f7a', 2);
  fillRound(ctx, x + 62, entity.y - 16, 54, entity.h + 6 - sway, 4, '#d9603a', '#7a2e18', 2);
  ctx.fillStyle = '#f6c16a';
  for (let stripe = 0; stripe < 4; stripe += 1) ctx.fillRect(x + 62, entity.y + stripe * 26, 54, 8);
}

function drawPitchfork(ctx, entity, x) {
  ctx.fillStyle = '#7a4a2a';
  ctx.fillRect(x + 12, entity.y + 26, 6, entity.h - 26);
  ctx.strokeStyle = '#9aa4ab';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (const tine of [2, 15, 28]) {
    ctx.moveTo(x + tine, entity.y);
    ctx.lineTo(x + tine, entity.y + 26);
  }
  ctx.moveTo(x + 2, entity.y + 26);
  ctx.lineTo(x + 28, entity.y + 26);
  ctx.stroke();
  ellipse(ctx, x + 15, GROUND_Y, 24, 6, '#e3b450');
}

function drawRoller(ctx, entity, x, colors) {
  const r = entity.h / 2;
  ctx.save();
  ctx.translate(x + entity.w / 2, entity.y + r);
  ctx.rotate(-entity.spin);
  if (entity.kind === 'barrel') {
    circle(ctx, 0, 0, r, colors[0]);
    ctx.strokeStyle = colors[1];
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
    ctx.moveTo(-r, 0);
    ctx.lineTo(r, 0);
    ctx.moveTo(0, -r);
    ctx.lineTo(0, r);
    ctx.stroke();
  } else {
    fillRound(ctx, -entity.w / 2 + 12, -r, entity.w - 24, entity.h, 10, colors[0], colors[1], 2);
    ctx.strokeStyle = colors[1];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -r);
    ctx.lineTo(-10, r);
    ctx.moveTo(10, -r);
    ctx.lineTo(10, r);
    ctx.stroke();
    fillRound(ctx, -entity.w / 2, -5, 14, 10, 4, colors[1]);
    fillRound(ctx, entity.w / 2 - 14, -5, 14, 10, 4, colors[1]);
  }
  ctx.restore();
}

function drawBeam(ctx, entity, x) {
  ctx.fillStyle = '#4a2416';
  ctx.fillRect(x + 6, 0, 18, entity.y);
  ctx.fillRect(x + entity.w - 24, 0, 18, entity.y);
  fillRound(ctx, x, entity.y, entity.w, entity.h, 6, '#6b3a22', '#2e160c', 3);
  ctx.fillStyle = '#e3b450';
  for (let wisp = 0; wisp < 6; wisp += 1) ctx.fillRect(x + 10 + wisp * 24, entity.y + entity.h - 4, 4, 14 + (wisp % 3) * 5);
  fillRound(ctx, x + entity.w / 2 - 34, entity.y + entity.h / 2 - 14, 68, 28, 6, '#f2d27a', '#3a1d10', 2);
  ctx.font = '900 15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#7a2e18';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DUCK!', x + entity.w / 2, entity.y + entity.h / 2);
}

function drawShelf(ctx, entity, x) {
  fillRound(ctx, x, entity.y, entity.w, entity.h, 6, '#c77a4a', '#5d2d1e', 3);
  fillRound(ctx, x + 8, entity.y + 8, entity.w / 2 - 12, entity.h - 16, 4, '#d88f5b', '#5d2d1e', 2);
  fillRound(ctx, x + entity.w / 2 + 4, entity.y + 8, entity.w / 2 - 12, entity.h - 16, 4, '#d88f5b', '#5d2d1e', 2);
  for (const [px, color] of [[30, '#7f8a93'], [80, '#b8513c'], [130, '#e3b450']]) {
    circle(ctx, x + px, entity.y - 10, 14, color);
  }
}

function drawPot(ctx, entity, x, run) {
  fillRound(ctx, x, entity.y + 8, entity.w, entity.h - 8, 10, '#7f8a93', '#3e464c', 3);
  fillRound(ctx, x - 8, entity.y + 4, entity.w + 16, 10, 4, '#9aa4ab', '#3e464c', 2);
  for (let puff = 0; puff < 3; puff += 1) {
    const t = (run.time * 0.8 + puff / 3) % 1;
    circle(ctx, x + 20 + puff * 16, entity.y - t * 40, 6 + t * 8, `rgba(255,255,255,${0.5 * (1 - t)})`);
  }
}

function drawOven(ctx, entity, x, run) {
  const top = GROUND_Y - 190;
  fillRound(ctx, x - 6, top, entity.w + 12, 190, 10, '#3e464c', '#1e2326', 4);
  fillRound(ctx, x + 10, top + 14, entity.w - 20, 22, 4, '#565f66');
  for (let knob = 0; knob < 4; knob += 1) circle(ctx, x + 26 + knob * 32, top + 25, 6, '#d9d2c4');
  const state = entity.state;
  const glow = state === 'blast' ? '#ffb02e' : state === 'warn' ? '#ff6a1a' : '#2b1510';
  fillRound(ctx, x + 14, top + 50, entity.w - 28, 90, 8, glow, '#1e2326', 4);
  if (state === 'warn' && Math.floor(run.time * 10) % 2 === 0) {
    ctx.font = '900 30px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#fff1b8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HOT!', x + entity.w / 2, top - 22);
  }
  if (state === 'blast') {
    // The door drops open and a sheet of flame rolls along the floor.
    for (let tongue = 0; tongue < 7; tongue += 1) {
      const flick = Math.sin(run.time * 30 + tongue * 1.7) * 10;
      const height = entity.h - 10 + flick;
      ctx.beginPath();
      ctx.moveTo(x + tongue * 22, GROUND_Y);
      ctx.quadraticCurveTo(x + tongue * 22 + 11, GROUND_Y - height * 1.3, x + tongue * 22 + 22, GROUND_Y);
      ctx.fillStyle = tongue % 2 ? '#ff7a1a' : '#ffb42e';
      ctx.fill();
    }
    ellipse(ctx, x + entity.w / 2, GROUND_Y - 18, entity.w / 2.4, 18, '#ffe27a');
  } else {
    // A turkey-sized roasting pan waits inside: the stakes, at a glance.
    ellipse(ctx, x + entity.w / 2, top + 118, 44, 12, state === 'warn' ? '#7a2e18' : '#4a2a18');
  }
}

function drawDropKnife(ctx, entity, x, run) {
  if (entity.state === 'armed') {
    // A rack of knives above, and a shadow on the floor where one will land.
    fillRound(ctx, x - 26, 24, entity.w + 52, 18, 4, '#6b3a22', '#2e160c', 2);
    drawKnife(ctx, x + entity.w / 2, 70, Math.PI / 2 + Math.sin(run.time * 6 + entity.x) * 0.06, 62);
    ellipse(ctx, x + entity.w / 2, GROUND_Y + 2, 20, 5, 'rgba(60,20,10,0.35)');
    return;
  }
  fillRound(ctx, x - 26, 24, entity.w + 52, 18, 4, '#6b3a22', '#2e160c', 2);
  const shadow = entity.state === 'falling' ? 0.3 + (entity.y / GROUND_Y) * 0.4 : 0.5;
  ellipse(ctx, x + entity.w / 2, GROUND_Y + 2, 22, 6, `rgba(60,20,10,${shadow})`);
  drawKnife(ctx, x + entity.w / 2, entity.y + entity.h / 2, Math.PI / 2, 62);
}

function drawThrownKnife(ctx, entity, x) {
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 50, entity.y + entity.h / 2);
  ctx.lineTo(x - 8, entity.y + entity.h / 2);
  ctx.stroke();
  drawKnife(ctx, x + entity.w / 2, entity.y + entity.h / 2, Math.sin(entity.spin) * 0.15, 64);
}

function drawHaystack(ctx, entity, x, run, front) {
  ellipse(ctx, x + entity.w / 2, GROUND_Y - 34, entity.w / 2 + 6, 44, front ? '#e2b04a' : '#cf9b3a');
  ellipse(ctx, x + entity.w / 2, GROUND_Y - 70, entity.w / 2 - 14, 34, front ? '#ecc15c' : '#d8a848');
  ctx.strokeStyle = '#b07f2a';
  ctx.lineWidth = 2;
  for (let straw = 0; straw < 9; straw += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 14 + straw * 11, GROUND_Y - 20 - (straw % 3) * 26);
    ctx.lineTo(x + 20 + straw * 11, GROUND_Y - 34 - (straw % 3) * 26);
    ctx.stroke();
  }
  if (!front) drawHideSign(ctx, x + entity.w / 2, GROUND_Y - entity.h - 30);
}

function drawHayloft(ctx, entity, x, run, front) {
  fillRound(ctx, x, GROUND_Y - 70, entity.w, 70, 10, front ? '#e3b450' : '#d4a242', '#9a6c24', 3);
  fillRound(ctx, x + 18, GROUND_Y - entity.h, entity.w - 36, 44, 10, front ? '#ecc15c' : '#ddb04c', '#9a6c24', 3);
  ctx.strokeStyle = '#9a6c24';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 8, GROUND_Y - 36);
  ctx.lineTo(x + entity.w - 8, GROUND_Y - 36);
  ctx.stroke();
  if (!front) drawHideSign(ctx, x + entity.w / 2, GROUND_Y - entity.h - 30);
}

function drawPantry(ctx, entity, x, run, front) {
  fillRound(ctx, x, GROUND_Y - entity.h, entity.w, entity.h, 8, '#8a4a2c', '#3e1e10', 4);
  if (front) {
    fillRound(ctx, x + 8, GROUND_Y - entity.h + 10, entity.w / 2 - 10, entity.h - 20, 4, '#a35c38', '#3e1e10', 2);
    fillRound(ctx, x + entity.w / 2 + 2, GROUND_Y - entity.h + 10, entity.w / 2 - 10, entity.h - 20, 4, '#a35c38', '#3e1e10', 2);
    circle(ctx, x + entity.w / 2 - 8, GROUND_Y - entity.h / 2, 4, '#f2c94c');
    circle(ctx, x + entity.w / 2 + 8, GROUND_Y - entity.h / 2, 4, '#f2c94c');
  } else {
    // Doors ajar: jars of cranberry sauce inside.
    ctx.fillStyle = '#3e1e10';
    ctx.fillRect(x + 8, GROUND_Y - entity.h + 10, entity.w - 16, entity.h - 20);
    for (const jar of [0, 1, 2]) fillRound(ctx, x + 16 + jar * 30, GROUND_Y - entity.h + 22, 20, 26, 5, '#b8203a');
    drawHideSign(ctx, x + entity.w / 2, GROUND_Y - entity.h - 30);
  }
}

function drawHideSign(ctx, x, y) {
  fillRound(ctx, x - 34, y - 14, 68, 26, 8, 'rgba(255,248,220,0.92)', '#3a1d10', 2);
  ctx.font = '900 15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#3f7a3a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HIDE', x, y);
}

function drawCorn(ctx, entity, x, run) {
  const bob = Math.sin(run.time * 5 + entity.x) * 3;
  const golden = entity.kind === 'golden';
  ctx.save();
  ctx.translate(x + entity.w / 2, entity.y + entity.h / 2 + bob);
  if (golden) circle(ctx, 0, 0, 28, 'rgba(255,240,120,0.35)');
  ellipse(ctx, -6, 6, 6, 16, '#7aa13a', -0.4);
  ellipse(ctx, 6, 6, 6, 16, '#6a8f2e', 0.4);
  ellipse(ctx, 0, -2, 8, 15, golden ? '#fff27a' : '#f6c43a');
  ctx.fillStyle = golden ? '#ffd23a' : '#e0a52a';
  for (let row = -10; row <= 8; row += 5) ctx.fillRect(-5, row, 10, 2);
  ctx.restore();
}

function drawPie(ctx, entity, x, run) {
  const bob = Math.sin(run.time * 4 + entity.x) * 3;
  ctx.save();
  ctx.translate(x + entity.w / 2, entity.y + entity.h / 2 + bob);
  circle(ctx, 0, 0, 26, 'rgba(255,170,80,0.3)');
  ctx.beginPath();
  ctx.moveTo(-20, 8);
  ctx.lineTo(20, 8);
  ctx.lineTo(0, -16);
  ctx.closePath();
  ctx.fillStyle = '#e07a2a';
  ctx.fill();
  fillRound(ctx, -21, 6, 42, 7, 3, '#e8b46a');
  circle(ctx, 0, -2, 4, '#fffaf0');
  ctx.restore();
}

const PAINTERS = {
  fence: drawFence,
  wagon: drawWagon,
  mud: drawMud,
  laundry: drawLaundry,
  pitchfork: drawPitchfork,
  barrel: (ctx, entity, x) => drawRoller(ctx, entity, x, ['#9a5a30', '#4a2a18']),
  rollingPin: (ctx, entity, x) => drawRoller(ctx, entity, x, ['#e2b27a', '#8a5a30']),
  beam: drawBeam,
  shelf: drawShelf,
  pot: drawPot,
  oven: drawOven,
  dropKnife: drawDropKnife,
  thrownKnife: drawThrownKnife,
  haystack: drawHaystack,
  hayloft: drawHayloft,
  pantry: drawPantry,
  corn: drawCorn,
  golden: drawCorn,
  pie: drawPie,
};

export const COURSE_SCALE = PX_PER_M;
