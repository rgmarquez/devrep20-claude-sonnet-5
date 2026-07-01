import { CONFIG, STATES, PARTICLE_COLORS } from './Constants.js';
import { Ship } from '../entities/Ship.js';
import { Asteroid } from '../entities/Asteroid.js';
import { Bullet } from '../entities/Bullet.js';
import { Ufo } from '../entities/Ufo.js';
import { Particle } from '../entities/Particle.js';
import { PhysicsSystem } from '../systems/PhysicsSystem.js';
import { CollisionSystem } from '../systems/CollisionSystem.js';
import { RenderingSystem } from '../systems/RenderingSystem.js';
import { ComboSystem } from '../systems/ComboSystem.js';
import { randRange, circlesOverlap } from '../utils/math.js';

/** Top-level orchestrator: owns state machine, entity lists, and game rules. */
export class Game {
  constructor(canvas, input, audio, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;
    this.input = input;
    this.audio = audio;
    this.ui = ui;
    this.renderer = new RenderingSystem(this.ctx);

    this.state = STATES.ATTRACT;
    this.score = 0;
    this.highScore = 0;
    this.lives = CONFIG.STARTING_LIVES;
    this.credits = 0;
    this.wave = 0;
    this.extraLivesAwarded = 0;

    this.ship = null;
    this.asteroids = [];
    this.bullets = [];
    this.ufoBullets = [];
    this.particles = [];
    this.ufo = null;
    this.ufoSpawnTimer = this._nextUfoInterval();
    this.respawnTimer = undefined;
    this.gameOverTimer = 0;

    this.debug = false;
    this.stepMode = false;
    this.combo = new ComboSystem();

    this._spawnAttractAsteroids();
  }

  _nextUfoInterval() {
    return CONFIG.UFO_MIN_INTERVAL_MS + randRange(0, CONFIG.UFO_INTERVAL_JITTER_MS);
  }

  _spawnAttractAsteroids() {
    this.asteroids = [];
    for (let i = 0; i < 6; i++) this.asteroids.push(Asteroid.randomEdgeSpawn('LARGE', this.width, this.height));
  }

  startNewGame() {
    if (this.credits <= 0) return;
    this.credits -= 1;
    this.score = 0;
    this.lives = CONFIG.STARTING_LIVES;
    this.extraLivesAwarded = 0;
    this.wave = 0;
    this.bullets = [];
    this.ufoBullets = [];
    this.particles = [];
    this.ufo = null;
    this.ufoSpawnTimer = this._nextUfoInterval();
    this.respawnTimer = undefined;
    this.ship = new Ship(this.width / 2, this.height / 2);
    this._spawnWave();
    this.state = STATES.PLAYING;
    this.combo.reset();
  }

  _spawnWave() {
    this.wave += 1;
    this.asteroids = [];
    const count = CONFIG.WAVE_START_ASTEROIDS + (this.wave - 1);
    for (let i = 0; i < count; i++) this.asteroids.push(Asteroid.randomEdgeSpawn('LARGE', this.width, this.height));
  }

  // --- Main frame entry point -------------------------------------------------
  tick(dt) {
    this._handleGlobalInput();

    const paused = this.state === STATES.PLAYING && this.stepMode && !this.input.consumePressed('KeyN');
    if (!paused) {
      if (this.state === STATES.ATTRACT) this._updateAttract(dt);
      else if (this.state === STATES.PLAYING) this._updatePlaying(dt);
      else if (this.state === STATES.GAME_OVER) this._updateGameOver(dt);
    }

    this.highScore = Math.max(this.highScore, this.score);
    this.ui.updateTitle(this.score);
    const fps = dt > 0 ? 1 / dt : 0;
    this.renderer.render(this, fps);
  }

  _handleGlobalInput() {
    if (this.input.consumePressed('KeyG')) this.debug = !this.debug;
    if (this.input.consumePressed('KeyT')) this.stepMode = !this.stepMode;
    if (this.input.consumePressed('KeyC')) {
      this.credits += 1;
      this.audio.resume();
    }
    if (this.input.consumePressed('Digit1') && this.state !== STATES.PLAYING) {
      this.startNewGame();
    }
  }

  _updateAttract(dt) {
    this.asteroids.forEach((a) => a.update(dt, this.width, this.height));
  }

  _updateGameOver(dt) {
    this.gameOverTimer -= dt;
    if (this.gameOverTimer <= 0) {
      this.state = STATES.ATTRACT;
      this.ship = null;
      this.ufo = null;
      this.bullets = [];
      this.ufoBullets = [];
      this.particles = [];
      this._spawnAttractAsteroids();
    }
  }

  _updatePlaying(dt) {
    if (this.ship && this.ship.alive) {
      this.ship.rotate(this.input.rotateDirection, dt);
      if (this.input.thrusting) {
        this.ship.applyThrust(dt);
        this.audio.startThrust();
      } else {
        this.ship.releaseThrust();
        this.audio.stopThrust();
      }
      if (this.input.firing && this.ship.canFire() && this.bullets.length < CONFIG.MAX_BULLETS) {
        this._fireBullet(this.ship, true);
      }
      if (this.input.consumePressed('KeyH') && this.ship.canHyperspace()) {
        this._hyperspace();
      }
    } else {
      this._handleRespawn(dt);
    }

    PhysicsSystem.update(this, dt);
    this.combo.update(dt);

    this.ufoSpawnTimer -= dt * 1000;
    if (!this.ufo && this.ufoSpawnTimer <= 0) this._spawnUfo();
    if (this.ufo) {
      this.ufo.age = (this.ufo.age || 0) + dt * 1000;
      if (this.ufo.age > this.ufo.maxAge) {
        this.audio.stopSaucer();
        this.ufo = null;
        this.ufoSpawnTimer = this._nextUfoInterval();
      } else if (this.ufo.readyToFire()) {
        this._ufoFire();
      }
    }

    this._resolveCollisions(CollisionSystem.detect(this));

    if (this.asteroids.length === 0 && !this.ufo) this._spawnWave();

    if (this.score >= (this.extraLivesAwarded + 1) * CONFIG.EXTRA_LIFE_SCORE) {
      this.lives += 1;
      this.extraLivesAwarded += 1;
      this.audio.playExtraLife();
    }
  }

