import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Ufo } from '../js/entities/Ufo.js';
import { CONFIG } from '../js/core/Constants.js';

test('boss UFO has multiple hit points and a big score payout', () => {
  const boss = new Ufo('BOSS', 0, 0, 800, 600);
  assert.equal(boss.hitPoints, CONFIG.UFO_BOSS.hitPoints);
  assert.equal(boss.score, CONFIG.UFO_BOSS.score);
});

test('takeHit decrements hit points and reports destruction only once depleted', () => {
  const boss = new Ufo('BOSS', 0, 0, 800, 600);
  for (let i = 0; i < boss.maxHitPoints - 1; i++) {
    assert.equal(boss.takeHit(), false, 'should survive until the last hit');
  }
  assert.equal(boss.takeHit(), true, 'should be destroyed on the final hit');
});

test('regular UFOs (LARGE/SMALL) are destroyed by a single hit', () => {
  const large = new Ufo('LARGE', 0, 0, 800, 600);
  assert.equal(large.hitPoints, 1);
  assert.equal(large.takeHit(), true);
});

test('boss fires a 3-way spread instead of a single shot', () => {
  const boss = new Ufo('BOSS', 0, 0, 800, 600);
  const angles = boss.getFireAngles({ x: 100, y: 100 });
  assert.equal(angles.length, 3);
});

test('regular UFOs fire a single angle', () => {
  const large = new Ufo('LARGE', 0, 0, 800, 600);
  assert.equal(large.getFireAngles(null).length, 1);
});
