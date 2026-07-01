import { CONFIG } from '../core/Constants.js';
import { randRange, wrapPosition } from '../utils/math.js';

const SPECS = {
  LARGE: CONFIG.UFO_LARGE,
  SMALL: CONFIG.UFO_SMALL,
  BOSS: CONFIG.UFO_BOSS,
};

/** Flying saucer enemy. Large = slow/random fire, Small = fast/erratic/aimed fire,
 * Boss (Mothership) = slow/tanky/multi-hit with a 3-way aimed spread attack. */
export class Ufo {
  constructor(sizeKey, x, y, width, height) {
    this.sizeKey = sizeKey; // 'LARGE' | 'SMALL' | 'BOSS'
    const spec = SPECS[sizeKey] || CONFIG.UFO_LARGE;
    this.radius = spec.radius;
    this.score = spec.score;
    this.speed = spec.speed;
    this.fireIntervalMs = spec.fireIntervalMs;
    this.hitPoints = spec.hitPoints || 1;
    this.maxHitPoints = this.hitPoints;
    this.x = x;
    this.y = y;
    this.vx = (x < width / 2 ? 1 : -1) * this.speed;
    this.vy = 0;
    this.fireTimer = this.fireIntervalMs;
    this.directionChangeTimer = sizeKey === 'SMALL' ? randRange(300, 900) : Infinity;
  }

  update(dt, width, height) {
    if (this.sizeKey === 'SMALL') {
      this.directionChangeTimer -= dt * 1000;
      if (this.directionChangeTimer <= 0) {
        const angle = randRange(0, Math.PI * 2);
        this.vx = Math.cos(angle) * this.speed;
        this.vy = Math.sin(angle) * this.speed;
        this.directionChangeTimer = randRange(300, 900);
      }
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    wrapPosition(this, width, height);
    this.fireTimer -= dt * 1000;
  }

  readyToFire() {
    return this.fireTimer <= 0;
  }

  resetFireTimer() {
    this.fireTimer = this.fireIntervalMs;
  }

  /** Aim angle: random spray for large, aimed-at-target (with slight spread) for small/boss. */
  getFireAngle(target) {
    if (this.sizeKey === 'LARGE' || !target) {
      return randRange(0, Math.PI * 2);
    }
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const base = Math.atan2(dy, dx) + Math.PI / 2; // convert to game's angle-from-up convention
    return base + randRange(-0.08, 0.08);
  }

  /** Returns 1 or 3 fire angles depending on whether this UFO has a spread attack. */
  getFireAngles(target) {
    if (this.sizeKey !== 'BOSS') return [this.getFireAngle(target)];
    const base = this.getFireAngle(target);
    return [base - 0.3, base, base + 0.3];
  }

  /** Applies bullet damage; returns true once hit points are exhausted. */
  takeHit() {
    this.hitPoints -= 1;
    return this.hitPoints <= 0;
  }
}
