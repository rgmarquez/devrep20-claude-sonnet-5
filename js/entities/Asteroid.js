import { CONFIG } from '../core/Constants.js';
import { vecFromAngle, randRange, wrapPosition } from '../utils/math.js';

const SIZE_ORDER = ['LARGE', 'MEDIUM', 'SMALL'];

function generateVertices(radius) {
  const points = Math.floor(randRange(8, 13));
  const verts = [];
  for (let i = 0; i < points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const jitter = 1 - randRange(0, CONFIG.ASTEROID_JAGGEDNESS);
    verts.push({ x: Math.cos(angle) * radius * jitter, y: Math.sin(angle) * radius * jitter });
  }
  return verts;
}

/** Rock that splits into two smaller rocks when hit; wraps the screen. */
export class Asteroid {
  constructor(x, y, sizeKey, velocity = null) {
    const spec = CONFIG.ASTEROID_SIZES[sizeKey];
    this.sizeKey = sizeKey;
    this.radius = spec.radius;
    this.score = spec.score;
    this.x = x;
    this.y = y;
    const speed = velocity ? Math.hypot(velocity.x, velocity.y) : spec.speed * randRange(0.6, 1.2);
    const angle = velocity ? Math.atan2(velocity.y, velocity.x) : randRange(0, Math.PI * 2);
    this.vx = velocity ? velocity.x : Math.cos(angle) * speed;
    this.vy = velocity ? velocity.y : Math.sin(angle) * speed;
    this.rotation = 0;
    this.rotationSpeed = randRange(-1, 1);
    this.vertices = generateVertices(this.radius);
    this.volatile = false; // Feature 17: rare glowing asteroids that chain-blast nearby rocks when destroyed
  }

  update(dt, width, height) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.rotation += this.rotationSpeed * dt;
    wrapPosition(this, width, height);
  }

  /** World-space transformed vertices for rendering/collision. */
  getVertices() {
    const cos = Math.cos(this.rotation);
    const sin = Math.sin(this.rotation);
    return this.vertices.map((v) => ({
      x: this.x + v.x * cos - v.y * sin,
      y: this.y + v.x * sin + v.y * cos,
    }));
  }

  /** Returns array of 0 or 2 child asteroids per the split rule (small has no children). */
  static split(asteroid) {
    const idx = SIZE_ORDER.indexOf(asteroid.sizeKey);
    if (idx === -1 || idx >= SIZE_ORDER.length - 1) return [];
    const childKey = SIZE_ORDER[idx + 1];
    const children = [];
    for (let i = 0; i < 2; i++) {
      const angle = randRange(0, Math.PI * 2);
      const speed = CONFIG.ASTEROID_SIZES[childKey].speed * randRange(0.8, 1.4);
      const v = vecFromAngle(angle + Math.PI / 2, speed);
      children.push(new Asteroid(asteroid.x, asteroid.y, childKey, v));
    }
    return children;
  }

  static randomEdgeSpawn(sizeKey, width, height) {
    const edge = Math.floor(randRange(0, 4));
    let x, y;
    if (edge === 0) { x = 0; y = randRange(0, height); }
    else if (edge === 1) { x = width; y = randRange(0, height); }
    else if (edge === 2) { x = randRange(0, width); y = 0; }
    else { x = randRange(0, width); y = height; }
    return new Asteroid(x, y, sizeKey);
  }
}

export const ASTEROID_SIZE_ORDER = SIZE_ORDER;
