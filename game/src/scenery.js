// The backdrops: the autumn farmyard, the inside of the red barn, the farmhouse kitchen and,
// past the back door, the woods at dusk. Each scrolls in layers for depth.
import { GROUND_Y, PX_PER_M, STAGES, ESCAPE_M, VIEW } from './config.js';
import { circle, ellipse, fillRound, verticalGradient } from './paint.js';

const SEGMENTS = [
  { id: 'farmyard', to: STAGES[0].to },
  { id: 'barn', to: STAGES[1].to },
  { id: 'kitchen', to: STAGES[2].to },
  { id: 'woods', to: Infinity },
];

/** Draw the whole backdrop for a course position, splitting the screen at stage doorways. */
export function drawScenery(ctx, distance, time, toScreen) {
  let from = -Infinity;
  for (const segment of SEGMENTS) {
    const left = Math.max(0, from === -Infinity ? 0 : toScreen(from));
    const right = Math.min(VIEW.width, segment.to === Infinity ? VIEW.width : toScreen(segment.to));
    if (right > left) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, 0, right - left, VIEW.height);
      ctx.clip();
      BACKDROPS[segment.id](ctx, distance, time);
      ctx.restore();
    }
    from = segment.to;
  }
}

/** Doorways drawn in front of the course where one stage opens into the next. */
export function drawDoorways(ctx, toScreen) {
  const barnX = toScreen(STAGES[0].to);
  if (barnX > -200 && barnX < VIEW.width + 200) drawBarnDoorway(ctx, barnX);
  const kitchenX = toScreen(STAGES[1].to);
  if (kitchenX > -200 && kitchenX < VIEW.width + 200) drawKitchenDoorway(ctx, kitchenX);
  const exitX = toScreen(ESCAPE_M);
  if (exitX > -200 && exitX < VIEW.width + 200) drawBackDoor(ctx, exitX);
}

/** x of a repeating element: the layer scrolls at `factor` of the course speed. */
function layerOffset(distance, factor, spacing) {
  const shift = distance * PX_PER_M * factor;
  return -(((shift % spacing) + spacing) % spacing);
}

function drawFarmyard(ctx, distance, time) {
  verticalGradient(ctx, 0, 0, VIEW.width, GROUND_Y, [[0, '#5e4b8b'], [0.35, '#e8806a'], [0.7, '#f8b469'], [1, '#fcd58f']]);
  circle(ctx, 980, 250, 70, 'rgba(255,236,170,0.55)');
  circle(ctx, 980, 250, 48, '#ffe7a3');
  // Clouds drift by themselves as well as with the run.
  for (let index = 0; index < 5; index += 1) {
    const x = ((index * 330 - distance * PX_PER_M * 0.05 - time * 8) % 1650 + 1650) % 1650 - 180;
    const y = 90 + (index % 3) * 46;
    ellipse(ctx, x, y, 80, 22, 'rgba(255,226,214,0.75)');
    ellipse(ctx, x + 40, y - 14, 50, 22, 'rgba(255,236,226,0.8)');
  }
  // Far hills.
  ctx.fillStyle = '#b8653f';
  hillBand(ctx, distance, 0.12, 430, 70, 900);
  ctx.fillStyle = '#93502f';
  hillBand(ctx, distance, 0.2, 470, 55, 640);
  // Farmhouse and silo far off.
  const houseX = layerOffset(distance, 0.2, 1500) + 900;
  drawFarmhouse(ctx, houseX, 470);
  drawFarmhouse(ctx, houseX + 1500, 470);
  // Autumn trees.
  for (let x = layerOffset(distance, 0.4, 260); x < VIEW.width + 260; x += 260) drawAutumnTree(ctx, x + 60, 540, (Math.floor((x + distance * PX_PER_M * 0.4) / 260) % 3 + 3) % 3);
  // Field rows and a split-rail fence.
  ctx.fillStyle = '#9a8a3a';
  ctx.fillRect(0, 540, VIEW.width, 60);
  ctx.fillStyle = '#86782f';
  for (let x = layerOffset(distance, 0.6, 46); x < VIEW.width; x += 46) ctx.fillRect(x, 548, 22, 6);
  for (let x = layerOffset(distance, 0.75, 120); x < VIEW.width + 120; x += 120) {
    ctx.fillStyle = '#6e4428';
    ctx.fillRect(x, 548, 10, 52);
    ctx.fillRect(x - 60, 560, 130, 7);
    ctx.fillRect(x - 60, 580, 130, 7);
  }
  drawFloor(ctx, distance, '#8c5a32', '#a46a3b', '#6f4426');
  // Fallen leaves on the path.
  for (let x = layerOffset(distance, 1, 90); x < VIEW.width; x += 90) {
    ellipse(ctx, x + 20, 624, 7, 3, '#d9622b', 0.4);
    ellipse(ctx, x + 64, 652, 6, 3, '#f0a030', -0.6);
  }
}

