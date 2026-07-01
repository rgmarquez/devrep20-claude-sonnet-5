import { drawVectorText, measureVectorText } from '../utils/VectorFont.js';
import { STATES, CONFIG } from '../core/Constants.js';
import { computeThreatBlips } from '../utils/radar.js';

// Neon palette (Feature 1): each entity type gets a bold, saturated color and
// a soft glow, while still rendering as plain vector line strokes.
const PALETTE = {
  SHIP: '#00e5ff',
  FLAME: '#ff9100',
  BULLET: '#ffee00',
  UFO_BULLET: '#ff1744',
  ASTEROID: {
    LARGE: '#7c4dff',
    MEDIUM: '#00e676',
    SMALL: '#ff4081',
  },
  UFO_LARGE: '#39ff14',
  UFO_SMALL: '#18ffff',
};

/** Draws every game element as colorful, glowing vector lines on a black background. */
export class RenderingSystem {
  constructor(ctx) {
    this.ctx = ctx;
  }

  clear(width, height) {
    const { ctx } = this;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
  }

  drawPolygon(points, color = '#fff', close = true, glow = 8) {
    if (!points || points.length === 0) return;
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.shadowColor = color;
    ctx.shadowBlur = glow;
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    if (close) ctx.closePath();
    ctx.stroke();
    ctx.shadowBlur = 0;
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

  drawShip(ship, color = PALETTE.SHIP) {
    if (!ship.alive) return;
    const flame = ship.getFlameVertices();
    if (flame) this.drawPolygon(flame, PALETTE.FLAME, false, 14);
    const blink = ship.isInvulnerable && Math.floor(performance.now() / 100) % 2 === 0;
    if (!blink) this.drawPolygon(ship.getVertices(), color, true, 10);
  }

  /** Feature 16: cyan ring around the ship while the player-activated energy shield is on. */
  drawEnergyShield(ship, shield) {
    if (!ship.alive || !shield || !shield.active) return;
    const { ctx } = this;
    ctx.save();
    ctx.strokeStyle = '#00e5ff';
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(performance.now() / 60);
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, ship.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawAsteroids(asteroids) {
    asteroids.forEach((a) => {
      if (a.volatile) {
        // Feature 17: volatile asteroids pulse a hot orange glow to warn of their chain blast.
        const pulse = 10 + 8 * Math.abs(Math.sin(performance.now() / 150));
        this.drawPolygon(a.getVertices(), '#ff9100', true, pulse);
      } else {
        this.drawPolygon(a.getVertices(), PALETTE.ASTEROID[a.sizeKey] || '#bbb', true, 6);
      }
    });
  }

  drawBullets(bullets, color = PALETTE.BULLET) {
    const { ctx } = this;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    bullets.forEach((b) => {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.shadowBlur = 0;
  }

  drawUfo(ufo) {
    if (!ufo) return;
    const r = ufo.radius;
    const color = ufo.sizeKey === 'SMALL' ? PALETTE.UFO_SMALL : ufo.sizeKey === 'BOSS' ? '#ff1744' : PALETTE.UFO_LARGE;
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
      true,
      10,
    );
    this.drawPolygon(
      [
        { x: ufo.x - r * 0.4, y: ufo.y - r * 0.6 },
        { x: ufo.x + r * 0.4, y: ufo.y - r * 0.6 },
      ],
      color,
      false,
      10,
    );
    if (ufo.sizeKey === 'BOSS') this.drawBossHealthBar(ufo);
  }

  drawBossHealthBar(ufo) {
    const { ctx } = this;
    const width = ufo.radius * 2.4;
    const x = ufo.x - width / 2;
    const y = ufo.y - ufo.radius - 16;
    const frac = Math.max(0, ufo.hitPoints / ufo.maxHitPoints);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, width, 6);
    ctx.fillStyle = '#ff1744';
    ctx.fillRect(x, y, width * frac, 6);
  }

  drawParticles(particles) {
    const { ctx } = this;
    particles.forEach((p) => {
      const [r, g, b] = p.color || [255, 255, 255];
      ctx.strokeStyle = `rgba(${r},${g},${b},${p.alpha.toFixed(2)})`;
      ctx.lineWidth = 2;
      const len = p.currentLength ?? p.length ?? 4;
      const lengthRatio = len / (p.length || len || 1);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.02 * lengthRatio, p.y - p.vy * 0.02 * lengthRatio);
      ctx.stroke();
    });
  }

  drawLivesIcons(lives, x, y, color = PALETTE.SHIP) {
    for (let i = 0; i < lives; i++) {
      const ox = x + i * 24;
      this.drawPolygon(
        [
          { x: ox, y: y - 8 },
          { x: ox - 6, y: y + 8 },
          { x: ox + 6, y: y + 8 },
        ],
        color,
      );
    }
  }

  drawHUD(game) {
    drawVectorText(this.ctx, String(Math.round(game.score)), 20, 16, 22, '#fff');
    const shipColor = game.getShipColor ? game.getShipColor() : PALETTE.SHIP;
    this.drawLivesIcons(game.lives, 24, 60, shipColor);

    const hiText = 'HIGH ' + String(Math.round(game.highScore));
    const w = measureVectorText(hiText, 18);
    drawVectorText(this.ctx, hiText, game.width / 2 - w / 2, 16, 18, '#fff');

    if (game.combo && game.combo.multiplier > 1) this.drawCombo(game);
    if (game.shield && game.state === STATES.PLAYING) this.drawShieldMeter(game);
  }

  /** Feature 16: energy bar for the player-activated shield, color signals state (ready/draining/overheated). */
  drawShieldMeter(game) {
    const { ctx } = this;
    const x = 24;
    const y = 96;
    const barWidth = 120;
    const color = game.shield.overheated ? '#ff1744' : game.shield.active ? '#00e5ff' : '#00b8d4';
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, barWidth, 8);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, barWidth * game.shield.energyFraction, 8);
    drawVectorText(ctx, "'B' SHIELD", x, y + 14, 12, color);
  }

  /** Feature 20: small bottom-right radar showing direction/distance blips for the nearest UFO and large asteroid. */
  drawThreatRadar(game) {
    const { ctx } = this;
    const radius = 46;
    const cx = game.width - radius - 16;
    const cy = game.height - radius - 16;

    ctx.strokeStyle = 'rgba(0,230,118,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#00e676';
    ctx.beginPath();
    ctx.arc(cx, cy, 2, 0, Math.PI * 2);
    ctx.fill();

    if (!game.ship || !game.ship.alive) return;
    const blips = computeThreatBlips({ ship: game.ship, asteroids: game.asteroids, ufo: game.ufo, width: game.width, height: game.height });
    blips.forEach((blip) => {
      const r = blip.distance * radius;
      const bx = cx + Math.cos(blip.angle) * r;
      const by = cy + Math.sin(blip.angle) * r;
      ctx.fillStyle = blip.type === 'ufo' ? (blip.sizeKey === 'BOSS' ? '#ff1744' : '#18ffff') : '#7c4dff';
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  drawCombo(game) {
    const { ctx } = this;
    const text = 'X' + game.combo.multiplier;
    const x = game.width - 140;
    const y = 16;
    drawVectorText(ctx, text, x, y, 26, '#ffee00');
    const barWidth = 100;
    const frac = Math.max(0, game.combo.timer / CONFIG.COMBO_WINDOW_S);
    ctx.fillStyle = 'rgba(255,238,0,0.8)';
    ctx.fillRect(x, y + 34, barWidth * frac, 4);
    ctx.strokeStyle = 'rgba(255,238,0,0.4)';
    ctx.strokeRect(x, y + 34, barWidth, 4);
  }

  drawCenteredText(text, y, size, color, width) {
    const w = measureVectorText(text, size);
    drawVectorText(this.ctx, text, width / 2 - w / 2, y, size, color);
  }

  drawAttractMessages(game) {
    this.drawCenteredText("INSERT COIN 'C'", game.height / 2 - 40, 28, '#ff0', game.width);
    this.drawCenteredText("PRESS '1'", game.height / 2 + 10, 28, '#0ff', game.width);
    this.drawCenteredText("PRESS 'D' DAILY CHALLENGE", game.height / 2 + 50, 16, '#ff9100', game.width);
    if (game.credits > 0) {
      this.drawCenteredText('CREDITS ' + game.credits, game.height / 2 + 90, 20, '#fff', game.width);
    }
  }

  drawLeaderboard(game) {
    if (!game.leaderboard) return;
    const top = game.leaderboard.getTop(10);
    if (top.length === 0) return;
    this.drawCenteredText('TOP SCORES', 140, 22, '#fff', game.width);
    top.forEach((entry, i) => {
      const line = `${i + 1} ${entry.initials} ${Math.round(entry.score)}`;
      this.drawCenteredText(line, 175 + i * 22, 16, '#0f0', game.width);
    });
  }

  drawStardustShop(game) {
    if (!game.stardust) return;
    const y = game.height - 110;
    this.drawCenteredText('STARDUST ' + game.stardust.balance, y, 18, '#d500f9', game.width);
    const lifeLevel = game.stardust.getLevel('EXTRA_LIFE');
    const fireLevel = game.stardust.getLevel('FASTER_FIRE');
    this.drawCenteredText(`E EXTRA LIFE LV ${lifeLevel}`, y + 26, 14, '#0ff', game.width);
    this.drawCenteredText(`F FASTER FIRE LV ${fireLevel}`, y + 48, 14, '#0ff', game.width);
  }

  drawSkinSelector(game) {
    if (!game.skins) return;
    const color = game.getShipColor();
    this.drawCenteredText('K SHIP COLOR', game.height - 150, 14, color, game.width);
  }

  drawDailyChallengeBest(game) {
    if (!game.dailyLeaderboard) return;
    const top = game.dailyLeaderboard.getTop(1)[0];
    if (!top) return;
    this.drawCenteredText(`DAILY BEST ${top.initials} ${Math.round(top.score)}`, game.height - 170, 14, '#ff9100', game.width);
  }

  drawGameOverMessage(game) {
    this.drawCenteredText('GAME OVER', game.height / 2 - 20, 36, '#f00', game.width);
  }

  drawNameEntry(game) {
    const entry = game.nameEntry;
    if (!entry) return;
    this.drawCenteredText('NEW HIGH SCORE', game.height / 2 - 80, 24, '#ffee00', game.width);
    const letters = entry.initials.join(' ');
    this.drawCenteredText(letters, game.height / 2 - 20, 40, '#0ff', game.width);
    // Underline the slot currently being edited.
    const totalWidth = measureVectorText(letters, 40);
    const startX = game.width / 2 - totalWidth / 2;
    const slotWidth = totalWidth / 3;
    const underlineX = startX + entry.slot * slotWidth;
    this.ctx.strokeStyle = '#0f0';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(underlineX, game.height / 2 + 10);
    this.ctx.lineTo(underlineX + slotWidth * 0.6, game.height / 2 + 10);
    this.ctx.stroke();
    this.drawCenteredText('UP DOWN LETTER  SPACE NEXT', game.height / 2 + 50, 14, '#fff', game.width);
  }

  drawPowerUps(powerups) {
    if (!powerups) return;
    const { ctx } = this;
    const colors = {
      RAPID_FIRE: '#ffee00',
      SPREAD_SHOT: '#ff6d00',
      SHIELD: '#00e5ff',
      MAGNET: '#d500f9',
    };
    powerups.forEach((p) => {
      const color = colors[p.type] || '#fff';
      this.drawPolygon(
        [
          { x: p.x, y: p.y - p.radius },
          { x: p.x + p.radius, y: p.y },
          { x: p.x, y: p.y + p.radius },
          { x: p.x - p.radius, y: p.y },
        ],
        color,
        true,
        10,
      );
    });
  }

  drawShieldRing(ship) {
    const { ctx } = this;
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, ship.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  drawActiveEffects(game) {
    const labels = [];
    if (game.effects.rapidFire > 0) labels.push('RAPID');
    if (game.effects.spreadShot > 0) labels.push('SPREAD');
    if (game.effects.shield > 0) labels.push('SHIELD');
    if (game.effects.magnet > 0) labels.push('MAGNET');
    labels.forEach((label, i) => {
      drawVectorText(this.ctx, label, 24, 90 + i * 22, 14, '#0ff');
    });
  }

  drawToasts(game) {
    game.toasts.forEach((toast, i) => {
      const alpha = Math.min(1, toast.timer);
      this.drawCenteredText(toast.text, 100 + i * 26, 18, `rgba(255,238,0,${alpha.toFixed(2)})`, game.width);
    });
  }

  drawWaveRecap(game) {
    const { wave, bonus } = game.waveRecap;
    this.drawCenteredText('WAVE ' + wave + ' CLEAR', game.height / 2 - 30, 30, '#0f0', game.width);
    this.drawCenteredText('BONUS ' + bonus, game.height / 2 + 20, 22, '#ffee00', game.width);
  }

  drawFrenzyBanner(game) {
    const blink = Math.floor(performance.now() / 200) % 2 === 0;
    const color = blink ? '#ff1744' : '#ffee00';
    this.drawCenteredText('FRENZY X2 SCORE', 60, 24, color, game.width);
  }

  /** Feature 18: banner shown on the first play of a new calendar day. */
  drawLoginStreakBanner(game) {
    const banner = game.loginStreakBanner;
    if (!banner) return;
    this.drawCenteredText('WELCOME BACK', 60, 24, '#00e676', game.width);
    this.drawCenteredText(`DAY STREAK ${banner.streak}`, 92, 16, '#00e676', game.width);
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
    const { ctx } = this;
    const offset = game.shake ? game.shake.getOffset() : { x: 0, y: 0 };
    ctx.save();
    ctx.translate(offset.x, offset.y);
    this.drawPlayfieldBorder(game.width, game.height);
    this.drawAsteroids(game.asteroids);
    this.drawBullets(game.bullets, PALETTE.BULLET);
    this.drawBullets(game.ufoBullets, PALETTE.UFO_BULLET);
    this.drawUfo(game.ufo);
    this.drawPowerUps(game.powerups);
    if (game.ship) this.drawShip(game.ship, game.getShipColor ? game.getShipColor() : PALETTE.SHIP);
    if (game.ship) this.drawEnergyShield(game.ship, game.shield);
    if (game.ship && game.effects && game.effects.shield > 0) this.drawShieldRing(game.ship);
    this.drawParticles(game.particles);
    ctx.restore();

    if (game.shake && game.shake.flashAlpha > 0) {
      ctx.fillStyle = `rgba(255,255,255,${game.shake.flashAlpha.toFixed(2)})`;
      ctx.fillRect(0, 0, game.width, game.height);
    }

    this.drawHUD(game);
    if (game.effects) this.drawActiveEffects(game);
    if (game.toasts) this.drawToasts(game);
    if (game.waveRecap) this.drawWaveRecap(game);
    if (game.frenzy) this.drawFrenzyBanner(game);
    if (game.loginStreakBanner) this.drawLoginStreakBanner(game);
    if (game.state === STATES.PLAYING) this.drawThreatRadar(game);

    if (game.state === STATES.ATTRACT) {
      this.drawAttractMessages(game);
      this.drawLeaderboard(game);
      this.drawStardustShop(game);
      this.drawSkinSelector(game);
      this.drawDailyChallengeBest(game);
    }
    if (game.state === STATES.GAME_OVER) this.drawGameOverMessage(game);
    if (game.state === STATES.ENTER_NAME) this.drawNameEntry(game);
    if (game.debug) this.drawDebugOverlay(game, fps);
  }
}
