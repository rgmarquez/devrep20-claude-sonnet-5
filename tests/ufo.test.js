import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Ufo } from '../js/entities/Ufo.js';

test('large UFO scores 200 and moves horizontally', () => {
  const ufo = new Ufo('LARGE', 0, 300, 800, 600);
  assert.equal(ufo.score, 200);
  assert.equal(ufo.vy, 0);
});

test('small UFO scores 1000 and is faster than large', () => {
  const large = new Ufo('LARGE', 0, 300, 800, 600);
  const small = new Ufo('SMALL', 0, 300, 800, 600);
  assert.equal(small.score, 1000);
  assert.ok(small.speed > large.speed);
});

test('small UFO aims toward the target position', () => {
  const ufo = new Ufo('SMALL', 0, 0, 800, 600);
  const target = { x: 0, y: 100 }; // directly "below" the UFO in screen space
  const angle = ufo.getFireAngle(target);
  // Angle should point roughly toward +y in game convention (angle ~ PI), allow spread.
  const diff = Math.abs(((angle - Math.PI + Math.PI) % (2 * Math.PI)) - Math.PI);
  assert.ok(diff < 0.2, `expected angle near PI, got ${angle}`);
});

test('large UFO fires in random directions, not aimed', () => {
  const ufo = new Ufo('LARGE', 0, 0, 800, 600);
  const angles = new Set();
  for (let i = 0; i < 20; i++) angles.add(ufo.getFireAngle({ x: 400, y: 300 }).toFixed(3));
  assert.ok(angles.size > 1, 'expected varied random fire angles for large UFO');
});

test('readyToFire becomes true once the fire interval elapses', () => {
  const ufo = new Ufo('LARGE', 0, 0, 800, 600);
  assert.equal(ufo.readyToFire(), false);
  ufo.update(ufo.fireIntervalMs / 1000 + 0.1, 800, 600);
  assert.equal(ufo.readyToFire(), true);
});
