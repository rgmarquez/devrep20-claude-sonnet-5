import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Asteroid } from '../js/entities/Asteroid.js';

test('large asteroid splits into two medium asteroids', () => {
  const large = new Asteroid(100, 100, 'LARGE');
  const children = Asteroid.split(large);
  assert.equal(children.length, 2);
  children.forEach((c) => assert.equal(c.sizeKey, 'MEDIUM'));
});

test('medium asteroid splits into two small asteroids', () => {
  const medium = new Asteroid(100, 100, 'MEDIUM');
  const children = Asteroid.split(medium);
  assert.equal(children.length, 2);
  children.forEach((c) => assert.equal(c.sizeKey, 'SMALL'));
});

test('small asteroid does not split further (real destruction, not a cheat no-op)', () => {
  const small = new Asteroid(100, 100, 'SMALL');
  const children = Asteroid.split(small);
  assert.equal(children.length, 0);
});

test('children spawn at the parent position', () => {
  const large = new Asteroid(250, 300, 'LARGE');
  const children = Asteroid.split(large);
  children.forEach((c) => {
    assert.equal(c.x, 250);
    assert.equal(c.y, 300);
  });
});

test('asteroid wraps around screen edges when it drifts off-field', () => {
  const a = new Asteroid(0, 0, 'LARGE');
  a.vx = -500;
  a.vy = 0;
  a.update(1, 800, 600);
  assert.ok(a.x >= 0 && a.x < 800, `expected wrapped x within field, got ${a.x}`);
});

test('randomEdgeSpawn places asteroid on the field boundary', () => {
  const a = Asteroid.randomEdgeSpawn('LARGE', 800, 600);
  const onEdge = a.x === 0 || a.x === 800 || a.y === 0 || a.y === 600;
  assert.ok(onEdge);
});
