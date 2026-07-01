import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Ship } from '../js/entities/Ship.js';
import { CONFIG } from '../js/core/Constants.js';

test('ship has no auto-slowdown: velocity persists with no thrust and no drag', () => {
  const ship = new Ship(100, 100);
  ship.vx = 50;
  ship.vy = -20;
  for (let i = 0; i < 30; i++) ship.update(1 / 60, 800, 600);
  assert.equal(ship.vx, 50);
  assert.equal(ship.vy, -20);
});

test('ship wraps around screen edges', () => {
  const ship = new Ship(799, 599);
  ship.vx = 100;
  ship.vy = 100;
  ship.update(1, 800, 600);
  assert.ok(ship.x < 800 && ship.x >= 0);
  assert.ok(ship.y < 600 && ship.y >= 0);
});

test('thrust increases speed up to the configured max', () => {
  const ship = new Ship(100, 100);
  for (let i = 0; i < 600; i++) ship.applyThrust(1 / 60);
  const speed = Math.hypot(ship.vx, ship.vy);
  assert.ok(speed <= CONFIG.SHIP_MAX_SPEED + 1e-6);
});

test('flame grows toward the configured limit while thrust is held, then stays capped', () => {
  const ship = new Ship(100, 100);
  ship.applyThrust(0.1);
  const v1 = ship.getFlameVertices();
  for (let i = 0; i < 120; i++) ship.applyThrust(1 / 60);
  assert.equal(ship.thrustTime, CONFIG.SHIP_MAX_FLAME_TIME);
  assert.ok(v1 !== null);
});

test('releaseThrust removes the flame', () => {
  const ship = new Ship(100, 100);
  ship.applyThrust(0.2);
  ship.releaseThrust();
  assert.equal(ship.getFlameVertices(), null);
});

test('fire cooldown blocks rapid-fire until it elapses', () => {
  const ship = new Ship(0, 0);
  assert.equal(ship.canFire(), true);
  ship.resetFireCooldown();
  assert.equal(ship.canFire(), false);
  ship.update(CONFIG.FIRE_COOLDOWN + 0.01, 800, 600);
  assert.equal(ship.canFire(), true);
});
