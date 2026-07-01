import { CONFIG } from '../core/Constants.js';
import { vecFromAngle, normalizeAngle, wrapPosition, clamp } from '../utils/math.js';

/** Player-controlled triangular ship. No auto-slowdown; wraps the screen. */
export class Ship {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0; // 0 = pointing up
    this.radius = CONFIG.SHIP_RADIUS;
    this.thrusting = false;
    this.thrustTime = 0; // seconds thrust has been held (for flame growth)
    this.alive = true;
    this.invulnerableTime = CONFIG.RESPAWN_INVULNERABLE_TIME;
    this.fireCooldown = 0;
    this.hyperspaceCooldown = 0;
  }

  rotate(direction, dt) {
    // direction: -1 (left), 0, +1 (right)
    this.angle = normalizeAngle(this.angle + direction * CONFIG.SHIP_TURN_SPEED * dt);
  }

  applyThrust(dt) {
    const accel = vecFromAngle(this.angle, CONFIG.SHIP_THRUST_ACCEL);
    this.vx += accel.x * dt;
    this.vy += accel.y * dt;
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > CONFIG.SHIP_MAX_SPEED) {
      const scale = CONFIG.SHIP_MAX_SPEED / speed;
      this.vx *= scale;
      this.vy *= scale;
    }
    this.thrusting = true;
    this.thrustTime = Math.min(this.thrustTime + dt, CONFIG.SHIP_MAX_FLAME_TIME);
  }

  releaseThrust() {
    this.thrusting = false;
    this.thrustTime = 0;
  }

  update(dt, width, height) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    wrapPosition(this, width, height);
    if (this.invulnerableTime > 0) this.invulnerableTime = Math.max(0, this.invulnerableTime - dt);
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.hyperspaceCooldown > 0) this.hyperspaceCooldown = Math.max(0, this.hyperspaceCooldown - dt);
  }

  get isInvulnerable() {
    return this.invulnerableTime > 0;
  }

  canFire() {
    return this.fireCooldown <= 0;
  }

  resetFireCooldown() {
    this.fireCooldown = CONFIG.FIRE_COOLDOWN;
  }

  canHyperspace() {
    return this.hyperspaceCooldown <= 0;
  }

  /** Triangle vertices in world space for rendering/collision debug. */
  getVertices() {
    const nose = vecFromAngle(this.angle, this.radius);
    const back1 = vecFromAngle(this.angle + (Math.PI * 2.4) / 2, this.radius * 0.8);
    const back2 = vecFromAngle(this.angle - (Math.PI * 2.4) / 2, this.radius * 0.8);
    return [
      { x: this.x + nose.x, y: this.y + nose.y },
      { x: this.x + back1.x, y: this.y + back1.y },
      { x: this.x + back2.x, y: this.y + back2.y },
    ];
  }

  /** World-space point just behind the ship, used to spawn engine trail particles. */
  getEnginePosition() {
    const tail = vecFromAngle(this.angle + Math.PI, this.radius * 0.9);
    return { x: this.x + tail.x, y: this.y + tail.y };
  }

  /** Flame vertices, length grows with thrustTime, null when not thrusting. */
  getFlameVertices() {
    if (!this.thrusting) return null;
    const growth = clamp(this.thrustTime / CONFIG.SHIP_MAX_FLAME_TIME, 0, 1);
    const length = this.radius * (0.6 + growth * 1.8) * (0.85 + Math.random() * 0.3);
    const back1 = vecFromAngle(this.angle + (Math.PI * 2.4) / 2, this.radius * 0.6);
    const back2 = vecFromAngle(this.angle - (Math.PI * 2.4) / 2, this.radius * 0.6);
    const tail = vecFromAngle(this.angle + Math.PI, length);
    return [
      { x: this.x + back1.x, y: this.y + back1.y },
      { x: this.x + tail.x, y: this.y + tail.y },
      { x: this.x + back2.x, y: this.y + back2.y },
    ];
  }
}
