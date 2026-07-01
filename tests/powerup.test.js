import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PowerUp, POWER_UP_TYPES } from '../js/entities/PowerUp.js';

test('power-up expires after its TTL elapses', () => {
  const p = new PowerUp(0, 0, POWER_UP_TYPES.SHIELD);
  assert.equal(p.isDead, false);
  p.update(p.ttl + 0.1, 800, 600);
  assert.equal(p.isDead, true);
});

test('power-up wraps around screen edges like other entities', () => {
  const p = new PowerUp(0, 0, POWER_UP_TYPES.MAGNET);
  p.vx = -100;
  p.vy = 0;
  p.update(1, 800, 600);
  assert.ok(p.x >= 0 && p.x < 800);
});

test('attractTo pulls the power-up toward the target position over time', () => {
  const p = new PowerUp(0, 0, POWER_UP_TYPES.RAPID_FIRE);
  p.vx = 0;
  p.vy = 0;
  const before = Math.hypot(p.x - 500, p.y - 500);
  p.attractTo({ x: 500, y: 500 }, 0.1);
  p.x += p.vx * 0.1;
  p.y += p.vy * 0.1;
  const after = Math.hypot(p.x - 500, p.y - 500);
  assert.ok(after < before, 'power-up should move closer to the attraction target');
});

test('randomType always returns one of the known power-up types', () => {
  const valid = new Set(Object.values(POWER_UP_TYPES));
  for (let i = 0; i < 30; i++) assert.ok(valid.has(PowerUp.randomType()));
});
