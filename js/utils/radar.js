/**
 * Pure helpers for Feature 20 (Threat Radar HUD): computes blips relative to the
 * ship for the nearest UFO and nearest large asteroid, normalized so the
 * RenderingSystem can plot them on a small fixed-size radar circle.
 */

/** Returns [] or up to two blips: { type: 'ufo'|'asteroid', angle, distance (0..1), sizeKey }. */
export function computeThreatBlips({ ship, asteroids, ufo, width, height }) {
  if (!ship) return [];
  const blips = [];
  const maxDist = Math.hypot(width, height) / 2;

  if (ufo) {
    const dx = ufo.x - ship.x;
    const dy = ufo.y - ship.y;
    blips.push({
      type: 'ufo',
      angle: Math.atan2(dy, dx),
      distance: Math.min(1, Math.hypot(dx, dy) / maxDist),
      sizeKey: ufo.sizeKey,
    });
  }

  const largeAsteroids = asteroids.filter((a) => a.sizeKey === 'LARGE');
  if (largeAsteroids.length > 0) {
    let nearest = largeAsteroids[0];
    let nearestDist = Math.hypot(nearest.x - ship.x, nearest.y - ship.y);
    for (let i = 1; i < largeAsteroids.length; i++) {
      const a = largeAsteroids[i];
      const d = Math.hypot(a.x - ship.x, a.y - ship.y);
      if (d < nearestDist) {
        nearest = a;
        nearestDist = d;
      }
    }
    const dx = nearest.x - ship.x;
    const dy = nearest.y - ship.y;
    blips.push({
      type: 'asteroid',
      angle: Math.atan2(dy, dx),
      distance: Math.min(1, nearestDist / maxDist),
    });
  }

  return blips;
}
