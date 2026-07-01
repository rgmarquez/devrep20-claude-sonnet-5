import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CollisionSystem } from '../js/systems/CollisionSystem.js';

test('circleHit is true for overlapping circles', () => {
  const a = { x: 0, y: 0, radius: 10 };
  const b = { x: 15, y: 0, radius: 10 };
  assert.equal(CollisionSystem.circleHit(a, b), true);
});

test('circleHit is false for circles far apart', () => {
  const a = { x: 0, y: 0, radius: 10 };
  const b = { x: 1000, y: 0, radius: 10 };
  assert.equal(CollisionSystem.circleHit(a, b), false);
});

function makeGame(overrides = {}) {
  return {
    ship: null,
    asteroids: [],
    bullets: [],
    ufoBullets: [],
    ufo: null,
    ...overrides,
  };
}

test('detect reports a bullet/asteroid hit only for overlapping pairs', () => {
  const bullet = { x: 100, y: 100, radius: 2 };
  const hitAsteroid = { x: 105, y: 100, radius: 20 };
  const missAsteroid = { x: 500, y: 500, radius: 20 };
  const game = makeGame({ bullets: [bullet], asteroids: [hitAsteroid, missAsteroid] });
  const events = CollisionSystem.detect(game);
  assert.equal(events.bulletAsteroidHits.length, 1);
  assert.equal(events.bulletAsteroidHits[0].asteroid, hitAsteroid);
});

test('detect ignores ship collisions while ship is invulnerable', () => {
  const ship = { x: 0, y: 0, radius: 10, alive: true, isInvulnerable: true };
  const asteroid = { x: 5, y: 0, radius: 10 };
  const game = makeGame({ ship, asteroids: [asteroid] });
  const events = CollisionSystem.detect(game);
  assert.equal(events.shipAsteroidHit, false);
});

test('detect reports ship/asteroid collision when vulnerable and overlapping', () => {
  const ship = { x: 0, y: 0, radius: 10, alive: true, isInvulnerable: false };
  const asteroid = { x: 5, y: 0, radius: 10 };
  const game = makeGame({ ship, asteroids: [asteroid] });
  const events = CollisionSystem.detect(game);
  assert.equal(events.shipAsteroidHit, true);
});

test('detect reports bullet/ufo hit', () => {
  const bullet = { x: 0, y: 0, radius: 2 };
  const ufo = { x: 5, y: 0, radius: 15 };
  const game = makeGame({ bullets: [bullet], ufo });
  const events = CollisionSystem.detect(game);
  assert.equal(events.bulletUfoHit, bullet);
});
