import { randRange, vecFromAngle } from '../utils/math.js';

/** Jitters an RGB triple's channels slightly for richer, less uniform debris color. */
function jitterColor([r, g, b]) {
  const scale = randRange(0.7, 1.3);
  const clamp255 = (v) => Math.max(0, Math.min(255, Math.round(v * scale)));
  return [clamp255(r), clamp255(g), clamp255(b)];
}

/** Single explosion/debris particle (a short line segment that fades, drifts, and shrinks). */
export class Particle {
  constructor(x, y, life, color = [255, 255, 255], options = {}) {
    this.x = x;
    this.y = y;
    const angle = options.angle ?? randRange(0, Math.PI * 2);
    const speed = options.speed ?? randRange(20, 220);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.life = life;
    this.maxLife = life;
    this.length = options.length ?? randRange(2, 9);
    this.angle = angle;
    this.color = options.jitter === false ? color : jitterColor(color);
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
  }

  get isDead() {
    return this.life <= 0;
  }

  get alpha() {
    return Math.max(0, this.life / this.maxLife);
  }

  /** Current shard length, shrinking as the particle ages for a "burning out" look. */
  get currentLength() {
    return this.length * (0.4 + 0.6 * this.alpha);
  }

  static burst(x, y, count, life, color = [255, 255, 255]) {
    const particles = [];
    for (let i = 0; i < count; i++) particles.push(new Particle(x, y, life, color));
    return particles;
  }

  /** A single dim, short-lived particle for the ship's continuous engine trail (Feature 14). */
  static engineTrail(x, y, shipAngle, color = [255, 152, 0]) {
    const spread = randRange(-0.35, 0.35);
    const behind = vecFromAngle(shipAngle + Math.PI + spread, 1);
    const speed = randRange(10, 40);
    return new Particle(x, y, randRange(0.15, 0.32), color, {
      angle: Math.atan2(behind.y, behind.x),
      speed,
      length: randRange(2, 4),
      jitter: true,
    });
  }
}
