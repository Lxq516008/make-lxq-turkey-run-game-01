// The menus: title screen, pause, and the end screens for a caught or escaped turkey.
import { ESCAPE_M, GROUND_Y, VIEW } from './config.js';
import { drawFarmer, drawTurkey } from './actors.js';
import { drawScenery } from './scenery.js';
import { runScore, runStars } from './run.js';
import { bigText, circle, ellipse, fillRound, smallText, speechBubble } from './paint.js';

/** A clickable button; screens return their buttons so main can test clicks against them. */
function drawButton(ctx, button, pointer, time) {
  const hover = pointer.inside && pointer.x >= button.x && pointer.x <= button.x + button.w && pointer.y >= button.y && pointer.y <= button.y + button.h;
  const lift = hover ? -3 : Math.sin(time * 3 + button.x) * 1.5;
  fillRound(ctx, button.x, button.y + 6, button.w, button.h, 18, '#7a2e18');
  fillRound(ctx, button.x, button.y + lift, button.w, button.h, 18, hover ? '#ffd25c' : button.primary ? '#f6a531' : '#e9d2a2', '#3a1d10', 4);
  bigText(ctx, button.label, button.x + button.w / 2, button.y + button.h / 2 + lift, { size: button.size ?? 30, fill: '#fff6d8', line: 6 });
}

export function drawTitle(ctx, time, pointer, save) {
  drawScenery(ctx, time * 7, time, (metres) => 99999 + metres);
  // A chase in miniature across the field.
  const runPose = { onGround: true, runCycle: time * 14, blink: time % 3.4, squash: 0, hurt: 0, boost: 0, sprinting: true };
  const hop = Math.max(0, Math.sin(time * 2.2)) ** 6 * 90;
  runPose.onGround = hop < 2;
  drawTurkey(ctx, runPose, 760, GROUND_Y - hop, time, 1.5);
  drawFarmer(ctx, { mode: 'chase', facing: 1, runCycle: time * 11, warn: Math.sin(time * 1.3) > 0.6 ? 1 : 0 }, 330, time);
  speechBubble(ctx, 'Come back, dinner!', 360, GROUND_Y - 262, 344, GROUND_Y - 236);

  // Logo.
  ctx.save();
  ctx.translate(640, 118);
  ctx.rotate(-0.03 + Math.sin(time * 1.5) * 0.01);
  bigText(ctx, 'GOBBLE', -8, -34, { size: 96, fill: '#ffcf5c', stroke: '#5a2210', line: 16 });
  bigText(ctx, 'GETAWAY', 8, 58, { size: 96, fill: '#ff8a3a', stroke: '#5a2210', line: 16 });
  ctx.restore();
  fillRound(ctx, 90, 238, 1100, 36, 18, 'rgba(58,29,16,0.72)');
  smallText(ctx, 'Pip the turkey vs. Farmer Hollis: escape the farmyard, the barn and the hot kitchen before you become Thanksgiving dinner!', 640, 256, { size: 18, fill: '#fff6d8', align: 'center', weight: 800 });

  const buttons = [{ id: 'play', label: 'RUN FOR IT!', x: 500, y: 280, w: 280, h: 74, primary: true, size: 34 }];
  for (const button of buttons) drawButton(ctx, button, pointer, time);

  // Controls card.
  fillRound(ctx, 880, 290, 370, 236, 18, 'rgba(58,29,16,0.86)', '#f6c16a', 3);
  smallText(ctx, 'HOW TO ESCAPE', 900, 314, { size: 17, fill: '#f6c16a', weight: 900 });
  const rows = [
    ['SPACE / W / Click', 'Jump, press again to flap'],
    ['Hold jump in air', 'Glide'],
    ['S / Down', 'Duck under beams'],
    ['SHIFT', 'Sprint (uses stamina)'],
    ['E / Right-click', 'Hide, and sneak out'],
    ['P / Esc   M', 'Pause    Mute'],
  ];
  rows.forEach(([keys, action], index) => {
    smallText(ctx, keys, 900, 348 + index * 30, { size: 15, fill: '#ffcf5c', weight: 900 });
    smallText(ctx, action, 1062, 348 + index * 30, { size: 15, fill: '#fff6d8', weight: 700 });
  });

  fillRound(ctx, 30, 612, 420, 92, 18, 'rgba(58,29,16,0.86)', '#f6c16a', 3);
  smallText(ctx, 'BEST SCORE', 50, 636, { size: 15, fill: '#f6c16a', weight: 900 });
  bigText(ctx, String(save.best).padStart(5, '0'), 50, 674, { size: 36, fill: '#fff6d8', align: 'left', line: 5 });
  smallText(ctx, `Escapes: ${save.escapes}`, 250, 640, { size: 16, fill: '#fff6d8', weight: 800 });
  smallText(ctx, `Best: ${'★'.repeat(save.stars)}${'☆'.repeat(3 - save.stars)}`, 250, 674, { size: 22, fill: '#ffd23a', weight: 900 });
  smallText(ctx, 'Press ENTER or click RUN FOR IT!', 640, 380, { size: 16, fill: '#fff6d8', align: 'center', weight: 800 });
  return buttons;
}

