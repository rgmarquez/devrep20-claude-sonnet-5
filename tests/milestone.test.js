import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/core/Game.js';
import { CONFIG } from '../js/core/Constants.js';

function makeFakeCanvas(width = 800, height = 600) {
  const ctx = {
    fillRect() {}, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {},
    stroke() {}, fill() {}, arc() {}, fillText() {}, save() {}, restore() {}, translate() {},
    set strokeStyle(_v) {}, set fillStyle(_v) {}, set lineWidth(_v) {}, set lineJoin(_v) {},
    set lineCap(_v) {}, set shadowColor(_v) {}, set shadowBlur(_v) {}, set font(_v) {},
  };
  return { width, height, getContext: () => ctx };
}

function makeGame() {
  const input = { consumePressed: () => false, isDown: () => false, rotateDirection: 0, thrusting: false, firing: false };
  const audio = {
    resume() {}, startThrust() {}, stopThrust() {}, startSaucer() {}, stopSaucer() {},
    playFire() {}, playExplosion() {}, playShipExplosion() {}, playHyperspace() {},
    playExtraLife() {}, playPowerUp() {}, playShieldBreak() {}, playGraze() {}, playMilestone() {},
  };
  const ui = { updateTitle() {} };
  const game = new Game(makeFakeCanvas(), input, audio, ui);
  game.credits = 1;
  game.startNewGame();
  return game;
}

test('crossing an extra-life score threshold triggers the milestone fanfare', () => {
  const game = makeGame();
  const particlesBefore = game.particles.length;
  game.asteroids = [];
  game.ufo = null;
  game.score = CONFIG.EXTRA_LIFE_SCORE;
  game._updatePlaying(0.016);
  assert.ok(game.particles.length > particlesBefore, 'fireworks particles should have spawned');
  assert.ok(game.shake.flashAlpha > 0, 'a celebratory flash should be active');
});

test('beating the prior high score once per run triggers the fanfare exactly once', () => {
  const game = makeGame();
  game.highScore = 500;
  game.credits = 1;
  game.startNewGame(); // highScoreAtRunStart snapshot = 500
  game.asteroids = [];
  game.ufo = null;

  game.score = 501;
  game._updatePlaying(0.016);
  assert.equal(game.highScoreBeaten, true);

  const particlesAfterFirst = game.particles.length;
  game.score = 600;
  game._updatePlaying(0.016);
  // No second fanfare burst just from further scoring in the same run.
  assert.equal(game.particles.length <= particlesAfterFirst + 40, true);
});

test('a brand new run with no prior high score does not spuriously fire on score 0', () => {
  const game = makeGame();
  assert.equal(game.highScoreAtRunStart, 0);
  assert.equal(game.highScoreBeaten, false);
});