function hillBand(ctx, distance, factor, baseY, height, spacing) {
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW.width; x += 16) {
    const phase = (x + distance * PX_PER_M * factor) / spacing * Math.PI * 2;
    ctx.lineTo(x, baseY - Math.sin(phase) * height * 0.5 - Math.sin(phase * 2.3) * height * 0.25);
  }
  ctx.lineTo(VIEW.width, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawFarmhouse(ctx, x, baseY) {
  ctx.fillStyle = '#7d3a2a';
  ctx.fillRect(x, baseY - 60, 90, 60);
  ctx.beginPath();
  ctx.moveTo(x - 8, baseY - 60);
  ctx.lineTo(x + 45, baseY - 100);
  ctx.lineTo(x + 98, baseY - 60);
  ctx.fillStyle = '#4e2a22';
  ctx.fill();
  ctx.fillStyle = '#ffd58a';
  ctx.fillRect(x + 16, baseY - 44, 16, 16);
  ctx.fillRect(x + 58, baseY - 44, 16, 16);
  fillRound(ctx, x + 110, baseY - 120, 36, 120, 16, '#9c8f86');
  ellipse(ctx, x + 128, baseY - 120, 18, 10, '#6d625b');
}

function drawAutumnTree(ctx, x, baseY, variant) {
  const leaves = [['#d9542b', '#f08a2e'], ['#e9a12c', '#f6c94a'], ['#b8362a', '#de5b33']][variant];
  ctx.fillStyle = '#5b3420';
  ctx.fillRect(x - 7, baseY - 90, 14, 90);
  circle(ctx, x, baseY - 120, 52, leaves[0]);
  circle(ctx, x - 34, baseY - 96, 34, leaves[1]);
  circle(ctx, x + 36, baseY - 100, 36, leaves[0]);
  circle(ctx, x + 6, baseY - 150, 30, leaves[1]);
}

/** The ground strip all stages share: a top edge, a body and scrolling planks or stripes. */
function drawFloor(ctx, distance, top, body, mark) {
  ctx.fillStyle = body;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = top;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 10);
  ctx.fillStyle = mark;
  for (let x = layerOffset(distance, 1, 160); x < VIEW.width; x += 160) ctx.fillRect(x, GROUND_Y + 40, 70, 5);
}

function drawBarn(ctx, distance, time) {
  // Back wall of planks.
  ctx.fillStyle = '#6b301f';
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
  for (let x = layerOffset(distance, 0.5, 56); x < VIEW.width; x += 56) {
    ctx.fillStyle = (Math.floor((x + distance * PX_PER_M * 0.5) / 56) % 2 === 0) ? '#7a3a25' : '#733522';
    ctx.fillRect(x, 0, 52, GROUND_Y);
  }
  // Rafters.
  ctx.fillStyle = '#4a2416';
  ctx.fillRect(0, 60, VIEW.width, 26);
  for (let x = layerOffset(distance, 0.5, 340); x < VIEW.width + 340; x += 340) {
    ctx.save();
    ctx.translate(x, 86);
    ctx.rotate(0.6);
    ctx.fillRect(0, 0, 18, 160);
    ctx.restore();
    ctx.fillRect(x - 10, 86, 20, GROUND_Y - 86);
  }
  // Light through the gaps.
  for (let x = layerOffset(distance, 0.35, 420); x < VIEW.width + 420; x += 420) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 50, 0);
    ctx.lineTo(x + 230, GROUND_Y);
    ctx.lineTo(x + 120, GROUND_Y);
    ctx.fillStyle = 'rgba(255,214,140,0.13)';
    ctx.fill();
  }
  // Hay piled at the back and lanterns.
  for (let x = layerOffset(distance, 0.7, 300); x < VIEW.width + 300; x += 300) {
    fillRound(ctx, x, 500, 130, 100, 18, '#d8a948');
    fillRound(ctx, x + 30, 452, 90, 60, 16, '#e7bd5a');
    ctx.strokeStyle = '#b6862f';
    ctx.lineWidth = 3;
    for (let line = 0; line < 4; line += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 10, 520 + line * 20);
      ctx.lineTo(x + 120, 516 + line * 20);
      ctx.stroke();
    }
    const lanternX = x + 210;
    ctx.strokeStyle = '#2a140c';
    ctx.beginPath();
    ctx.moveTo(lanternX, 86);
    ctx.lineTo(lanternX + Math.sin(time * 1.6 + x) * 6, 230);
    ctx.stroke();
    circle(ctx, lanternX + Math.sin(time * 1.6 + x) * 6, 250, 46, 'rgba(255,200,90,0.18)');
    fillRound(ctx, lanternX - 12 + Math.sin(time * 1.6 + x) * 6, 230, 24, 34, 6, '#ffcf5c', '#3a1d10', 3);
  }
  drawFloor(ctx, distance, '#b48a4a', '#9a6c34', '#7d5426');
  for (let x = layerOffset(distance, 1, 70); x < VIEW.width; x += 70) {
    ctx.strokeStyle = '#d9b55e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 616);
    ctx.lineTo(x + 18, 610);
    ctx.moveTo(x + 30, 650);
    ctx.lineTo(x + 44, 642);
    ctx.stroke();
  }
}

