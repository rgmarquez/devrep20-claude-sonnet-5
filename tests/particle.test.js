import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Particle } from '../js/entities/Particle.js';

test('burst creates the requested number of particles, all initially alive', () => {
  const particles = Particle.burst(10, 20, 8, 1, [255, 0, 0]);
  assert.equal(particles.length, 8);
  particles.forEach((p) => assert.equal(p.isDead, false));
});

test('particle color is jittered per-instance for richer debris variety', () => {
  const particles = Particle.burst(0, 0, 20, 1, [100, 100, 100]);
  const unique = new Set(particles.map((p) => p.color.join(',')));
  assert.ok(unique.size > 1, 'expected varied colors across a burst');
});

test('particle shard length shrinks toward end of life', () => {
  const p = new Particle(0, 0, 1, [255, 255, 255], { length: 10, jitter: false });
  const startLength = p.currentLength;
  p.update(0.9);
  assert.ok(p.currentLength < startLength);
});

test('particle becomes dead once life reaches zero', () => {
  const p = new Particle(0, 0, 0.1, [255, 255, 255]);
  p.update(0.2);
  assert.equal(p.isDead, true);
});

test('engineTrail particle drifts roughly opposite the ship heading', () => {
  const p = Particle.engineTrail(0, 0, 0); // ship facing angle 0 ("up")
  // "up" in this game's convention is -Y; trail should drift with a positive Y component (backward).
  assert.ok(p.vy >= -1, 'trail should not shoot strongly forward');
  assert.ok(p.life > 0 && p.life < 0.4, 'engine trail particles should be short-lived');
});
