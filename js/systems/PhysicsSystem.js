/** Advances all moving entities. Entities own their own update(dt,w,h) logic;
 * this system just centralizes the iteration so Game.js stays declarative. */
export class PhysicsSystem {
  static update(game, dt) {
    const { width, height } = game;
    if (game.ship && game.ship.alive) game.ship.update(dt, width, height);
    game.asteroids.forEach((a) => a.update(dt, width, height));
    game.bullets.forEach((b) => b.update(dt, width, height));
    game.ufoBullets.forEach((b) => b.update(dt, width, height));
    if (game.ufo) game.ufo.update(dt, width, height);
    game.particles.forEach((p) => p.update(dt));

    game.bullets = game.bullets.filter((b) => !b.isDead);
    game.ufoBullets = game.ufoBullets.filter((b) => !b.isDead);
    game.particles = game.particles.filter((p) => !p.isDead);
  }
}
