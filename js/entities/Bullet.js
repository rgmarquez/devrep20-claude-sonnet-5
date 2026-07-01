import { CONFIG } from '../core/Constants.js';
import { vecFromAngle, wrapPosition } from '../utils/math.js';

/** A single projectile fired by the player or a UFO. Range is screen-diagonal aware. */
export class Bullet {
  constructor(x, y, angle, isPlayerBullet, screenDiagonal, extraVelocity = { x: 0, y: 0 }) {
    this.x = x;
    this.y = y;
    this.radius = CONFIG.BULLET_RADIUS;
    this.isPlayerBullet = isPlayerBullet;
    const speed = isPlayerBullet ? CONFIG.BULLET_SPEED : CONFIG.UFO_BULLET_SPEED;
    const v = vecFromAngle(angle, speed);
    this.vx = v.x + extraVelocity.x;
    this.vy = v.y + extraVelocity.y;
    // Guarantee the bullet can cross the whole playfield before it dies.
    this.life = screenDiagonal / speed;
  }

  update(dt, width, height) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    wrapPosition(this, width, height);
    this.life -= dt;
  }

  get isDead() {
    return this.life <= 0;
  }
}
