import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wrapScalar, wrapPosition, vecFromAngle, distance, circlesOverlap, clamp, normalizeAngle } from '../js/utils/math.js';

test('wrapScalar wraps values above and below range', () => {
  assert.equal(wrapScalar(105, 100), 5);
  assert.equal(wrapScalar(-5, 100), 95);
  assert.equal(wrapScalar(50, 100), 50);
});

test('wrapPosition mutates and wraps both axes', () => {
  const pos = { x: 810, y: -10 };
  wrapPosition(pos, 800, 600);
  assert.equal(pos.x, 10);
  assert.equal(pos.y, 590);
});

test('vecFromAngle: angle 0 points straight up (negative y)', () => {
  const v = vecFromAngle(0, 10);
  assert.ok(Math.abs(v.x) < 1e-9);
  assert.equal(v.y, -10);
});

test('vecFromAngle: angle PI/2 points right (positive x)', () => {
  const v = vecFromAngle(Math.PI / 2, 5);
  assert.ok(Math.abs(v.x - 5) < 1e-9);
  assert.ok(Math.abs(v.y) < 1e-9);
});

test('distance computes euclidean distance', () => {
  assert.equal(distance({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
});

test('circlesOverlap true when circles intersect, false when apart', () => {
  assert.equal(circlesOverlap({ x: 0, y: 0, radius: 5 }, { x: 6, y: 0, radius: 5 }), true);
  assert.equal(circlesOverlap({ x: 0, y: 0, radius: 5 }, { x: 20, y: 0, radius: 5 }), false);
});

test('clamp bounds a value', () => {
  assert.equal(clamp(15, 0, 10), 10);
  assert.equal(clamp(-5, 0, 10), 0);
  assert.equal(clamp(5, 0, 10), 5);
});

test('normalizeAngle keeps angle within [0, 2PI)', () => {
  const a = normalizeAngle(-Math.PI / 2);
  assert.ok(a >= 0 && a < Math.PI * 2);
});
