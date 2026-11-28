// The heads-up display: score, the escape route with both runners on it, feathers (lives),
// sprint, the farmer's distance, throw warnings and the hiding meter.
import { ESCAPE_M, FARMER, GROUND_Y, STAGES, TURKEY, VIEW } from './config.js';
import { runScore } from './run.js';
import { bigText, circle, ellipse, fillRound, smallText } from './paint.js';

const STAGE_COLORS = ['#7aa13a', '#b5472e', '#e0a52a'];
const STAGE_SHORT = ['FARMYARD', 'BARN', 'KITCHEN'];

export function drawHud(ctx, run, time, muted) {
  drawScorePanel(ctx, run);
  drawRouteBar(ctx, run);
  drawLives(ctx, run, time);
  drawFarmerGap(ctx, run, time);
  drawThrowWarning(ctx, run, time);
  drawHidePanel(ctx, run, time);
  drawBanner(ctx, run);
  if (muted) smallText(ctx, 'MUTED (M)', VIEW.width - 20, VIEW.height - 20, { size: 15, fill: '#fff6d8', align: 'right' });
}

function drawScorePanel(ctx, run) {
  fillRound(ctx, 16, 14, 230, 74, 16, 'rgba(58,29,16,0.82)', '#f6c16a', 3);
  smallText(ctx, 'SCORE', 34, 34, { size: 14, fill: '#f6c16a', weight: 900 });
  bigText(ctx, String(runScore(run)).padStart(5, '0'), 34, 62, { size: 34, fill: '#fff6d8', align: 'left', stroke: '#3a1d10', line: 4 });
  // Corn tally.
  ellipse(ctx, 192, 50, 8, 15, '#f6c43a');
  ellipse(ctx, 186, 58, 5, 12, '#7aa13a', -0.4);
  smallText(ctx, `x${run.corn}`, 206, 52, { size: 18, fill: '#fff6d8', weight: 900 });
}

function drawRouteBar(ctx, run) {
  const left = 300;
  const right = 900;
  const y = 40;
  fillRound(ctx, left - 14, 14, right - left + 96, 66, 16, 'rgba(58,29,16,0.82)', '#f6c16a', 3);
  const toX = (metres) => left + (Math.max(0, Math.min(ESCAPE_M, metres)) / ESCAPE_M) * (right - left);
  STAGES.forEach((stage, index) => {
    fillRound(ctx, toX(stage.from) + 1, y - 7, toX(stage.to) - toX(stage.from) - 2, 14, 6, STAGE_COLORS[index]);
    smallText(ctx, STAGE_SHORT[index], (toX(stage.from) + toX(stage.to)) / 2, y + 22, { size: 12, fill: '#fff6d8', align: 'center', weight: 900 });
  });
  // The back door at the end.
  fillRound(ctx, right + 8, y - 18, 26, 36, 4, '#3f9a4a', '#fff6d8', 2);
  smallText(ctx, 'OUT', right + 21, y + 26, { size: 12, fill: '#9cff8a', align: 'center', weight: 900 });
  smallText(ctx, `${Math.floor(run.distance)} m`, right + 70, y, { size: 18, fill: '#fff6d8', align: 'center', weight: 900 });
  // Farmer's hat and the turkey's head on the route.
  const farmerX = toX(run.distance - run.farmer.gap);
  ellipse(ctx, farmerX, y - 2, 13, 4, '#e8c55a');
  fillRound(ctx, farmerX - 7, y - 13, 14, 10, 4, '#e8c55a', '#3a1d10', 1.5);
  const turkeyX = toX(run.distance);
  circle(ctx, turkeyX, y, 11, '#fff6d8');
  circle(ctx, turkeyX, y, 8, '#d9b0a3');
  ellipse(ctx, turkeyX + 5, y + 4, 2.5, 5, '#d6283b');
  circle(ctx, turkeyX + 2, y - 2, 2, '#1b0e08');
}

