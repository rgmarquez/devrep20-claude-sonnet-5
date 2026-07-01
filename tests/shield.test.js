import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ShieldSystem } from '../js/systems/ShieldSystem.js';
import { CONFIG } from '../js/core/Constants.js';

test('shield starts fully charged, inactive, and not overheated', () => {
  const shield = new ShieldSystem();
  assert.equal(shield.energy, CONFIG.SHIELD_ENERGY_MAX);
  assert.equal(shield.active, false);
  assert.equal(shield.overheated, false);
});

test('holding the shield key activates it and drains energy over time', () => {
  const shield = new ShieldSystem();
  shield.update(1, true);
  assert.equal(shield.active, true);
  assert.ok(shield.energy < CONFIG.SHIELD_ENERGY_MAX);
});

test('releasing the shield key deactivates it and regenerates energy', () => {
  const shield = new ShieldSystem();
  shield.update(1, true);
  const drained = shield.energy;
  shield.update(1, false);
  assert.equal(shield.active, false);
  assert.ok(shield.energy > drained);
});

test('draining the meter to zero triggers overheat and forces the shield off', () => {
  const shield = new ShieldSystem();
  shield.update(10, true); // far longer than needed to fully drain
  assert.equal(shield.overheated, true);
  assert.equal(shield.active, false);
  assert.equal(shield.energy, 0);
});

test('while overheated, holding the key does nothing until the cooldown elapses', () => {
  const shield = new ShieldSystem();
  shield.update(10, true); // force overheat
  shield.update(0.1, true);
  assert.equal(shield.active, false, 'should stay locked out mid-cooldown');
  shield.update(CONFIG.SHIELD_OVERHEAT_COOLDOWN_S, true);
  assert.equal(shield.overheated, false, 'cooldown should have elapsed');
});

test('absorbHit only consumes energy and reports success while the shield is active', () => {
  const shield = new ShieldSystem();
  assert.equal(shield.absorbHit(), false, 'inactive shield cannot absorb a hit');
  shield.update(0.1, true);
  const before = shield.energy;
  const absorbed = shield.absorbHit();
  assert.equal(absorbed, true);
  assert.ok(shield.energy < before);
});

test('enough hits in a row drain the shield into overheat', () => {
  const shield = new ShieldSystem();
  shield.update(0.1, true);
  let hits = 0;
  while (shield.active && hits < 10) {
    shield.absorbHit();
    hits += 1;
  }
  assert.equal(shield.overheated, true);
});

test('energyFraction reflects current charge as a 0..1 ratio', () => {
  const shield = new ShieldSystem();
  assert.equal(shield.energyFraction, 1);
  shield.update(10, true);
  assert.equal(shield.energyFraction, 0);
});

test('reset restores full charge and clears active/overheated flags', () => {
  const shield = new ShieldSystem();
  shield.update(10, true);
  shield.reset();
  assert.equal(shield.energy, CONFIG.SHIELD_ENERGY_MAX);
  assert.equal(shield.active, false);
  assert.equal(shield.overheated, false);
});