function drawKitchen(ctx, distance, time) {
  // Striped wallpaper and a wainscot.
  ctx.fillStyle = '#f4e2bd';
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
  for (let x = layerOffset(distance, 0.5, 48); x < VIEW.width; x += 48) {
    ctx.fillStyle = '#ecd3a3';
    ctx.fillRect(x, 0, 18, 430);
  }
  ctx.fillStyle = '#9a4f33';
  ctx.fillRect(0, 430, VIEW.width, 170);
  ctx.fillStyle = '#86412a';
  for (let x = layerOffset(distance, 0.5, 96); x < VIEW.width; x += 96) ctx.fillRect(x, 440, 6, 160);
  ctx.fillStyle = '#5e2c1c';
  ctx.fillRect(0, 424, VIEW.width, 12);
  // Windows onto the dusk, a clock, hanging pans and a garland of leaves.
  for (let x = layerOffset(distance, 0.5, 640); x < VIEW.width + 640; x += 640) {
    fillRound(ctx, x + 40, 130, 190, 200, 10, '#5d2d1e');
    verticalGradient(ctx, x + 52, 142, 166, 176, [[0, '#3f3a78'], [0.6, '#d9705a'], [1, '#f7b56a']]);
    ctx.fillStyle = '#5d2d1e';
    ctx.fillRect(x + 130, 142, 10, 176);
    ctx.fillRect(x + 52, 226, 166, 8);
    circle(ctx, x + 380, 160, 40, '#5d2d1e');
    circle(ctx, x + 380, 160, 32, '#fff5dc');
    ctx.strokeStyle = '#3a1d10';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 380, 160);
    ctx.lineTo(x + 380 + Math.cos(time * 0.5) * 20, 160 + Math.sin(time * 0.5) * 20);
    ctx.moveTo(x + 380, 160);
    ctx.lineTo(x + 380, 138);
    ctx.stroke();
    for (let pan = 0; pan < 3; pan += 1) {
      const panX = x + 470 + pan * 54;
      ctx.strokeStyle = '#3a1d10';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(panX, 40);
      ctx.lineTo(panX, 90 + pan * 10);
      ctx.stroke();
      circle(ctx, panX, 116 + pan * 10, 24 - pan * 3, '#7f8a93');
      circle(ctx, panX, 116 + pan * 10, 17 - pan * 3, '#a9b4bc');
    }
  }
  for (let x = layerOffset(distance, 0.5, 80); x < VIEW.width + 80; x += 80) {
    ctx.strokeStyle = '#6b8a2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.quadraticCurveTo(x + 40, 48, x + 80, 26);
    ctx.stroke();
    ellipse(ctx, x + 40, 44, 12, 7, (Math.floor((x + distance * PX_PER_M * 0.5) / 80) % 2) ? '#e0602c' : '#f2a531', 0.4);
  }
  // Checkered floor.
  ctx.fillStyle = '#e9d2a2';
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  const tile = 60;
  for (let row = 0; row < 3; row += 1) {
    for (let x = layerOffset(distance, 1, tile * 2) + (row % 2) * tile; x < VIEW.width; x += tile * 2) {
      ctx.fillStyle = '#b8513c';
      ctx.fillRect(x, GROUND_Y + 8 + row * 40, tile, 40);
    }
  }
  ctx.fillStyle = '#6f2f1e';
  ctx.fillRect(0, GROUND_Y, VIEW.width, 8);
}

