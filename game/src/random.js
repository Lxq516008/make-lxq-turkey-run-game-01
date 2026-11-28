// A small seeded random source, so a run (and every screenshot scene) can be replayed exactly.

/** Returns a function giving numbers in [0, 1) from a 32-bit seed (mulberry32). */
export function makeRandom(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (low, high) => low + (high - low) * next();
  next.pick = (list) => list[Math.floor(next() * list.length) % list.length];
  next.chance = (p) => next() < p;
  return next;
}

/** A fresh seed for an ordinary run, taken from the clock. */
export function clockSeed() {
  return (Date.now() ^ 0x5eed) >>> 0;
}
