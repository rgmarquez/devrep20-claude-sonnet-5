import { circlesOverlap } from '../utils/math.js';

/**
 * Pure, approximate circle-vs-circle collision detection for the game.
 * Depends only on {x,y,radius} shaped objects so it is trivially unit-testable.
 */
export class CollisionSystem {
  static circleHit(a, b) {
    return circlesOverlap(a, b);
  }

  /** Runs every pairwise check and reports events; does not mutate entities itself. */
  static detect(game) {
    const events = {
      bulletAsteroidHits: [], // {bullet, asteroid}
      ufoBulletAsteroidHits: [],
      shipAsteroidHit: false,
      bulletUfoHit: null,
      shipUfoHit: false,
      shipUfoBulletHit: null,
    };

    const { ship, asteroids, bullets, ufoBullets, ufo } = game;

    for (const bullet of bullets) {
      for (const asteroid of asteroids) {
        if (this.circleHit(bullet, asteroid)) {
          events.bulletAsteroidHits.push({ bullet, asteroid });
        }
      }
      if (ufo && this.circleHit(bullet, ufo)) {
        events.bulletUfoHit = bullet;
      }
    }

    for (const bullet of ufoBullets) {
      for (const asteroid of asteroids) {
        if (this.circleHit(bullet, asteroid)) {
          events.ufoBulletAsteroidHits.push({ bullet, asteroid });
        }
      }
    }

    if (ship && ship.alive && !ship.isInvulnerable) {
      for (const asteroid of asteroids) {
        if (this.circleHit(ship, asteroid)) {
          events.shipAsteroidHit = true;
          break;
        }
      }
      if (ufo && this.circleHit(ship, ufo)) events.shipUfoHit = true;
      for (const bullet of ufoBullets) {
        if (this.circleHit(ship, bullet)) {
          events.shipUfoBulletHit = bullet;
          break;
        }
      }
    }

    return events;
  }
}
