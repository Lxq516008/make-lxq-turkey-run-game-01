// Draws one frame of a run: backdrop, course, the farmer and the turkey, effects and the HUD.
import { GROUND_Y, TURKEY_SCREEN_X, VIEW } from './config.js';
import { drawCourse, drawHideCovers } from './course.js';
import { drawDoorways, drawScenery } from './scenery.js';
import { drawFarmer, drawPeekingEyes, drawTurkey } from './actors.js';
import { drawHud } from './hud.js';
import { farmerScreenX, screenX } from './run.js';
import { bigText, circle, ellipse, fillRound, speechBubble } from './paint.js';

export function drawRun(ctx, run, time, { hud = true, muted = false } = {}) {
  const { fx } = run;
  ctx.save();
  if (fx.shake > 0) {
    const amount = fx.shake * 12;
    ctx.translate(Math.sin(time * 90) * amount, Math.cos(time * 77) * amount * 0.6);
  }
  const toScreen = (metres) => screenX(run, metres);
  drawScenery(ctx, run.distance, time, toScreen);
  drawCourse(ctx, run, toScreen, 'back');
  drawDoorways(ctx, toScreen);
  drawCourse(ctx, run, toScreen, 'front');
  drawFarmerLayer(ctx, run, time);
  drawTurkeyLayer(ctx, run, time, toScreen);
  drawParticles(ctx, fx);
  ctx.restore();

  if (fx.flash > 0) {
    ctx.save();
    ctx.globalAlpha = fx.flash * 0.5;
    ctx.fillStyle = fx.flashColor;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.restore();
  }
  drawPopups(ctx, fx);
  if (hud) drawHud(ctx, run, time, muted);
}

function drawFarmerLayer(ctx, run, time) {
  const { farmer } = run;
  const x = farmerScreenX(run);
  if (x < -40) {
    // Off screen: an arrow at the left edge says how far back he is.
    const pulse = Math.sin(time * 6) * 4;
    fillRound(ctx, 10 + pulse, GROUND_Y - 130, 86, 46, 12, 'rgba(58,29,16,0.85)', '#e8c55a', 3);
    ctx.beginPath();
    ctx.moveTo(20 + pulse, GROUND_Y - 107);
    ctx.lineTo(36 + pulse, GROUND_Y - 120);
    ctx.lineTo(36 + pulse, GROUND_Y - 94);
    ctx.fillStyle = '#e8c55a';
    ctx.fill();
    ellipse(ctx, 66 + pulse, GROUND_Y - 106, 18, 5, '#e8c55a');
    fillRound(ctx, 56 + pulse, GROUND_Y - 122, 20, 14, 5, '#e8c55a');
    return;
  }
  ctx.save();
  ellipse(ctx, x, GROUND_Y + 4, 40, 8, 'rgba(40,20,10,0.3)');
  drawFarmer(ctx, farmer, x, time);
  ctx.restore();
  if (farmer.mode === 'search' || farmer.mode === 'confused') {
    const bob = Math.sin(time * 5) * 4;
    bigText(ctx, farmer.mode === 'confused' ? '?!' : '?', x + 6, GROUND_Y - 300 + bob, { size: 44, fill: '#ffe36a' });
  }
  if (farmer.speech) speechBubble(ctx, farmer.speech, x + 40, GROUND_Y - 262, x + 14, GROUND_Y - 236);
}

function drawTurkeyLayer(ctx, run, time, toScreen) {
  const { turkey, farmer } = run;
  if (turkey.hidden) {
    drawHideCovers(ctx, run, toScreen);
    const spot = turkey.hideSpot;
    const peekY = spot.kind === 'pantry' ? GROUND_Y - 80 : GROUND_Y - 60;
    const worried = farmer.mode === 'search' && farmer.facing === 1;
    drawPeekingEyes(ctx, toScreen(spot.x) + spot.w / 2 - 8, peekY, time, worried);
    return;
  }
  ellipse(ctx, TURKEY_SCREEN_X + 26, GROUND_Y + 3, 30 * Math.max(0.4, 1 - (GROUND_Y - turkey.feetY) / 300), 6, 'rgba(40,20,10,0.3)');
  drawTurkey(ctx, turkey, TURKEY_SCREEN_X, turkey.feetY, time);
}

function drawParticles(ctx, fx) {
  for (const p of fx.particles) {
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'feather') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ellipse(ctx, 0, 0, p.size * 0.4, p.size, p.color);
    } else {
      circle(ctx, p.x, p.y, p.size * (p.kind === 'dust' ? 1 - alpha * 0.3 : 1), p.color);
    }
    ctx.restore();
  }
}

function drawPopups(ctx, fx) {
  for (const popup of fx.popups) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, popup.life * 2);
    bigText(ctx, popup.text, popup.x, popup.y, { size: popup.size, fill: popup.color });
    ctx.restore();
  }
}
