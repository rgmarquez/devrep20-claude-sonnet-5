/**
 * Pure helpers for Feature 13 (Dynamic Adaptive Music): compute an on-screen
 * "danger" level (0..1) from game state, and map it to a pulse tempo. Kept
 * free of Web Audio / rendering so it can be unit tested in isolation.
 */

/** Returns a 0..1 danger score from asteroid density, ship proximity, and UFO presence. */
export function computeDangerLevel({ ship, asteroids, ufo, width, height }) {
  const diag = Math.hypot(width, height) || 1;
  let level = 0;

  level += Math.min(asteroids.length / 16, 1) * 0.45;

  if (ship && asteroids.length) {
    let minDist = Infinity;
    for (const a of asteroids) {
      const d = Math.hypot(a.x - ship.x, a.y - ship.y);
      if (d < minDist) minDist = d;
    }
    const proximity = 1 - Math.min(minDist / (diag * 0.5), 1);
    level += proximity * 0.35;
  }

  if (ufo) {
    level += ufo.sizeKey === 'BOSS' ? 0.35 : ufo.sizeKey === 'SMALL' ? 0.25 : 0.15;
  }

  return Math.max(0, Math.min(1, level));
}

/** Maps a 0..1 danger level to a pulse interval in ms (faster tempo = higher danger). */
export function pulseIntervalMs(intensity) {
  const MIN_MS = 220;
  const MAX_MS = 900;
  const clamped = Math.max(0, Math.min(1, intensity));
  return MAX_MS - (MAX_MS - MIN_MS) * clamped;
}
