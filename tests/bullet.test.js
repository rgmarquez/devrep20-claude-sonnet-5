import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Bullet } from '../js/entities/Bullet.js';

test('bullet range covers the full screen diagonal before dying', () => {
  const width = 1920;
  const height = 1080;
  const diagonal = Math.hypot(width, height);
  const bullet = new Bullet(0, 0, 0, true, diagonal);
  // Fly the bullet in a straight line (no wrap) for its entire lifetime and
  // confirm the total distance traveled is at least the screen diagonal.
  const startX = bullet.x;
  const startY = bullet.y;
  let elapsed = 0;
  const dt = 1 / 60;
  while (!bullet.isDead) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.life -= dt;
    elapsed += dt;
    if (elapsed > 10) break; // safety valve against infinite loop
  }
  const traveled = Math.hypot(bullet.x - startX, bullet.y - startY);
  assert.ok(traveled >= diagonal - 1, `expected bullet to travel >= ${diagonal}, got ${traveled}`);
});

test('bullet dies after its computed lifetime elapses', () => {
  const bullet = new Bullet(0, 0, 0, true, 100);
  assert.equal(bullet.isDead, false);
  bullet.update(bullet.life + 0.01, 100000, 100000);
  assert.equal(bullet.isDead, true);
});
