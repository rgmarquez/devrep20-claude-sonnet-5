import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ComboSystem } from '../js/systems/ComboSystem.js';
import { CONFIG } from '../js/core/Constants.js';

test('combo starts at multiplier x1', () => {
  const combo = new ComboSystem();
  assert.equal(combo.multiplier, 1);
});

test('each registered kill within the window increases the multiplier', () => {
  const combo = new ComboSystem();
  combo.registerKill();
  assert.equal(combo.multiplier, 2);
  combo.registerKill();
  assert.equal(combo.multiplier, 3);
});

test('multiplier is capped at COMBO_MAX_MULTIPLIER', () => {
  const combo = new ComboSystem();
  for (let i = 0; i < 50; i++) combo.registerKill();
  assert.equal(combo.multiplier, CONFIG.COMBO_MAX_MULTIPLIER);
});

test('chain drops back to x1 once the window elapses without a kill', () => {
  const combo = new ComboSystem();
  combo.registerKill();
  combo.registerKill();
  assert.equal(combo.multiplier, 3);
  combo.update(CONFIG.COMBO_WINDOW_S + 0.01);
  assert.equal(combo.multiplier, 1);
});

test('a fresh kill just before the window closes keeps the chain alive', () => {
  const combo = new ComboSystem();
  combo.registerKill();
  combo.update(CONFIG.COMBO_WINDOW_S - 0.05);
  assert.equal(combo.multiplier, 2, 'chain should not have expired yet');
  combo.registerKill();
  combo.update(CONFIG.COMBO_WINDOW_S - 0.05);
  assert.equal(combo.multiplier, 3, 'second kill should extend the chain');
});
