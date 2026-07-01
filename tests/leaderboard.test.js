import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LeaderboardManager } from '../js/managers/LeaderboardManager.js';

function freshBoard() {
  // A private in-memory storage per test, so tests never share localStorage state.
  const store = new Map();
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v),
  };
  return new LeaderboardManager(storage);
}

test('empty leaderboard always qualifies', () => {
  const board = freshBoard();
  assert.equal(board.qualifies(1), true);
});

test('submit stores and returns entries sorted by score descending', () => {
  const board = freshBoard();
  board.submit('AAA', 100);
  board.submit('BBB', 500);
  board.submit('CCC', 300);
  const top = board.getTop();
  assert.deepEqual(
    top.map((e) => e.initials),
    ['BBB', 'CCC', 'AAA'],
  );
});

test('leaderboard is capped at 10 entries', () => {
  const board = freshBoard();
  for (let i = 0; i < 15; i++) board.submit('P' + i, i * 10);
  assert.equal(board.getTop().length, 10);
});

test('once full, only a higher score than the lowest entry qualifies', () => {
  const board = freshBoard();
  for (let i = 0; i < 10; i++) board.submit('P' + i, (i + 1) * 100); // scores 100..1000
  assert.equal(board.qualifies(50), false);
  assert.equal(board.qualifies(150), true);
});

test('initials are truncated to 3 characters and upper-cased', () => {
  const board = freshBoard();
  board.submit('zeta', 10);
  assert.equal(board.getTop()[0].initials, 'ZET');
});