  _fireBullet(source, isPlayer) {
    const diag = Math.hypot(this.width, this.height);
    const bullet = new Bullet(source.x, source.y, source.angle ?? 0, isPlayer, diag);
    this.bullets.push(bullet);
    if (isPlayer) {
      source.resetFireCooldown();
      this.audio.playFire();
    }
  }

  _hyperspace() {
    this.ship.hyperspaceCooldown = CONFIG.HYPERSPACE_COOLDOWN;
    this.ship.x = randRange(0, this.width);
    this.ship.y = randRange(0, this.height);
    this.audio.playHyperspace();
    if (Math.random() < CONFIG.HYPERSPACE_DEATH_CHANCE) this._killShip();
  }

  _handleRespawn(dt) {
    if (this.respawnTimer === undefined) return;
    this.respawnTimer -= dt;
    if (this.respawnTimer <= 0) {
      const safeZone = { x: this.width / 2, y: this.height / 2, radius: 90 };
      const blocked = this.asteroids.some((a) => circlesOverlap(safeZone, a));
      if (!blocked) {
        this.ship = new Ship(this.width / 2, this.height / 2);
        this.respawnTimer = undefined;
      }
    }
  }

  _spawnUfo() {
    const sizeKey = Math.random() < Math.min(0.6, this.score / 20000) ? 'SMALL' : 'LARGE';
    const fromLeft = Math.random() < 0.5;
    const x = fromLeft ? 0 : this.width;
    const y = randRange(this.height * 0.15, this.height * 0.85);
    this.ufo = new Ufo(sizeKey, x, y, this.width, this.height);
    this.ufo.age = 0;
    this.ufo.maxAge = 20000;
    this.audio.startSaucer(sizeKey);
  }

  _ufoFire() {
    const target = this.ship && this.ship.alive ? this.ship : null;
    const angle = this.ufo.getFireAngle(target);
    const diag = Math.hypot(this.width, this.height);
    this.ufoBullets.push(new Bullet(this.ufo.x, this.ufo.y, angle, false, diag));
    this.ufo.resetFireTimer();
  }

  _resolveCollisions(events) {
    const hitBullets = new Set();
    const destroyed = new Set();

    events.bulletAsteroidHits.forEach(({ bullet, asteroid }) => {
      if (hitBullets.has(bullet) || destroyed.has(asteroid)) return;
      hitBullets.add(bullet);
      destroyed.add(asteroid);
      bullet.life = 0;
      this.score += asteroid.score * this.combo.multiplier;
      this.combo.registerKill();
    });

    events.ufoBulletAsteroidHits.forEach(({ bullet, asteroid }) => {
      if (hitBullets.has(bullet) || destroyed.has(asteroid)) return;
      hitBullets.add(bullet);
      destroyed.add(asteroid);
      bullet.life = 0;
    });

    if (destroyed.size > 0) {
      const children = [];
      destroyed.forEach((asteroid) => {
        this.particles.push(
          ...Particle.burst(
            asteroid.x,
            asteroid.y,
            CONFIG.PARTICLE_COUNT_ASTEROID,
            CONFIG.PARTICLE_LIFE,
            PARTICLE_COLORS[asteroid.sizeKey],
          ),
        );
        this.audio.playExplosion(asteroid.sizeKey);
        children.push(...Asteroid.split(asteroid));
      });
      this.asteroids = this.asteroids.filter((a) => !destroyed.has(a)).concat(children);
    }

    if (events.bulletUfoHit && this.ufo) {
      events.bulletUfoHit.life = 0;
      this.score += this.ufo.score * this.combo.multiplier;
      this.combo.registerKill();
      this.particles.push(
        ...Particle.burst(
          this.ufo.x,
          this.ufo.y,
          CONFIG.PARTICLE_COUNT_ASTEROID,
          CONFIG.PARTICLE_LIFE,
          PARTICLE_COLORS[this.ufo.sizeKey === 'SMALL' ? 'UFO_SMALL' : 'UFO_LARGE'],
        ),
      );
      this.audio.stopSaucer();
      this.ufo = null;
      this.ufoSpawnTimer = this._nextUfoInterval();
    }

    if ((events.shipAsteroidHit || events.shipUfoHit || events.shipUfoBulletHit) && this.ship && this.ship.alive) {
      if (events.shipUfoBulletHit) events.shipUfoBulletHit.life = 0;
      this._killShip();
    }

    this.bullets = this.bullets.filter((b) => !b.isDead);
    this.ufoBullets = this.ufoBullets.filter((b) => !b.isDead);
  }

  _killShip() {
    if (!this.ship || !this.ship.alive) return;
    this.ship.alive = false;
    this.particles.push(
      ...Particle.burst(this.ship.x, this.ship.y, CONFIG.PARTICLE_COUNT_SHIP, CONFIG.PARTICLE_LIFE, PARTICLE_COLORS.SHIP),
    );
    this.audio.playShipExplosion();
    this.audio.stopThrust();
    this.lives -= 1;
    if (this.lives <= 0) this._gameOver();
    else this.respawnTimer = 2;
  }

  _gameOver() {
    this.state = STATES.GAME_OVER;
    this.gameOverTimer = 5;
    this.audio.stopThrust();
    this.audio.stopSaucer();
  }
}
