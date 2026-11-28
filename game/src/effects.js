// Juice: feather puffs, dust, sparks, floating score text, screen shake and flashes.

export function createEffects() {
  return { particles: [], popups: [], shake: 0, flash: 0, flashColor: '#fff', banner: null };
}

export function stepEffects(fx, dt) {
  for (const p of fx.particles) {
    p.life -= dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.spin * dt;
  }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  for (const popup of fx.popups) {
    popup.life -= dt;
    popup.y -= 46 * dt;
  }
  fx.popups = fx.popups.filter((popup) => popup.life > 0);
  fx.shake = Math.max(0, fx.shake - dt * 2.4);
  fx.flash = Math.max(0, fx.flash - dt * 2.2);
  if (fx.banner) {
    fx.banner.life -= dt;
    if (fx.banner.life <= 0) fx.banner = null;
  }
}

/** Puff of feathers, in screen pixels, for hits and grabs. */
export function featherBurst(fx, x, y, count, random) {
  const colors = ['#7a4a2a', '#b5672e', '#e3a548', '#5b3420', '#f2d6a0'];
  for (let index = 0; index < count; index += 1) {
    fx.particles.push({
      kind: 'feather', x, y,
      vx: random.range(-260, 160), vy: random.range(-380, -80),
      gravity: 420, life: random.range(0.8, 1.5), maxLife: 1.5,
      rot: random.range(0, 6), spin: random.range(-6, 6),
      color: random.pick(colors), size: random.range(8, 15),
    });
  }
}

/** Little puffs of dust behind running feet or on landing. */
export function dustPuff(fx, x, y, count, random, color = 'rgba(214,180,130,0.8)') {
  for (let index = 0; index < count; index += 1) {
    fx.particles.push({
      kind: 'dust', x: x + random.range(-8, 8), y,
      vx: random.range(-140, -30), vy: random.range(-90, -20),
      gravity: 120, life: random.range(0.3, 0.6), maxLife: 0.6,
      rot: 0, spin: 0, color, size: random.range(5, 11),
    });
  }
}

/** Golden sparkles when corn is gobbled. */
export function sparkle(fx, x, y, random, color = '#ffd84a') {
  for (let index = 0; index < 7; index += 1) {
    const angle = random.range(0, Math.PI * 2);
    const speed = random.range(80, 220);
    fx.particles.push({
      kind: 'spark', x, y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      gravity: 200, life: random.range(0.25, 0.5), maxLife: 0.5,
      rot: 0, spin: 0, color, size: random.range(3, 6),
    });
  }
}

/** Flames licking out of a blasting oven. */
export function emberPuff(fx, x, y, random) {
  fx.particles.push({
    kind: 'ember', x: x + random.range(0, 140), y: y - random.range(0, 40),
    vx: random.range(-60, 60), vy: random.range(-160, -60),
    gravity: -60, life: random.range(0.3, 0.6), maxLife: 0.6,
    rot: 0, spin: 0, color: random.pick(['#ffb02e', '#ff6a1a', '#ffe27a']), size: random.range(4, 9),
  });
}

export function popup(fx, x, y, text, color = '#fff6d8', size = 26) {
  fx.popups.push({ x, y, text, color, size, life: 1.1 });
}

export function shake(fx, amount) {
  fx.shake = Math.max(fx.shake, amount);
}

export function flash(fx, color, amount = 0.6) {
  fx.flash = amount;
  fx.flashColor = color;
}

export function showBanner(fx, title, subtitle) {
  fx.banner = { title, subtitle, life: 2.6, maxLife: 2.6 };
}
