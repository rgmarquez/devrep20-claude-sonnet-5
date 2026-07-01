import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeDangerLevel, pulseIntervalMs } from '../js/utils/danger.js';

test('danger is zero with no asteroids, no ship, no ufo', () => {
  const level = computeDangerLevel({ ship: null, asteroids: [], ufo: null, width: 800, height: 600 });
  assert.equal(level, 0);
});

test('danger increases with more asteroids on screen', () => {
  const few = computeDangerLevel({ ship: null, asteroids: [{ x: 0, y: 0 }], ufo: null, width: 800, height: 600 });
  const many = computeDangerLevel({
    ship: null,
    asteroids: Array.from({ length: 16 }, () => ({ x: 0, y: 0 })),
    ufo: null,
    width: 800,
    height: 600,
  });
  assert.ok(many > few);
});

test('danger increases as the nearest asteroid gets closer to the ship', () => {
  const ship = { x: 400, y: 300 };
  const far = computeDangerLevel({ ship, asteroids: [{ x: 0, y: 0 }], ufo: null, width: 800, height: 600 });
  const near = computeDangerLevel({ ship, asteroids: [{ x: 410, y: 300 }], ufo: null, width: 800, height: 600 });
  assert.ok(near > far);
});

test('a boss ufo raises danger more than a large ufo', () => {
  const base = { ship: null, asteroids: [], width: 800, height: 600 };
  const large = computeDangerLevel({ ...base, ufo: { sizeKey: 'LARGE' } });
  const boss = computeDangerLevel({ ...base, ufo: { sizeKey: 'BOSS' } });
  assert.ok(boss > large);
});

test('danger level is always clamped to [0, 1]', () => {
  const ship = { x: 0, y: 0 };
  const asteroids = Array.from({ length: 50 }, () => ({ x: 0, y: 0 }));
  const level = computeDangerLevel({ ship, asteroids, ufo: { sizeKey: 'BOSS' }, width: 800, height: 600 });
  assert.ok(level >= 0 && level <= 1);
});

test('pulseIntervalMs shrinks as danger rises (faster tempo = more danger)', () => {
  const calm = pulseIntervalMs(0);
  const tense = pulseIntervalMs(1);
  assert.ok(tense < calm);
});

test('pulseIntervalMs clamps out-of-range intensity inputs', () => {
  assert.equal(pulseIntervalMs(-5), pulseIntervalMs(0));
  assert.equal(pulseIntervalMs(5), pulseIntervalMs(1));
});
