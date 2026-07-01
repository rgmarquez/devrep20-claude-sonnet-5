import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ShakeSystem } from '../js/systems/ShakeSystem.js';
import { CONFIG } from '../js/core/Constants.js';

test('no shake offset when idle', () => {
  const s = new ShakeSystem();
  const offset = s.getOffset();
  assert.equal(offset.x, 0);
  assert.equal(offset.y, 0);
});

test('trigger produces a bounded offset while active', () => {
  const s = new ShakeSystem();
  s.trigger(10);
  const offset = s.getOffset();
  assert.ok(Math.abs(offset.x) <= 10);
  assert.ok(Math.abs(offset.y) <= 10);
});

test('shake decays to zero after its duration elapses', () => {
  const s = new ShakeSystem();
  s.trigger(10);
  s.update(CONFIG.SHAKE_DURATION_S + 0.01);
  const offset = s.getOffset();
  assert.equal(offset.x, 0);
  assert.equal(offset.y, 0);
});

test('a stronger trigger while already shaking keeps the larger magnitude', () => {
  const s = new ShakeSystem();
  s.trigger(5);
  s.trigger(20);
  assert.equal(s.magnitude, 20);
});

test('flash alpha fades out over FLASH_DURATION_S', () => {
  const s = new ShakeSystem();
  s.trigger(10);
  assert.ok(s.flashAlpha > 0);
  s.update(CONFIG.FLASH_DURATION_S + 0.01);
  assert.equal(s.flashAlpha, 0);
});
