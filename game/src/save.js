// Best score, best stars, escapes and the furthest stage reached, kept in the browser.

const KEY = 'gobble-getaway-save-v1';
const EMPTY = { best: 0, stars: 0, escapes: 0, reached: 0 };

export function loadSave(enabled = true) {
  if (!enabled) return { ...EMPTY };
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : { ...EMPTY };
  } catch {
    return { ...EMPTY };
  }
}

/** Fold a finished run into the save; returns true when it set a new best score. */
export function recordRun(save, { score, stars, escaped, stageReached }, enabled = true) {
  const newBest = score > save.best;
  save.best = Math.max(save.best, score);
  save.stars = Math.max(save.stars, stars);
  save.escapes += escaped ? 1 : 0;
  save.reached = Math.max(save.reached, stageReached);
  if (enabled) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(save));
    } catch {
      // Storage can be off (private windows); the run still counts on screen.
    }
  }
  return newBest;
}
