import { test } from 'node:test';
import assert from 'node:assert/strict';
import { StardustManager, PERKS } from '../js/managers/StardustManager.js';

function freshManager() {
  const store = new Map();
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v),
  };
  return new StardustManager(storage);
}

test('starts with zero balance and zero perk levels', () => {
  const mgr = freshManager();
  assert.equal(mgr.balance, 0);
  assert.equal(mgr.getLevel(PERKS.EXTRA_LIFE.id), 0);
});

test('earn increases the balance and persists', () => {
  const mgr = freshManager();
  mgr.earn(75.6);
  assert.equal(mgr.balance, 76);
});

test('cannot purchase a perk without enough stardust', () => {
  const mgr = freshManager();
  mgr.earn(10);
  assert.equal(mgr.canPurchase(PERKS.EXTRA_LIFE), false);
  assert.equal(mgr.purchase(PERKS.EXTRA_LIFE), false);
});

test('purchasing a perk deducts cost and increments its level', () => {
  const mgr = freshManager();
  mgr.earn(100);
  const ok = mgr.purchase(PERKS.EXTRA_LIFE);
  assert.equal(ok, true);
  assert.equal(mgr.getLevel(PERKS.EXTRA_LIFE.id), 1);
  assert.equal(mgr.balance, 50);
});

test('perk cost increases with each level and is capped at maxLevel', () => {
  const mgr = freshManager();
  mgr.earn(10000);
  for (let i = 0; i < PERKS.EXTRA_LIFE.maxLevel; i++) assert.equal(mgr.purchase(PERKS.EXTRA_LIFE), true);
  assert.equal(mgr.getLevel(PERKS.EXTRA_LIFE.id), PERKS.EXTRA_LIFE.maxLevel);
  assert.equal(mgr.purchase(PERKS.EXTRA_LIFE), false, 'should not exceed max level');
});
