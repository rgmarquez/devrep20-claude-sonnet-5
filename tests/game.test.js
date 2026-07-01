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
  };
  const ui = { updateTitle() {} };
  return new Game(makeFakeCanvas(), input, audio, ui);
}

test('clearing a wave awards a bonus and pauses before the next wave spawns', () => {
  const game = makeGame();
  game.credits = 1;
  game.startNewGame();
  const waveBeforeClear = game.wave;
  const scoreBeforeClear = game.score;
  game.asteroids = []; // simulate the wave being fully cleared
  game.ufo = null;

  game._updatePlaying(0.016);

  assert.ok(game.waveRecap, 'expected a wave-clear recap to start');
  assert.equal(game.waveRecap.wave, waveBeforeClear);
  assert.equal(game.score, scoreBeforeClear + waveBeforeClear * 100);
  assert.equal(game.wave, waveBeforeClear, 'next wave should not spawn immediately');
});

test('the next wave spawns only after the recap timer elapses', () => {
  const game = makeGame();
  game.credits = 1;
  game.startNewGame();
  const waveBeforeClear = game.wave;
  game.asteroids = [];
  game.ufo = null;
  game._updatePlaying(0.016);
  assert.ok(game.waveRecap);

  game._updatePlaying(game.waveRecap.timer + 0.1);

  assert.equal(game.waveRecap, null);
  assert.equal(game.wave, waveBeforeClear + 1);
  assert.ok(game.asteroids.length > 0, 'next wave asteroids should have spawned');
});

test('game starts in attract state and enters playing state after startNewGame', () => {
  const game = makeGame();
  assert.equal(game.state, STATES.ATTRACT);
  game.credits = 1;
  game.startNewGame();
  assert.equal(game.state, STATES.PLAYING);
});
