// Small drawing helpers shared by every painter: rounded boxes, ellipses, outlined text.

export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function fillRound(ctx, x, y, w, h, r, fill, stroke, lineWidth = 3) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

export function ellipse(ctx, x, y, rx, ry, fill, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rotation, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function circle(ctx, x, y, r, fill) {
  ellipse(ctx, x, y, r, r, fill);
}

/** Chunky outlined text, the game's lettering. */
export function bigText(ctx, text, x, y, { size = 40, fill = '#fff', stroke = '#3a1d10', align = 'center', weight = 900, line = 0 } = {}) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Verdana", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = line || Math.max(3, size / 6);
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

/** Plain text for body copy. */
export function smallText(ctx, text, x, y, { size = 18, fill = '#3a1d10', align = 'left', weight = 700 } = {}) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Verdana", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

/** A comic speech bubble with a tail pointing down to (tailX, tailY). */
export function speechBubble(ctx, text, centerX, bottomY, tailX, tailY, { fill = '#fffaf0', ink = '#3a1d10', size = 18 } = {}) {
  ctx.font = `800 ${size}px "Trebuchet MS", "Verdana", sans-serif`;
  const width = ctx.measureText(text).width + 26;
  const height = size + 18;
  const left = Math.max(8, Math.min(1272 - width, centerX - width / 2));
  const top = bottomY - height;
  ctx.beginPath();
  ctx.moveTo(Math.max(left + 14, Math.min(left + width - 14, tailX)) - 9, bottomY - 2);
  ctx.lineTo(tailX, tailY);
  ctx.lineTo(Math.max(left + 14, Math.min(left + width - 14, tailX)) + 9, bottomY - 2);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = ink;
  ctx.stroke();
  fillRound(ctx, left, top, width, height, 14, fill, ink, 3);
  smallText(ctx, text, left + width / 2, top + height / 2 + 1, { size, fill: ink, align: 'center', weight: 800 });
}

/** A vertical gradient filling a rectangle. */
export function verticalGradient(ctx, x, y, w, h, stops) {
  const gradient = ctx.createLinearGradient(0, y, 0, y + h);
  stops.forEach(([at, color]) => gradient.addColorStop(at, color));
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, w, h);
}
