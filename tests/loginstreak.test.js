import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LoginStreakManager } from '../js/managers/LoginStreakManager.js';

class MemoryStorage {
  constructor() {
    this._data = new Map();
  }
  getItem(key) {
    return this._data.has(key) ? this._data.get(key) : null;
  }
  setItem(key, value) {
    this._data.set(key, value);
  }
}

test('first-ever check-in rewards the player with a streak of 1', () => {
  const manager = new LoginStreakManager(new MemoryStorage());
  const result = manager.checkIn(new Date(2026, 0, 1));
  assert.equal(result.rewarded, true);
  assert.equal(result.streak, 1);
});

test('checking in again the same day does not re-reward', () => {
  const manager = new LoginStreakManager(new MemoryStorage());
  manager.checkIn(new Date(2026, 0, 1));
  const second = manager.checkIn(new Date(2026, 0, 1));
  assert.equal(second.rewarded, false);
});

test('checking in on the very next calendar day increases the streak', () => {
  const manager = new LoginStreakManager(new MemoryStorage());
  manager.checkIn(new Date(2026, 0, 1));
  const next = manager.checkIn(new Date(2026, 0, 2));
  assert.equal(next.rewarded, true);
  assert.equal(next.streak, 2);
});

test('skipping a day resets the streak back to 1', () => {
  const manager = new LoginStreakManager(new MemoryStorage());
  manager.checkIn(new Date(2026, 0, 1));
  manager.checkIn(new Date(2026, 0, 2));
  const afterGap = manager.checkIn(new Date(2026, 0, 5));
  assert.equal(afterGap.rewarded, true);
  assert.equal(afterGap.streak, 1);
});

test('streak state persists across separate manager instances sharing storage', () => {
  const storage = new MemoryStorage();
  const first = new LoginStreakManager(storage);
  first.checkIn(new Date(2026, 0, 1));
  first.checkIn(new Date(2026, 0, 2));

  const second = new LoginStreakManager(storage);
  const result = second.checkIn(new Date(2026, 0, 3));
  assert.equal(result.streak, 3);
});