function drawWoods(ctx, distance, time) {
  verticalGradient(ctx, 0, 0, VIEW.width, GROUND_Y, [[0, '#1d2350'], [0.6, '#6a3f72'], [1, '#e0805c']]);
  circle(ctx, 300, 150, 40, '#fff3c4');
  for (let index = 0; index < 40; index += 1) {
    const twinkle = 0.5 + 0.5 * Math.sin(time * 2 + index);
    circle(ctx, (index * 137) % VIEW.width, (index * 61) % 260, 1.5 + twinkle, 'rgba(255,255,230,0.8)');
  }
  ctx.fillStyle = '#2b2445';
  hillBand(ctx, distance, 0.15, 480, 80, 700);
  for (let x = layerOffset(distance, 0.5, 150); x < VIEW.width + 150; x += 150) drawPine(ctx, x, GROUND_Y, '#1f3a34');
  drawFloor(ctx, distance, '#3f5a2a', '#2f4520', '#26381a');
}

function drawPine(ctx, x, baseY, color) {
  ctx.fillStyle = '#3a2416';
  ctx.fillRect(x - 6, baseY - 50, 12, 50);
  ctx.fillStyle = color;
  for (let tier = 0; tier < 3; tier += 1) {
    ctx.beginPath();
    ctx.moveTo(x - 60 + tier * 12, baseY - 40 - tier * 60);
    ctx.lineTo(x, baseY - 130 - tier * 60);
    ctx.lineTo(x + 60 - tier * 12, baseY - 40 - tier * 60);
    ctx.fill();
  }
}

function drawBarnDoorway(ctx, x) {
  ctx.fillStyle = '#a8322a';
  ctx.fillRect(x - 60, 0, 120, 330);
  ctx.fillStyle = '#f3ead8';
  ctx.fillRect(x - 60, 320, 120, 14);
  ctx.fillRect(x - 72, 0, 14, GROUND_Y);
  ctx.fillRect(x + 58, 0, 14, GROUND_Y);
  ctx.strokeStyle = '#f3ead8';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x - 58, 40);
  ctx.lineTo(x + 58, 300);
  ctx.moveTo(x + 58, 40);
  ctx.lineTo(x - 58, 300);
  ctx.stroke();
}

function drawKitchenDoorway(ctx, x) {
  ctx.fillStyle = '#f4e2bd';
  ctx.fillRect(x - 60, 0, 120, 300);
  ctx.fillStyle = '#5d2d1e';
  ctx.fillRect(x - 70, 290, 140, 16);
  ctx.fillRect(x - 70, 0, 16, GROUND_Y);
  ctx.fillRect(x + 54, 0, 16, GROUND_Y);
  fillRound(ctx, x - 50, 200, 100, 60, 8, '#fff5dc', '#5d2d1e', 4);
  ctx.font = '900 18px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#9a3b22';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KITCHEN', x, 230);
}

function drawBackDoor(ctx, x) {
  ctx.fillStyle = '#9a4f33';
  ctx.fillRect(x - 70, 0, 140, 280);
  ctx.fillStyle = '#5d2d1e';
  ctx.fillRect(x - 80, 270, 160, 16);
  ctx.fillRect(x - 80, 0, 16, GROUND_Y);
  ctx.fillRect(x + 64, 0, 16, GROUND_Y);
  // The door itself, swung wide open.
  ctx.fillStyle = '#3f7a3a';
  ctx.beginPath();
  ctx.moveTo(x + 64, 286);
  ctx.lineTo(x + 130, 270);
  ctx.lineTo(x + 130, GROUND_Y + 14);
  ctx.lineTo(x + 64, GROUND_Y);
  ctx.fill();
  fillRound(ctx, x - 64, 190, 128, 60, 10, '#3f9a4a', '#1f3a1c', 4);
  ctx.font = '900 26px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#fff8d8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FREEDOM', x, 221);
}

const BACKDROPS = { farmyard: drawFarmyard, barn: drawBarn, kitchen: drawKitchen, woods: drawWoods };
