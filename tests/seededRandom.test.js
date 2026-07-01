import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32, getDailyDateKey, seedFromDateKey, withSeededRandom } from '../js/utils/seededRandom.js';

test('mulberry32 is deterministic: same seed produces the same sequence', () => {
  const a = mulberry32(12345);
  const b = mulberry32(12345);
  const seqA = [a(), a(), a()];
  const seqB = [b(), b(), b()];
  assert.deepEqual(seqA, seqB);
});

test('mulberry32 produces different sequences for different seeds', () => {
  const a = mulberry32(1)();
  const b = mulberry32(2)();
  assert.notEqual(a, b);
});

test('mulberry32 output stays within [0, 1)', () => {
  const rng = mulberry32(999);
  for (let i = 0; i < 50; i++) {
    const v = rng();
    assert.ok(v >= 0 && v < 1);
  }
});

test('getDailyDateKey formats a fixed date as YYYY-MM-DD', () => {
  const key = getDailyDateKey(new Date(2026, 0, 5)); // Jan 5 2026, local time
  assert.equal(key, '2026-01-05');
});

test('seedFromDateKey is stable for the same key and differs across days', () => {
  const seedToday = seedFromDateKey('2026-07-01');
  const seedAgain = seedFromDateKey('2026-07-01');
  const seedTomorrow = seedFromDateKey('2026-07-02');
  assert.equal(seedToday, seedAgain);
  assert.notEqual(seedToday, seedTomorrow);
});

test('withSeededRandom swaps Math.random during fn and restores it afterward', () => {
  const original = Math.random;
  const rng = mulberry32(42);
  const observed = withSeededRandom(rng, () => Math.random());
  assert.equal(Math.random, original, 'Math.random must be restored after withSeededRandom');
  assert.equal(observed, mulberry32(42)());
});

test('withSeededRandom restores Math.random even if fn throws', () => {
  const original = Math.random;
  assert.throws(() => {
    withSeededRandom(mulberry32(1), () => {
      throw new Error('boom');
    });
  });
  assert.equal(Math.random, original);
});
