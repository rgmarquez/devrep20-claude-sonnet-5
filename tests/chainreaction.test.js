import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/core/Game.js';
import { Asteroid } from '../js/entities/Asteroid.js';
import { CONFIG } from '../js/core/Constants.js';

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

function noEvents() {
  return {
    bulletAsteroidHits: [],
    ufoBulletAsteroidHits: [],
    shipAsteroidHit: false,
    bulletUfoHit: null,
    shipUfoHit: false,
    shipUfoBulletHit: null,
  };
}

test('destroying a volatile asteroid also destroys nearby asteroids within the chain radius', () => {
  const game = makeGame();
  const volatile = new Asteroid(400, 300, 'MEDIUM');
  volatile.volatile = true;
  const neighbor = new Asteroid(400 + CONFIG.VOLATILE_CHAIN_RADIUS - 10, 300, 'MEDIUM');
  const farAway = new Asteroid(400 + CONFIG.VOLATILE_CHAIN_RADIUS + 500, 300, 'MEDIUM');
  game.asteroids = [volatile, neighbor, farAway];

  const bullet = { x: volatile.x, y: volatile.y, life: 1 };
  const events = noEvents();
  events.bulletAsteroidHits.push({ bullet, asteroid: volatile });

  game._resolveCollisions(events);

  const remainingOriginals = [volatile, neighbor, farAway].filter((a) => game.asteroids.includes(a));
  assert.ok(!remainingOriginals.includes(volatile), 'volatile asteroid should be destroyed');
  assert.ok(!remainingOriginals.includes(neighbor), 'nearby asteroid should be chain-destroyed');
  assert.ok(remainingOriginals.includes(farAway), 'far-away asteroid should be unaffected');
});

test('chain reaction awards bonus score beyond the direct kill', () => {
  const game = makeGame();
  const volatile = new Asteroid(400, 300, 'MEDIUM');
  volatile.volatile = true;
  const neighbor = new Asteroid(400 + 20, 300, 'MEDIUM');
  game.asteroids = [volatile, neighbor];
  game.score = 0;

  const bullet = { x: volatile.x, y: volatile.y, life: 1 };
  const events = noEvents();
  events.bulletAsteroidHits.push({ bullet, asteroid: volatile });

  game._resolveCollisions(events);

  // Direct kill awards volatile.score; the chain should add at least neighbor.score on top.
  assert.ok(game.score >= volatile.score + neighbor.score);
});

test('a non-volatile asteroid destruction does not trigger a chain blast', () => {
  const game = makeGame();
  const normal = new Asteroid(400, 300, 'MEDIUM');
  const neighbor = new Asteroid(420, 300, 'MEDIUM');
  game.asteroids = [normal, neighbor];

  const bullet = { x: normal.x, y: normal.y, life: 1 };
  const events = noEvents();
  events.bulletAsteroidHits.push({ bullet, asteroid: normal });

  game._resolveCollisions(events);

  assert.ok(game.asteroids.some((a) => a === neighbor), 'unrelated neighbor should survive');
});

test('a chain can cascade through multiple volatile asteroids in sequence', () => {
  const game = makeGame();
  const a = new Asteroid(0, 0, 'MEDIUM');
  a.volatile = true;
  const b = new Asteroid(50, 0, 'MEDIUM'); // within range of a, and itself volatile
  b.volatile = true;
  const c = new Asteroid(50 + CONFIG.VOLATILE_CHAIN_RADIUS - 10, 0, 'MEDIUM'); // only within range of b, not a
  game.asteroids = [a, b, c];

  const bullet = { x: a.x, y: a.y, life: 1 };
  const events = noEvents();
  events.bulletAsteroidHits.push({ bullet, asteroid: a });

  game._resolveCollisions(events);

  assert.ok(!game.asteroids.includes(c), 'c should be caught by the second-hop chain from b');
});
