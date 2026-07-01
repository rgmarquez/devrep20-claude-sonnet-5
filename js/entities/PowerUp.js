import { CONFIG } from '../core/Constants.js';
import { randRange, wrapPosition } from '../utils/math.js';

export const POWER_UP_TYPES = Object.freeze({
  RAPID_FIRE: 'RAPID_FIRE',
  SPREAD_SHOT: 'SPREAD_SHOT',
  SHIELD: 'SHIELD',
  MAGNET: 'MAGNET',
});

const TYPE_LIST = Object.values(POWER_UP_TYPES);

/** A collectible drop left behind by destroyed asteroids/UFOs. Despawns after a while. */
export class PowerUp {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.type = type;
    this.radius = 10;
    const angle = randRange(0, Math.PI * 2);
    const speed = randRange(10, 40);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.ttl = CONFIG.POWER_UP_TTL_S;
  }

  update(dt, width, height) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    wrapPosition(this, width, height);
    this.ttl -= dt;
  }

  /** Pulls this power-up toward a target point (used by the Magnet effect). */
  attractTo(target, dt, strength = 220) {
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    this.vx += (dx / dist) * strength * dt;
    this.vy += (dy / dist) * strength * dt;
  }

  get isDead() {
    return this.ttl <= 0;
  }

  static randomType() {
    return TYPE_LIST[Math.floor(randRange(0, TYPE_LIST.length))];
  }
}