function drawFeather(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.5);
  ellipse(ctx, 0, 0, 9, 20, filled ? '#b5672e' : 'rgba(255,246,216,0.18)');
  if (filled) {
    ellipse(ctx, 0, -10, 6, 8, '#f6deb0');
    ctx.strokeStyle = '#3a1d10';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.lineTo(0, -16);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLives(ctx, run, time) {
  const { turkey } = run;
  fillRound(ctx, VIEW.width - 246, 14, 230, 74, 16, 'rgba(58,29,16,0.82)', '#f6c16a', 3);
  smallText(ctx, 'FEATHERS', VIEW.width - 228, 34, { size: 14, fill: '#f6c16a', weight: 900 });
  for (let index = 0; index < TURKEY.maxLives; index += 1) {
    const pulse = turkey.hurt > 0 && index === turkey.lives ? Math.sin(time * 20) * 3 : 0;
    drawFeather(ctx, VIEW.width - 214 + index * 30, 60 + pulse, index < turkey.lives);
  }
  // Sprint stamina.
  smallText(ctx, 'SPRINT', VIEW.width - 92, 34, { size: 12, fill: '#f6c16a', weight: 900, align: 'center' });
  fillRound(ctx, VIEW.width - 130, 46, 96, 16, 8, 'rgba(255,246,216,0.2)');
  if (turkey.stamina > 0.01) fillRound(ctx, VIEW.width - 130, 46, 96 * turkey.stamina, 16, 8, turkey.boost > 0 ? '#ffe14a' : '#7ad0ff');
  smallText(ctx, 'SHIFT', VIEW.width - 82, 74, { size: 11, fill: '#fff6d8', weight: 800, align: 'center' });
}

function drawFarmerGap(ctx, run, time) {
  const { farmer } = run;
  if (run.outcome) return;
  const gap = Math.max(0, farmer.gap);
  const danger = gap < FARMER.closeAlertGap;
  const color = danger ? '#ff5a3c' : gap < 12 ? '#ffb24a' : '#9cff8a';
  fillRound(ctx, 16, 100, 230, 40, 12, 'rgba(58,29,16,0.75)', color, 3);
  smallText(ctx, farmer.mode === 'trip' ? 'FARMER: TRIPPED!' : farmer.mode === 'confused' ? 'FARMER: CONFUSED' : farmer.mode === 'search' ? 'FARMER: SEARCHING' : 'FARMER BEHIND', 30, 120, { size: 14, fill: '#fff6d8', weight: 900 });
  smallText(ctx, `${gap.toFixed(0)} m`, 232, 120, { size: 18, fill: color, weight: 900, align: 'right' });
  if (danger && !run.turkey.hidden) {
    // A red edge pulse while he is breathing down the turkey's neck.
    const alpha = 0.18 + 0.12 * Math.sin(time * 12);
    const gradient = ctx.createLinearGradient(0, 0, 220, 0);
    gradient.addColorStop(0, `rgba(255,40,20,${alpha})`);
    gradient.addColorStop(1, 'rgba(255,40,20,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 220, VIEW.height);
  }
}

function drawThrowWarning(ctx, run, time) {
  const { farmer } = run;
  if (farmer.warn <= 0 || run.outcome) return;
  const y = farmer.warnHigh ? GROUND_Y - 70 : GROUND_Y - 28;
  const blink = Math.floor(time * 12) % 2 === 0;
  fillRound(ctx, 18, y - 26, 170, 52, 14, blink ? '#ff5a3c' : '#c2301a', '#fff6d8', 3);
  bigText(ctx, '!', 44, y, { size: 36, fill: '#fff6d8', stroke: '#3a1d10' });
  smallText(ctx, farmer.warnHigh ? 'KNIFE HIGH: DUCK' : 'KNIFE LOW: JUMP', 66, y, { size: 15, fill: '#fff6d8', weight: 900 });
}

function drawHidePanel(ctx, run, time) {
  const { turkey, farmer } = run;
  if (run.canHide && !run.outcome) {
    const bob = Math.sin(time * 6) * 3;
    fillRound(ctx, 470, 150 + bob, 340, 44, 14, 'rgba(63,122,58,0.92)', '#fff6d8', 3);
    smallText(ctx, 'Press E or right-click to HIDE', 640, 172 + bob, { size: 18, fill: '#fff6d8', weight: 900, align: 'center' });
  }
  if (!turkey.hidden) return;
  const searching = farmer.mode === 'search' && farmer.gap <= FARMER.searchStandGap + 0.1;
  fillRound(ctx, 390, 150, 500, 92, 16, 'rgba(58,29,16,0.88)', '#f6c16a', 3);
  const looking = searching && farmer.facing === 1;
  smallText(ctx, searching ? (looking ? 'He is LOOKING this way... stay put!' : 'His back is turned: GO NOW! (E)') : 'Hidden. Hollis is coming to look...', 640, 176, { size: 19, fill: looking ? '#ff8a6a' : searching ? '#9cff8a' : '#fff6d8', weight: 900, align: 'center' });
  smallText(ctx, 'SUSPICION', 420, 214, { size: 13, fill: '#f6c16a', weight: 900 });
  fillRound(ctx, 510, 204, 350, 20, 10, 'rgba(255,246,216,0.18)');
  if (farmer.searchMeter > 0.01) fillRound(ctx, 510, 204, 350 * Math.min(1, farmer.searchMeter), 20, 10, farmer.searchMeter > 0.7 ? '#ff5a3c' : '#ffb24a');
}

function drawBanner(ctx, run) {
  const banner = run.fx.banner;
  if (!banner) return;
  const t = banner.life / banner.maxLife;
  const slide = t > 0.85 ? (t - 0.85) / 0.15 : t < 0.15 ? (0.15 - t) / 0.15 : 0;
  const y = 250 - slide * 60;
  ctx.save();
  ctx.globalAlpha = 1 - slide;
  fillRound(ctx, 340, y - 50, 600, 104, 22, 'rgba(58,29,16,0.9)', '#f6c16a', 4);
  bigText(ctx, banner.title, 640, y - 12, { size: 40, fill: '#ffcf5c' });
  smallText(ctx, banner.subtitle, 640, y + 28, { size: 18, fill: '#fff6d8', align: 'center', weight: 800 });
  ctx.restore();
}
