import { randRange } from '../utils/math.js';

/** Single explosion particle (a short line segment that fades and drifts). */
export class Particle {
  constructor(x, y, life, color = [255, 255, 255]) {
    this.x = x;
    this.y = y;
    const angle = randRange(0, Math.PI * 2);
    const speed = randRange(20, 160);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.life = life;
    this.maxLife = life;
    this.length = randRange(2, 6);
    this.angle = angle;
    this.color = color;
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

  static burst(x, y, count, life, color = [255, 255, 255]) {
    const particles = [];
    for (let i = 0; i < count; i++) particles.push(new Particle(x, y, life, color));
    return particles;
  }
}
