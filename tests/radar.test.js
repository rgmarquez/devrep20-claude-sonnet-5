import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeThreatBlips } from '../js/utils/radar.js';

test('returns no blips when there is no ship', () => {
  const blips = computeThreatBlips({ ship: null, asteroids: [], ufo: null, width: 800, height: 600 });
  assert.deepEqual(blips, []);
});

test('returns no blips when there are no ufos or large asteroids', () => {
  const ship = { x: 400, y: 300 };
  const blips = computeThreatBlips({ ship, asteroids: [{ x: 0, y: 0, sizeKey: 'SMALL' }], ufo: null, width: 800, height: 600 });
  assert.deepEqual(blips, []);
});

test('produces a ufo blip pointing toward the ufo from the ship', () => {
  const ship = { x: 400, y: 300 };
  const ufo = { x: 400, y: 100, sizeKey: 'LARGE' }; // directly "north" of ship (negative y)
  const blips = computeThreatBlips({ ship, asteroids: [], ufo, width: 800, height: 600 });
  assert.equal(blips.length, 1);
  assert.equal(blips[0].type, 'ufo');
  assert.ok(blips[0].distance > 0 && blips[0].distance <= 1);
});

test('produces an asteroid blip only for the nearest LARGE asteroid', () => {
  const ship = { x: 0, y: 0 };
  const near = { x: 50, y: 0, sizeKey: 'LARGE' };
  const far = { x: 500, y: 0, sizeKey: 'LARGE' };
  const small = { x: 5, y: 0, sizeKey: 'SMALL' }; // closer, but not LARGE, must be ignored
  const blips = computeThreatBlips({ ship, asteroids: [far, near, small], ufo: null, width: 800, height: 600 });
  assert.equal(blips.length, 1);
  assert.equal(blips[0].type, 'asteroid');
  // Should point toward `near` (angle 0, since near is directly on +x axis) not `far`.
  assert.ok(Math.abs(blips[0].angle) < 0.01);
});

test('distance is clamped to a maximum of 1 for far-away threats', () => {
  const ship = { x: 0, y: 0 };
  const ufo = { x: 100000, y: 0, sizeKey: 'SMALL' };
  const blips = computeThreatBlips({ ship, asteroids: [], ufo, width: 800, height: 600 });
  assert.equal(blips[0].distance, 1);
});

test('both a ufo and a large asteroid can appear simultaneously', () => {
  const ship = { x: 0, y: 0 };
  const ufo = { x: 100, y: 0, sizeKey: 'SMALL' };
  const asteroid = { x: -100, y: 0, sizeKey: 'LARGE' };
  const blips = computeThreatBlips({ ship, asteroids: [asteroid], ufo, width: 800, height: 600 });
  const types = blips.map((b) => b.type).sort();
  assert.deepEqual(types, ['asteroid', 'ufo']);
});