export function drawPause(ctx, time, pointer) {
  ctx.fillStyle = 'rgba(30,14,8,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  bigText(ctx, 'PAUSED', 640, 230, { size: 80, fill: '#ffcf5c', line: 12 });
  smallText(ctx, 'Hollis is catching his breath too.', 640, 296, { size: 20, fill: '#fff6d8', align: 'center' });
  const buttons = [
    { id: 'resume', label: 'RESUME (P)', x: 490, y: 340, w: 300, h: 66, primary: true },
    { id: 'restart', label: 'RESTART (R)', x: 490, y: 424, w: 300, h: 66 },
    { id: 'title', label: 'TITLE (Esc)', x: 490, y: 508, w: 300, h: 66 },
  ];
  for (const button of buttons) drawButton(ctx, button, pointer, time);
  return buttons;
}

function formatTime(seconds) {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** The end screen over the last frame of the run. `newBest` flags a fresh high score. */
export function drawEnd(ctx, run, time, pointer, save, newBest) {
  const escaped = run.outcome === 'escaped';
  const appear = Math.min(1, run.endTimer / 0.6);
  ctx.fillStyle = escaped ? `rgba(20,30,40,${0.45 * appear})` : `rgba(60,10,4,${0.55 * appear})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.translate(0, (1 - appear) * 40);
  ctx.globalAlpha = appear;

  fillRound(ctx, 140, 70, 1000, 580, 30, 'rgba(58,29,16,0.93)', escaped ? '#9cff8a' : '#ff7a5c', 5);
  bigText(ctx, escaped ? 'ESCAPED!' : 'CAUGHT!', 640, 136, { size: 84, fill: escaped ? '#9cff8a' : '#ff7a5c', line: 14 });
  smallText(ctx, escaped ? 'Pip burst out the back door and into the woods. No turkey on the table this year!' : 'Farmer Hollis has his dinner... Pip is going in the roasting pan.', 640, 196, { size: 20, fill: '#fff6d8', align: 'center', weight: 800 });

  // A little picture of how it ended.
  fillRound(ctx, 180, 230, 360, 300, 22, escaped ? '#2b3a5a' : '#5a2216', '#f6c16a', 3);
  ctx.save();
  ctx.beginPath();
  ctx.rect(184, 234, 352, 292);
  ctx.clip();
  if (escaped) drawEscapedPicture(ctx, time);
  else drawCaughtPicture(ctx, time);
  ctx.restore();

  // Stars and the numbers.
  const stars = runStars(run);
  if (escaped) {
    for (let index = 0; index < 3; index += 1) {
      const pop = Math.min(1, Math.max(0, (run.endTimer - 0.6 - index * 0.25) * 4));
      bigText(ctx, index < stars ? '★' : '☆', 690 + index * 80, 268, { size: 60 * (0.6 + pop * 0.4), fill: index < stars ? '#ffd23a' : '#7a5a40', line: 6 });
    }
  }
  const rows = [
    ['Distance', `${Math.min(ESCAPE_M, Math.floor(run.distance))} / ${ESCAPE_M} m`],
    ['Corn gobbled', String(run.corn)],
    ['Close calls', String(run.closeCalls)],
    ['Slipped away', String(run.slips)],
    ['Feathers left', String(Math.max(0, run.turkey.lives))],
    ['Time', formatTime(run.time)],
  ];
  const statsTop = escaped ? 316 : 254;
  rows.forEach(([label, value], index) => {
    smallText(ctx, label, 590, statsTop + index * 32, { size: 20, fill: '#f6c16a', weight: 800 });
    smallText(ctx, value, 1090, statsTop + index * 32, { size: 20, fill: '#fff6d8', weight: 900, align: 'right' });
  });
  const scoreY = statsTop + rows.length * 32 + 24;
  smallText(ctx, 'SCORE', 590, scoreY, { size: 24, fill: '#ffcf5c', weight: 900 });
  bigText(ctx, String(runScore(run)), 1090, scoreY, { size: 40, fill: '#fff6d8', align: 'right', line: 6 });
  smallText(ctx, newBest ? 'NEW BEST!' : `Best: ${save.best}`, 840, scoreY, { size: 20, fill: newBest ? '#9cff8a' : '#fff6d8', weight: 900, align: 'center' });

  const buttons = [
    { id: 'restart', label: escaped ? 'RUN AGAIN (R)' : 'TRY AGAIN (R)', x: 590, y: 566, w: 290, h: 64, primary: true, size: 28 },
    { id: 'title', label: 'TITLE (Esc)', x: 900, y: 566, w: 200, h: 64, size: 26 },
  ];
  for (const button of buttons) drawButton(ctx, button, pointer, time);
  if (!escaped) smallText(ctx, 'Tip: hide when he is close, and sneak out while his back is turned.', 360, 600, { size: 15, fill: '#fff6d8', align: 'center', weight: 700 });
  ctx.restore();
  return appear >= 1 ? buttons : [];
}

function drawEscapedPicture(ctx, time) {
  ctx.fillStyle = '#1d2350';
  ctx.fillRect(180, 230, 360, 300);
  circle(ctx, 470, 290, 30, '#fff3c4');
  ctx.fillStyle = '#1f3a34';
  for (const treeX of [220, 300, 500]) {
    ctx.beginPath();
    ctx.moveTo(treeX - 40, 470);
    ctx.lineTo(treeX, 330);
    ctx.lineTo(treeX + 40, 470);
    ctx.fill();
  }
  ctx.fillStyle = '#2f4520';
  ctx.fillRect(180, 470, 360, 60);
  const pose = { onGround: false, runCycle: time * 12, blink: 0, squash: 0, hurt: 0, boost: 0, sprinting: false };
  drawTurkey(ctx, pose, 330, 452 - Math.abs(Math.sin(time * 4)) * 26, time, 1.4);
  bigText(ctx, 'FREE!', 260, 270, { size: 34, fill: '#9cff8a' });
}

function drawCaughtPicture(ctx, time) {
  ctx.fillStyle = '#f4e2bd';
  ctx.fillRect(180, 230, 360, 300);
  ctx.fillStyle = '#b8513c';
  ctx.fillRect(180, 470, 360, 60);
  // Pip, sulking in a roasting pan with sprigs of parsley.
  const pose = { onGround: true, runCycle: 0, blink: time % 3.4, squash: 0, hurt: 1, boost: 0, sprinting: false, ducking: false };
  drawTurkey(ctx, pose, 330, 440, time * 0.3, 1.4);
  fillRound(ctx, 250, 420, 220, 52, 14, '#7f8a93', '#3e464c', 4);
  ellipse(ctx, 360, 422, 120, 12, '#9aa4ab');
  for (const sprig of [270, 300, 420, 450]) circle(ctx, sprig, 418, 9, '#5f9a2e');
  ellipse(ctx, 300, 300, 6, 9, '#7ad0ff');
  speechBubble(ctx, 'Gobble... help?', 300, 290, 330, 330, { size: 16 });
  smallText(ctx, 'DINNER IS SERVED', 360, 500, { size: 22, fill: '#fff6d8', align: 'center', weight: 900 });
}
