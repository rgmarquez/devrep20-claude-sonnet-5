import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHIP_SKINS, getUnlockedSkins, getSkinById } from '../js/entities/ShipSkins.js';

function fakeContext({ topScore = 0, ufoHunter = false, achievementCount = 0 } = {}) {
  return {
    leaderboard: { getTop: () => (topScore > 0 ? [{ score: topScore }] : []) },
    achievements: {
      isUnlocked: (id) => (id === 'UFO_HUNTER' ? ufoHunter : false),
      unlocked: new Set(Array.from({ length: achievementCount }, (_, i) => 'A' + i)),
    },
  };
}

test('DEFAULT skin is always unlocked', () => {
  const unlocked = getUnlockedSkins(fakeContext());
  assert.ok(unlocked.some((s) => s.id === 'DEFAULT'));
  assert.equal(unlocked.length, 1);
});

test('VIPER unlocks once a leaderboard score reaches 1000', () => {
  const unlocked = getUnlockedSkins(fakeContext({ topScore: 1000 }));
  assert.ok(unlocked.some((s) => s.id === 'VIPER'));
});

test('PHANTOM unlocks via the UFO_HUNTER achievement', () => {
  const unlocked = getUnlockedSkins(fakeContext({ ufoHunter: true }));
  assert.ok(unlocked.some((s) => s.id === 'PHANTOM'));
});

test('GOLDEN unlocks once 3+ achievements are earned', () => {
  const unlocked = getUnlockedSkins(fakeContext({ achievementCount: 3 }));
  assert.ok(unlocked.some((s) => s.id === 'GOLDEN'));
});

test('getSkinById falls back to DEFAULT for an unknown id', () => {
  const skin = getSkinById('NOT_REAL');
  assert.equal(skin.id, 'DEFAULT');
});

test('every skin has a distinct color', () => {
  const colors = new Set(SHIP_SKINS.map((s) => s.color));
  assert.equal(colors.size, SHIP_SKINS.length);
});
