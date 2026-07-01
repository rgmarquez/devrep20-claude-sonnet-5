// Small math helpers shared across the game. Pure functions only (unit-testable).

export const TWO_PI = Math.PI * 2;

/** Normalize angle to [0, TWO_PI). */
export function normalizeAngle(angle) {
  let a = angle % TWO_PI;
  if (a < 0) a += TWO_PI;
  return a;
}

/** Returns a {x,y} unit-scaled vector pointing in `angle` radians (0 = up). */
export function vecFromAngle(angle, magnitude = 1) {
  return {
    x: Math.sin(angle) * magnitude,
    y: -Math.cos(angle) * magnitude,
  };
}

/** Wrap a scalar position into [0, max) with toroidal wraparound. */
export function wrapScalar(value, max) {
  if (max <= 0) return 0;
  let v = value % max;
  if (v < 0) v += max;
  return v;
}

/** Wraps a position object {x,y} in-place to stay within a width x height field. */
export function wrapPosition(pos, width, height) {
  pos.x = wrapScalar(pos.x, width);
  pos.y = wrapScalar(pos.y, height);
  return pos;
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function randRange(min, max) {
  return min + Math.random() * (max - min);
}

export function randInt(min, max) {
  return Math.floor(randRange(min, max + 1));
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/** Returns true when two circles (center + radius) overlap. */
export function circlesOverlap(a, b) {
  return distance(a, b) < a.radius + b.radius;
}
