import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AchievementsManager, ACHIEVEMENTS } from '../js/managers/AchievementsManager.js';

function freshManager() {
  const store = new Map();
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v),
  };
  return new AchievementsManager(storage);
}

test('achievement is not unlocked initially', () => {
  const mgr = freshManager();
  assert.equal(mgr.isUnlocked(ACHIEVEMENTS.FIRST_BLOOD.id), false);
});

test('unlock returns true the first time and marks it unlocked', () => {
  const mgr = freshManager();
  const first = mgr.unlock(ACHIEVEMENTS.FIRST_BLOOD.id);
  assert.equal(first, true);
  assert.equal(mgr.isUnlocked(ACHIEVEMENTS.FIRST_BLOOD.id), true);
});

test('unlocking an already-unlocked achievement returns false (no duplicate toast)', () => {
  const mgr = freshManager();
  mgr.unlock(ACHIEVEMENTS.UFO_HUNTER.id);
  const second = mgr.unlock(ACHIEVEMENTS.UFO_HUNTER.id);
  assert.equal(second, false);
});

test('unlocked achievements persist across manager instances sharing storage', () => {
  const store = new Map();
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v),
  };
  const mgrA = new AchievementsManager(storage);
  mgrA.unlock(ACHIEVEMENTS.SURVIVOR.id);
  const mgrB = new AchievementsManager(storage);
  assert.equal(mgrB.isUnlocked(ACHIEVEMENTS.SURVIVOR.id), true);
});
