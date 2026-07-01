/**
 * Deterministic PRNG helpers for Feature 15 (Daily Challenge Seed). Pure and
 * dependency-free so the same local calendar day always yields the same
 * asteroid field for every player.
 */

/** Small, fast, seedable PRNG (mulberry32). Returns a function producing floats in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Returns the player's local date as a stable 'YYYY-MM-DD' key (changes at local midnight). */
export function getDailyDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Hashes a 'YYYY-MM-DD' key into a 32-bit integer seed for mulberry32. */
export function seedFromDateKey(dateKey) {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Runs `fn` with Math.random temporarily replaced by a seeded generator, so any
 * randRange()/Math.random() calls inside `fn` are fully deterministic. Always
 * restores the original Math.random afterward, even if `fn` throws.
 */
export function withSeededRandom(rng, fn) {
  const original = Math.random;
  Math.random = rng;
  try {
    return fn();
  } finally {
    Math.random = original;
  }
}
