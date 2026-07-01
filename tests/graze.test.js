import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GrazeSystem } from '../js/systems/GrazeSystem.js';

test('a hazard just outside hit range triggers a graze', () => {
  const graze = new GrazeSystem(16);
  const ship = { x: 0, y: 0, radius: 10 };
  const hazard = { x: 24, y: 0, radius: 10 }; // hitRadius=20, distance=24 -> within graze margin
  const result = graze.detect(ship, [hazard]);
  assert.equal(result.length, 1);
  assert.equal(result[0], hazard);
});

test('a hazard far away does not trigger a graze', () => {
  const graze = new GrazeSystem(16);
  const ship = { x: 0, y: 0, radius: 10 };
  const hazard = { x: 500, y: 0, radius: 10 };
  assert.equal(graze.detect(ship, [hazard]).length, 0);
});

test('an overlapping (actual hit) hazard does not count as a graze', () => {
  const graze = new GrazeSystem(16);
  const ship = { x: 0, y: 0, radius: 10 };
  const hazard = { x: 15, y: 0, radius: 10 }; // distance 15 < hitRadius 20 -> collision, not graze
  assert.equal(graze.detect(ship, [hazard]).length, 0);
});

test('the same hazard instance only grazes once, even across repeated calls', () => {
  const graze = new GrazeSystem(16);
  const ship = { x: 0, y: 0, radius: 10 };
  const hazard = { x: 24, y: 0, radius: 10 };
  assert.equal(graze.detect(ship, [hazard]).length, 1);
  assert.equal(graze.detect(ship, [hazard]).length, 0);
});
