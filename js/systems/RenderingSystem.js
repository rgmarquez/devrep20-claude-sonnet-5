import { drawVectorText, measureVectorText } from '../utils/VectorFont.js';
import { STATES } from '../core/Constants.js';

/** Draws every game element as monochrome vector lines on a black background. */
export class RenderingSystem {
  constructor(ctx) {
    this.ctx = ctx;
  }

  clear(width, height) {
    const { ctx } = this;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
  }

  drawPolygon(points, color = '#fff', close = true) {
    if (!points || points.length === 0) return;
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    if (close) ctx.closePath();
    ctx.stroke();
  }

  drawCircleOutline(x, y, radius, color = '#0f0') {
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawPlayfieldBorder(width, height) {
    const { ctx } = this;
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, width - 2, height - 2);
  }

  drawShip(ship) {
    if (!ship.alive) return;
    const flame = ship.getFlameVertices();
    if (flame) this.drawPolygon(flame, '#ff9800', false);
    const blink = ship.isInvulnerable && Math.floor(performance.now() / 100) % 2 === 0;
    if (!blink) this.drawPolygon(ship.getVertices(), '#fff');
  }

  drawAsteroids(asteroids) {
    asteroids.forEach((a) => this.drawPolygon(a.getVertices(), '#bbb'));
  }

  drawBullets(bullets, color = '#fff') {
    const { ctx } = this;
    ctx.fillStyle = color;
    bullets.forEach((b) => {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  drawUfo(ufo) {
    if (!ufo) return;
    const r = ufo.radius;
    const color = ufo.sizeKey === 'SMALL' ? '#0ff' : '#0f0';
    this.drawPolygon(
      [
        { x: ufo.x - r, y: ufo.y },
        { x: ufo.x - r * 0.4, y: ufo.y - r * 0.6 },
        { x: ufo.x + r * 0.4, y: ufo.y - r * 0.6 },
        { x: ufo.x + r, y: ufo.y },
        { x: ufo.x + r * 0.4, y: ufo.y + r * 0.6 },
        { x: ufo.x - r * 0.4, y: ufo.y + r * 0.6 },
      ],
      color,
    );
    this.drawPolygon(
      [
        { x: ufo.x - r * 0.4, y: ufo.y - r * 0.6 },
        { x: ufo.x + r * 0.4, y: ufo.y - r * 0.6 },
      ],
      color,
      false,
    );
  }

  drawParticles(particles) {
    const { ctx } = this;
    particles.forEach((p) => {
      ctx.strokeStyle = `rgba(255,255,255,${p.alpha.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.02, p.y - p.vy * 0.02);
      ctx.stroke();
    });
  }

  drawLivesIcons(lives, x, y) {
    for (let i = 0; i < lives; i++) {
      const ox = x + i * 24;
      this.drawPolygon(
        [
          { x: ox, y: y - 8 },
          { x: ox - 6, y: y + 8 },
          { x: ox + 6, y: y + 8 },
        ],
        '#fff',
      );
    }
  }

  drawHUD(game) {
    drawVectorText(this.ctx, String(game.score), 20, 16, 22, '#fff');
    this.drawLivesIcons(game.lives, 24, 60);

    const hiText = 'HIGH ' + String(game.highScore);
    const w = measureVectorText(hiText, 18);
    drawVectorText(this.ctx, hiText, game.width / 2 - w / 2, 16, 18, '#fff');
  }

  drawCenteredText(text, y, size, color, width) {
    const w = measureVectorText(text, size);
    drawVectorText(this.ctx, text, width / 2 - w / 2, y, size, color);
  }

  drawAttractMessages(game) {
    this.drawCenteredText("INSERT COIN 'C'", game.height / 2 - 40, 28, '#ff0', game.width);
    this.drawCenteredText("PRESS '1'", game.height / 2 + 10, 28, '#0ff', game.width);
    if (game.credits > 0) {
      this.drawCenteredText('CREDITS ' + game.credits, game.height / 2 + 60, 20, '#fff', game.width);
    }
  }

  drawGameOverMessage(game) {
    this.drawCenteredText('GAME OVER', game.height / 2 - 20, 36, '#f00', game.width);
  }

  drawDebugOverlay(game, fps) {
    const { ctx } = this;
    ctx.fillStyle = '#0f0';
    ctx.font = '12px monospace';
    ctx.fillText(
      `FPS ${fps.toFixed(0)} A:${game.asteroids.length} B:${game.bullets.length} state:${game.state}`,
      10,
      game.height - 10,
    );
    if (game.ship && game.ship.alive) this.drawCircleOutline(game.ship.x, game.ship.y, game.ship.radius);
    game.asteroids.forEach((a) => this.drawCircleOutline(a.x, a.y, a.radius));
    if (game.ufo) this.drawCircleOutline(game.ufo.x, game.ufo.y, game.ufo.radius, '#f0f');
  }

  render(game, fps) {
    this.clear(game.width, game.height);
    this.drawPlayfieldBorder(game.width, game.height);
    this.drawAsteroids(game.asteroids);
    this.drawBullets(game.bullets, '#fff');
    this.drawBullets(game.ufoBullets, '#f66');
    this.drawUfo(game.ufo);
    if (game.ship) this.drawShip(game.ship);
    this.drawParticles(game.particles);
    this.drawHUD(game);

    if (game.state === STATES.ATTRACT) this.drawAttractMessages(game);
    if (game.state === STATES.GAME_OVER) this.drawGameOverMessage(game);
    if (game.debug) this.drawDebugOverlay(game, fps);
  }
}
