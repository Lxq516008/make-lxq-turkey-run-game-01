// Builds the course: a seeded run of obstacle patterns, hiding spots and corn for each stage.
import { ESCAPE_M, GROUND_Y, STAGES } from './config.js';
import { makeEntity } from './hazards.js';

/**
 * Pattern pools per stage. Each pattern is a list of [offset in metres, kind, options] and the
 * length it takes up. Later entries in a pool are harder and only come in once the stage is
 * part-way through.
 */
const PATTERNS = {
  farmyard: [
    { len: 4, parts: [[0, 'fence']] },
    { len: 5, parts: [[0, 'mud'], [2.4, 'corn', { y: GROUND_Y - 150 }]] },
    { len: 5, parts: [[0, 'laundry']] },
    { len: 9, parts: [[0, 'fence'], [6.2, 'fence']] },
    { len: 7, parts: [[0, 'mud'], [5.6, 'fence']] },
    { len: 6, parts: [[0, 'wagon']] },
    { len: 11, parts: [[0, 'laundry'], [7.4, 'fence']] },
  ],
  barn: [
    { len: 4, parts: [[0, 'pitchfork']] },
    { len: 6, parts: [[0, 'barrel']] },
    { len: 6, parts: [[0, 'beam']] },
    { len: 10, parts: [[0, 'beam'], [7.6, 'pitchfork']] },
    { len: 11, parts: [[0, 'barrel'], [9, 'barrel']] },
    { len: 7, parts: [[0, 'wagon']] },
    { len: 12, parts: [[0, 'pitchfork'], [4.6, 'beam'], [10.2, 'fence']] },
  ],
  kitchen: [
    { len: 6, parts: [[0, 'oven']] },
    { len: 4, parts: [[0, 'pot']] },
    { len: 6, parts: [[0, 'shelf']] },
    { len: 6, parts: [[0, 'rollingPin']] },
    { len: 5, parts: [[0, 'dropKnife']] },
    { len: 13, parts: [[0, 'oven', { phase: 0 }], [6.8, 'oven', { phase: 1.1 }]] },
    { len: 9, parts: [[0, 'dropKnife'], [5.5, 'pot']] },
    { len: 12, parts: [[0, 'shelf'], [7.6, 'dropKnife']] },
  ],
};

const HIDE_KIND = { farmyard: 'haystack', barn: 'hayloft', kitchen: 'pantry' };

/** Metres between hiding spots, roughly. */
const HIDE_EVERY = 125;

/** Build the whole course for one run from a seeded random source. */
export function buildCourse(random) {
  const entities = [];
  let cursor = 34;
  let nextHide = 70;
  let nextPie = 300 + random.range(0, 120);

  while (cursor < ESCAPE_M - 26) {
    const stage = stageAt(cursor);
    const progress = (cursor - stage.from) / (stage.to - stage.from);

    if (cursor >= nextHide && cursor < ESCAPE_M - 60) {
      entities.push(makeEntity(HIDE_KIND[stage.id], cursor));
      addCornRow(entities, cursor + 0.5, 3, GROUND_Y - 120);
      cursor += 9;
      nextHide += HIDE_EVERY + random.range(-15, 15);
      continue;
    }

    const pool = PATTERNS[stage.id];
    const unlocked = Math.max(3, Math.ceil(pool.length * Math.min(1, 0.45 + progress * 0.8)));
    const pattern = pool[Math.floor(random() * unlocked)];
    for (const [offset, kind, options] of pattern.parts) {
      const phase = options?.phase ?? random.range(0, 3);
      entities.push(makeEntity(kind, cursor + offset, { ...options, phase }));
    }

    // A reward over most obstacles, so jumping well pays.
    // Under a hanging obstacle the corn lies low, so ducking pays instead.
    const hangs = pattern.parts.some(([, kind]) => kind === 'laundry' || kind === 'beam' || kind === 'shelf');
    if (hangs) addCornRow(entities, cursor + 0.6, 3, GROUND_Y - 30);
    else if (random.chance(0.55)) addCornArc(entities, cursor - 1.2, pattern.len + 1.5);

    const breather = stage.speed * (1.15 - progress * 0.35) + random.range(0, 5);
    cursor += pattern.len + breather;

    if (random.chance(0.35)) {
      addCornRow(entities, cursor - breather * 0.7, 4, GROUND_Y - 34 - random.pick([0, 0, 70]));
    }
    if (random.chance(0.06)) entities.push(makeEntity('golden', cursor - breather / 2, { y: GROUND_Y - 190 }));
    if (cursor > nextPie) {
      entities.push(makeEntity('pie', cursor - breather / 2, { y: GROUND_Y - 140 }));
      nextPie += 420 + random.range(0, 160);
    }
  }
  entities.sort((a, b) => a.x - b.x);
  return entities;
}

function addCornRow(entities, x, count, y) {
  for (let index = 0; index < count; index += 1) entities.push(makeEntity('corn', x + index * 1.3, { y }));
}

function addCornArc(entities, x, span) {
  const count = 5;
  for (let index = 0; index < count; index += 1) {
    const t = index / (count - 1);
    const lift = Math.sin(t * Math.PI) * 150;
    entities.push(makeEntity('corn', x + t * span, { y: GROUND_Y - 60 - lift }));
  }
}

/** The stage a distance falls in (the last stage past the end). */
export function stageAt(distance) {
  for (const stage of STAGES) if (distance < stage.to) return stage;
  return STAGES[STAGES.length - 1];
}

/** Index of the stage a distance falls in. */
export function stageIndexAt(distance) {
  return STAGES.indexOf(stageAt(distance));
}
