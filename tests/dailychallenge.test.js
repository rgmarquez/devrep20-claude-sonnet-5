import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/core/Game.js';
import { STATES } from '../js/core/Constants.js';

function makeFakeCanvas(width = 800, height = 600) {
  const ctx = {
    fillRect() {},
    strokeRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    stroke() {},
    fill() {},
    arc() {},
    fillText() {},
    save() {},
    restore() {},
    translate() {},
    set strokeStyle(_v) {},
    set fillStyle(_v) {},
    set lineWidth(_v) {},
    set lineJoin(_v) {},
    set lineCap(_v) {},
    set shadowColor(_v) {},
    set shadowBlur(_v) {},
    set font(_v) {},
  };
  return { width, height, getContext: () => ctx };
}

function makeGame() {
  const input = {
    consumePressed: () => false,
    isDown: () => false,
    rotateDirection: 0,
    thrusting: false,
    firing: false,
  };
  const audio = {
    resume() {},
    startThrust() {},
    stopThrust() {},
    startSaucer() {},
    stopSaucer() {},
    playFire() {},
    playExplosion() {},
    playShipExplosion() {},
    playHyperspace() {},
    playExtraLife() {},
    playPowerUp() {},
    playShieldBreak() {},
    playGraze() {},
    playMilestone() {},
  };
  const ui = { updateTitle() {} };
  return new Game(makeFakeCanvas(), input, audio, ui);
}

test('daily challenge produces an identical asteroid field across separate Game instances', () => {
  const gameA = makeGame();
  gameA.credits = 1;
  gameA.startNewGame(true);

  const gameB = makeGame();
  gameB.credits = 1;
  gameB.startNewGame(true);

  assert.equal(gameA.state, STATES.PLAYING);
  assert.equal(gameA.asteroids.length, gameB.asteroids.length);
  gameA.asteroids.forEach((a, i) => {
    const b = gameB.asteroids[i];
    assert.equal(a.x, b.x);
    assert.equal(a.y, b.y);
    assert.equal(a.vx, b.vx);
    assert.equal(a.vy, b.vy);
    assert.equal(a.sizeKey, b.sizeKey);
  });
});

test('daily challenge field differs from a normal random-start game (overwhelmingly likely)', () => {
  const daily = makeGame();
  daily.credits = 1;
  daily.startNewGame(true);

  const normal = makeGame();
  normal.credits = 1;
  normal.startNewGame(false);

  const same = daily.asteroids.every((a, i) => a.x === normal.asteroids[i].x && a.y === normal.asteroids[i].y);
  assert.equal(same, false);
});

test('daily challenge run submits to a separate leaderboard instance than normal play', () => {
  const game = makeGame();
  game.credits = 1;
  game.startNewGame(true);
  assert.equal(game.isDaily, true);
  assert.notEqual(game._activeLeaderboard(), game.leaderboard);
  assert.equal(game._activeLeaderboard(), game.dailyLeaderboard);
});

test('Math.random is restored to normal (non-deterministic) after a daily challenge starts', () => {
  const originalRandom = Math.random;
  const game = makeGame();
  game.credits = 1;
  game.startNewGame(true);
  assert.equal(Math.random, originalRandom);
});
