import { CONFIG, STATES, PARTICLE_COLORS } from './Constants.js';
import { Ship } from '../entities/Ship.js';
import { Asteroid } from '../entities/Asteroid.js';
import { Bullet } from '../entities/Bullet.js';
import { Ufo } from '../entities/Ufo.js';
import { Particle } from '../entities/Particle.js';
import { PowerUp, POWER_UP_TYPES } from '../entities/PowerUp.js';
import { PhysicsSystem } from '../systems/PhysicsSystem.js';
import { CollisionSystem } from '../systems/CollisionSystem.js';
import { RenderingSystem } from '../systems/RenderingSystem.js';
import { ComboSystem } from '../systems/ComboSystem.js';
import { ShakeSystem } from '../systems/ShakeSystem.js';
import { GrazeSystem } from '../systems/GrazeSystem.js';
import { ShieldSystem } from '../systems/ShieldSystem.js';
import { LeaderboardManager } from '../managers/LeaderboardManager.js';
import { AchievementsManager, ACHIEVEMENTS } from '../managers/AchievementsManager.js';
import { StardustManager, PERKS } from '../managers/StardustManager.js';
import { SkinManager } from '../managers/SkinManager.js';
import { LoginStreakManager } from '../managers/LoginStreakManager.js';
import { SHIP_SKINS, getUnlockedSkins, getSkinById } from '../entities/ShipSkins.js';
import { randRange, randInt, circlesOverlap, distance } from '../utils/math.js';
import { computeDangerLevel, pulseIntervalMs } from '../utils/danger.js';
import { mulberry32, getDailyDateKey, seedFromDateKey, withSeededRandom } from '../utils/seededRandom.js';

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
    this.highScoreAtRunStart = 0;
    this.highScoreBeaten = false;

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
    this.fireCooldownMultiplier = 1;
    this.combo = new ComboSystem();
    this.frenzy = null;
    this.shake = new ShakeSystem();
    this.graze = new GrazeSystem(CONFIG.GRAZE_MARGIN_PX);
    this.shield = new ShieldSystem();
    this.leaderboard = new LeaderboardManager();
    this.dailyLeaderboard = new LeaderboardManager(undefined, `asteroids_daily_leaderboard_v1_${getDailyDateKey()}`);
    this.isDaily = false;
    this.achievements = new AchievementsManager();
    this.stardust = new StardustManager();
    this.skins = new SkinManager();
    this.loginStreak = new LoginStreakManager();
    this.toasts = [];
    this.stats = { asteroidKills: 0, ufoKills: 0, powerupsCollected: 0 };
    this.waveRecap = null;
    this.nameEntry = null;
    this.powerups = [];
    this.effects = { rapidFire: 0, spreadShot: 0, shield: 0, magnet: 0 };
    this.musicPulseTimer = 0;

    this._applyLoginStreakReward();
    this._spawnAttractAsteroids();
  }

  /** Feature 18: grants a small bonus on the first play of a new calendar day. */
  _applyLoginStreakReward() {
    const { rewarded, streak } = this.loginStreak.checkIn();
    if (!rewarded) return;
    this.credits += 1;
    this.stardust.earn(20 * Math.min(streak, 5));
    this.loginStreakBanner = { streak, timer: 5 };
  }

  _nextUfoInterval() {
    return CONFIG.UFO_MIN_INTERVAL_MS + randRange(0, CONFIG.UFO_INTERVAL_JITTER_MS);
  }

  _spawnAttractAsteroids() {
    this.asteroids = [];
    for (let i = 0; i < 6; i++) this.asteroids.push(Asteroid.randomEdgeSpawn('LARGE', this.width, this.height));
  }

  startNewGame(daily = false) {
    if (this.credits <= 0) return;
    this.credits -= 1;
    this.score = 0;
    this.lives = CONFIG.STARTING_LIVES + this.stardust.getLevel(PERKS.EXTRA_LIFE.id);
    this.fireCooldownMultiplier = 1 - 0.15 * this.stardust.getLevel(PERKS.FASTER_FIRE.id);
    this.extraLivesAwarded = 0;
    this.highScoreAtRunStart = this.highScore;
    this.highScoreBeaten = false;
    this.wave = 0;
    this.bullets = [];
    this.ufoBullets = [];
    this.particles = [];
    this.ufo = null;
    this.ufoSpawnTimer = this._nextUfoInterval();
    this.respawnTimer = undefined;
    this.ship = new Ship(this.width / 2, this.height / 2);
    this.isDaily = daily;
    if (daily) {
      const dateKey = getDailyDateKey();
      this.dailyLeaderboard = new LeaderboardManager(undefined, `asteroids_daily_leaderboard_v1_${dateKey}`);
      const rng = mulberry32(seedFromDateKey(dateKey));
      withSeededRandom(rng, () => this._spawnWave());
      this.toasts.push({ text: 'DAILY CHALLENGE', timer: 2.5 });
    } else {
      this._spawnWave();
    }
    this.state = STATES.PLAYING;
    this.combo.reset();
    this.waveRecap = null;
    this.frenzy = null;
    this.powerups = [];
    this.effects = { rapidFire: 0, spreadShot: 0, shield: 0, magnet: 0 };
    this.shield.reset();
  }

  _spawnWave() {
    this.wave += 1;
    this.asteroids = [];
    const count = CONFIG.WAVE_START_ASTEROIDS + (this.wave - 1);
    for (let i = 0; i < count; i++) this.asteroids.push(this._spawnWaveAsteroid('LARGE'));
    if (this.wave >= 5) this._unlockAchievement(ACHIEVEMENTS.SURVIVOR);

    if (this.wave % CONFIG.FRENZY_WAVE_INTERVAL === 0) {
      for (let i = 0; i < CONFIG.FRENZY_EXTRA_ASTEROIDS; i++) {
        this.asteroids.push(this._spawnWaveAsteroid('MEDIUM'));
      }
      this.frenzy = { timer: CONFIG.FRENZY_DURATION_S };
      this.toasts.push({ text: 'FRENZY MODE', timer: 2.5 });
    }

    if (this.wave % CONFIG.BOSS_WAVE_INTERVAL === 0) {
      this._spawnBoss();
    }
  }

  /** Feature 17: freshly spawned wave asteroids have a small chance to be volatile (chain-reaction). */
  _spawnWaveAsteroid(sizeKey) {
    const asteroid = Asteroid.randomEdgeSpawn(sizeKey, this.width, this.height);
    if (Math.random() < CONFIG.VOLATILE_ASTEROID_CHANCE) asteroid.volatile = true;
    return asteroid;
  }

  _scoreMultiplier() {
    return this.combo.multiplier * (this.frenzy ? CONFIG.FRENZY_SCORE_MULTIPLIER : 1);
  }

  _unlockAchievement(achievement) {
    if (this.achievements.unlock(achievement.id)) {
      this.toasts.push({ text: 'ACHIEVEMENT ' + achievement.label, timer: 3 });
    }
  }

  // --- Main frame entry point -------------------------------------------------
  tick(dt) {
    this._handleGlobalInput();

    const paused = this.state === STATES.PLAYING && this.stepMode && !this.input.consumePressed('KeyN');
    if (!paused) {
      if (this.state === STATES.ATTRACT) this._updateAttract(dt);
      else if (this.state === STATES.PLAYING) this._updatePlaying(dt);
      else if (this.state === STATES.GAME_OVER) this._updateGameOver(dt);
      else if (this.state === STATES.ENTER_NAME) this._updateEnterName();
    }

    this.highScore = Math.max(this.highScore, this.score);
    this.ui.updateTitle(this.score);
    this._updateMusic(dt);
    if (this.loginStreakBanner) {
      this.loginStreakBanner.timer -= dt;
      if (this.loginStreakBanner.timer <= 0) this.loginStreakBanner = null;
    }
    const fps = dt > 0 ? 1 / dt : 0;
    this.renderer.render(this, fps);
  }

  /** Feature 13: Dynamic Adaptive Music - drone loudness/brightness and pulse tempo track danger. */
  _updateMusic(dt) {
    if (!this.audio.ctx) return;
    const danger = computeDangerLevel({
      ship: this.state === STATES.PLAYING ? this.ship : null,
      asteroids: this.asteroids,
      ufo: this.ufo,
      width: this.width,
      height: this.height,
    });
    this.audio.setMusicIntensity(danger);
    this.musicPulseTimer -= dt * 1000;
    if (this.musicPulseTimer <= 0) {
      this.audio.playMusicPulse(danger);
      this.musicPulseTimer = pulseIntervalMs(danger);
    }
  }

  _handleGlobalInput() {
    if (this.input.consumePressed('KeyG')) this.debug = !this.debug;
    if (this.input.consumePressed('KeyT')) this.stepMode = !this.stepMode;
    if (this.input.consumePressed('KeyC')) {
      this.credits += 1;
      this.audio.resume();
      this.audio.startMusic();
    }
    if (this.state === STATES.ATTRACT) {
      if (this.input.consumePressed('KeyE')) this.stardust.purchase(PERKS.EXTRA_LIFE);
      if (this.input.consumePressed('KeyF')) this.stardust.purchase(PERKS.FASTER_FIRE);
      if (this.input.consumePressed('KeyK')) this._cycleSkin();
    }
    if (this.input.consumePressed('Digit1') && (this.state === STATES.ATTRACT || this.state === STATES.GAME_OVER)) {
      this.startNewGame();
    }
    if (this.input.consumePressed('KeyD') && (this.state === STATES.ATTRACT || this.state === STATES.GAME_OVER)) {
      this.startNewGame(true);
    }
  }

  _updateAttract(dt) {
    this.asteroids.forEach((a) => a.update(dt, this.width, this.height));
  }

  _cycleSkin() {
    const unlocked = getUnlockedSkins(this);
    const currentIndex = unlocked.findIndex((s) => s.id === this.skins.selectedId);
    const next = unlocked[(currentIndex + 1 + unlocked.length) % unlocked.length];
    this.skins.select(next.id);
  }

  getShipColor() {
    const unlocked = getUnlockedSkins(this);
    const skin = getSkinById(this.skins.selectedId);
    return unlocked.some((s) => s.id === skin.id) ? skin.color : SHIP_SKINS[0].color;
  }

  /** Feature 15: routes score submission to the daily leaderboard while a daily challenge run is active. */
  _activeLeaderboard() {
    return this.isDaily ? this.dailyLeaderboard : this.leaderboard;
  }

  _updateEnterName() {
    const entry = this.nameEntry;
    if (!entry) return;
    if (this.input.consumePressed('ArrowUp')) {
      entry.initials[entry.slot] = this._cycleLetter(entry.initials[entry.slot], 1);
    }
    if (this.input.consumePressed('ArrowDown')) {
      entry.initials[entry.slot] = this._cycleLetter(entry.initials[entry.slot], -1);
    }
    if (this.input.consumePressed('ArrowLeft')) entry.slot = Math.max(0, entry.slot - 1);
    if (this.input.consumePressed('ArrowRight')) entry.slot = Math.min(2, entry.slot + 1);
    if (this.input.consumePressed('Space')) {
      if (entry.slot < 2) {
        entry.slot += 1;
      } else {
        this._activeLeaderboard().submit(entry.initials.join(''), Math.round(this.score));
        this.nameEntry = null;
        this.state = STATES.ATTRACT;
        this.ship = null;
        this._spawnAttractAsteroids();
      }
    }
  }

  _cycleLetter(letter, dir) {
    const A = 'A'.charCodeAt(0);
    const code = letter.charCodeAt(0) - A;
    const next = (code + dir + 26) % 26;
    return String.fromCharCode(A + next);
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
        this._spawnEngineTrail();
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
      this.shield.update(dt, this.input.isDown('KeyB'));
    } else {
      this._handleRespawn(dt);
      this.shield.update(dt, false);
    }

    PhysicsSystem.update(this, dt);
    this.combo.update(dt);
    this.shake.update(dt);
    if (this.frenzy) {
      this.frenzy.timer -= dt;
      if (this.frenzy.timer <= 0) this.frenzy = null;
    }
    this.toasts.forEach((t) => (t.timer -= dt));
    this.toasts = this.toasts.filter((t) => t.timer > 0);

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

    this._updateGraze();

    this._updatePowerUps(dt);

    if (this.waveRecap) {
      this.waveRecap.timer -= dt;
      if (this.waveRecap.timer <= 0) {
        this.waveRecap = null;
        this._spawnWave();
      }
    } else if (this.asteroids.length === 0 && !this.ufo) {
      const bonus = this.wave * CONFIG.WAVE_CLEAR_BONUS_PER_WAVE;
      this.score += bonus;
      this.waveRecap = { timer: CONFIG.WAVE_CLEAR_RECAP_S, wave: this.wave, bonus };
    }

    if (this.score >= (this.extraLivesAwarded + 1) * CONFIG.EXTRA_LIFE_SCORE) {
      this.lives += 1;
      this.extraLivesAwarded += 1;
      this.audio.playExtraLife();
      this._triggerMilestoneFanfare('EXTRA LIFE');
    }

    if (!this.highScoreBeaten && this.highScoreAtRunStart > 0 && this.score > this.highScoreAtRunStart) {
      this.highScoreBeaten = true;
      this._triggerMilestoneFanfare('NEW HIGH SCORE');
    }
  }

  /** Feature 19: vector fireworks + sound sting + brief flash for extra-life/high-score milestones. */
  _triggerMilestoneFanfare(label) {
    this.shake.triggerFlash(CONFIG.MILESTONE_FLASH_S);
    this.audio.playMilestone();
    this.toasts.push({ text: label, timer: 3 });
    for (let i = 0; i < CONFIG.MILESTONE_FIREWORK_COUNT; i++) {
      const x = randRange(this.width * 0.15, this.width * 0.85);
      const y = randRange(this.height * 0.15, this.height * 0.6);
      const color = [randInt(120, 255), randInt(120, 255), randInt(120, 255)];
      this.particles.push(...Particle.burst(x, y, 16, 1.0, color));
    }
  }

  _updateGraze() {
    if (!this.ship || !this.ship.alive || this.ship.isInvulnerable) return;
    const hazards = [...this.asteroids, ...this.ufoBullets];
    const grazed = this.graze.detect(this.ship, hazards);
    if (grazed.length > 0) {
      this.score += CONFIG.GRAZE_BONUS * grazed.length;
      this.shake.trigger(3);
      this.audio.playGraze();
    }
  }

  _updatePowerUps(dt) {
    for (const key of Object.keys(this.effects)) {
      if (this.effects[key] > 0) this.effects[key] = Math.max(0, this.effects[key] - dt);
    }

    this.powerups.forEach((p) => {
      if (this.effects.magnet > 0 && this.ship && this.ship.alive && distance(p, this.ship) < CONFIG.POWER_UP_MAGNET_RANGE) {
        p.attractTo(this.ship, dt);
      }
      p.update(dt, this.width, this.height);
    });

    if (this.ship && this.ship.alive) {
      this.powerups = this.powerups.filter((p) => {
        if (circlesOverlap(this.ship, p)) {
          this._applyPowerUp(p.type);
          return false;
        }
        return true;
      });
    }

    this.powerups = this.powerups.filter((p) => !p.isDead);
  }

  _applyPowerUp(type) {
    if (type === POWER_UP_TYPES.RAPID_FIRE) this.effects.rapidFire = CONFIG.POWER_UP_EFFECT_DURATION_S;
    else if (type === POWER_UP_TYPES.SPREAD_SHOT) this.effects.spreadShot = CONFIG.POWER_UP_EFFECT_DURATION_S;
    else if (type === POWER_UP_TYPES.SHIELD) this.effects.shield = CONFIG.POWER_UP_SHIELD_DURATION_S;
    else if (type === POWER_UP_TYPES.MAGNET) this.effects.magnet = CONFIG.POWER_UP_EFFECT_DURATION_S;
    this.audio.playPowerUp();
    this.stats.powerupsCollected += 1;
    if (this.stats.powerupsCollected >= 10) this._unlockAchievement(ACHIEVEMENTS.COLLECTOR);
  }

  _maybeDropPowerUp(x, y) {
    if (Math.random() < CONFIG.POWER_UP_DROP_CHANCE) {
      this.powerups.push(new PowerUp(x, y, PowerUp.randomType()));
    }
  }

  _fireBullet(source, isPlayer) {
    const diag = Math.hypot(this.width, this.height);
    const baseAngle = source.angle ?? 0;
    const spread = isPlayer && this.effects.spreadShot > 0;
    const angles = spread ? [baseAngle - 0.28, baseAngle, baseAngle + 0.28] : [baseAngle];
    angles.forEach((angle) => {
      if (this.bullets.length >= CONFIG.MAX_BULLETS) return;
      this.bullets.push(new Bullet(source.x, source.y, angle, isPlayer, diag));
    });
    if (isPlayer) {
      const baseCooldown = this.effects.rapidFire > 0 ? CONFIG.FIRE_COOLDOWN / 2 : CONFIG.FIRE_COOLDOWN;
      source.fireCooldown = baseCooldown * (this.fireCooldownMultiplier ?? 1);
      this.audio.playFire();
    }
  }

  /** Feature 14: spawns a couple of dim particles behind the ship each tick while thrusting. */
  _spawnEngineTrail() {
    if (this.particles.length > 400) return;
    this.particles.push(Particle.engineTrail(this.ship.x, this.ship.y, this.ship.angle));
    this.particles.push(Particle.engineTrail(this.ship.x, this.ship.y, this.ship.angle));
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

  _spawnBoss() {
    const fromLeft = Math.random() < 0.5;
    const x = fromLeft ? 0 : this.width;
    const y = this.height / 2;
    this.ufo = new Ufo('BOSS', x, y, this.width, this.height);
    this.ufo.age = 0;
    this.ufo.maxAge = 45000;
    this.audio.startSaucer('BOSS');
    this.toasts.push({ text: 'MOTHERSHIP INBOUND', timer: 3 });
  }

  _ufoFire() {
    const target = this.ship && this.ship.alive ? this.ship : null;
    const diag = Math.hypot(this.width, this.height);
    this.ufo.getFireAngles(target).forEach((angle) => {
      this.ufoBullets.push(new Bullet(this.ufo.x, this.ufo.y, angle, false, diag));
    });
    this.ufo.resetFireTimer();
  }

  /**
   * Feature 17: any volatile asteroid already marked for destruction chain-blasts nearby
   * asteroids into the same destroyed set (which may itself cascade if a chained rock is
   * also volatile). Returns the total bonus score earned from chained kills.
   */
  _expandChainReactions(destroyed, playerKills) {
    let bonus = 0;
    let frontier = Array.from(destroyed).filter((a) => a.volatile);
    while (frontier.length > 0) {
      const next = [];
      frontier.forEach((source) => {
        this.particles.push(...Particle.burst(source.x, source.y, 14, 0.5, [255, 145, 0]));
        this.shake.trigger(CONFIG.SHAKE_MAGNITUDE.MEDIUM * 1.5);
        this.asteroids.forEach((candidate) => {
          if (destroyed.has(candidate)) return;
          const dist = Math.hypot(candidate.x - source.x, candidate.y - source.y);
          if (dist <= CONFIG.VOLATILE_CHAIN_RADIUS) {
            destroyed.add(candidate);
            playerKills.add(candidate);
            bonus += candidate.score;
            this.combo.registerKill();
            if (candidate.volatile) next.push(candidate);
          }
        });
      });
      frontier = next;
    }
    if (bonus > 0) this.toasts.push({ text: 'CHAIN REACTION', timer: 1.5 });
    return bonus;
  }

  _resolveCollisions(events) {
    const hitBullets = new Set();
    const destroyed = new Set();
    const playerKills = new Set();

    events.bulletAsteroidHits.forEach(({ bullet, asteroid }) => {
      if (hitBullets.has(bullet) || destroyed.has(asteroid)) return;
      hitBullets.add(bullet);
      destroyed.add(asteroid);
      playerKills.add(asteroid);
      bullet.life = 0;
      this.score += asteroid.score * this._scoreMultiplier();
      this.combo.registerKill();
      if (this.combo.multiplier >= CONFIG.COMBO_MAX_MULTIPLIER) this._unlockAchievement(ACHIEVEMENTS.SHARPSHOOTER);
    });

    events.ufoBulletAsteroidHits.forEach(({ bullet, asteroid }) => {
      if (hitBullets.has(bullet) || destroyed.has(asteroid)) return;
      hitBullets.add(bullet);
      destroyed.add(asteroid);
      bullet.life = 0;
    });

    const chainBonus = this._expandChainReactions(destroyed, playerKills);
    if (chainBonus > 0) this.score += chainBonus * this._scoreMultiplier();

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
        this.shake.trigger(CONFIG.SHAKE_MAGNITUDE[asteroid.sizeKey]);
        if (playerKills.has(asteroid)) this._maybeDropPowerUp(asteroid.x, asteroid.y);
      });
      this.stats.asteroidKills += playerKills.size;
      if (playerKills.size > 0 && this.stats.asteroidKills === playerKills.size) {
        this._unlockAchievement(ACHIEVEMENTS.FIRST_BLOOD);
      }
      this.asteroids = this.asteroids.filter((a) => !destroyed.has(a)).concat(children);
    }

    if (events.bulletUfoHit && this.ufo) {
      events.bulletUfoHit.life = 0;
      const destroyedBoss = this.ufo.takeHit();
      this.particles.push(
        ...Particle.burst(events.bulletUfoHit.x, events.bulletUfoHit.y, 4, 0.4, PARTICLE_COLORS.UFO_BOSS),
      );
      if (!destroyedBoss) {
        this.audio.playExplosion('SMALL');
      } else {
        this.score += this.ufo.score * this._scoreMultiplier();
        this.combo.registerKill();
        const ufoColorKey = this.ufo.sizeKey === 'SMALL' ? 'UFO_SMALL' : this.ufo.sizeKey === 'BOSS' ? 'UFO_BOSS' : 'UFO_LARGE';
        this.particles.push(
          ...Particle.burst(this.ufo.x, this.ufo.y, CONFIG.PARTICLE_COUNT_ASTEROID * 2, CONFIG.PARTICLE_LIFE, PARTICLE_COLORS[ufoColorKey]),
        );
        this.audio.stopSaucer();
        const shakeKey = this.ufo.sizeKey === 'SMALL' ? 'UFO_SMALL' : this.ufo.sizeKey === 'BOSS' ? 'UFO_BOSS' : 'UFO_LARGE';
        this.shake.trigger(CONFIG.SHAKE_MAGNITUDE[shakeKey]);
        this._maybeDropPowerUp(events.bulletUfoHit.x, events.bulletUfoHit.y);
        this.stats.ufoKills += 1;
        if (this.stats.ufoKills === 1) this._unlockAchievement(ACHIEVEMENTS.UFO_HUNTER);
        this.ufo = null;
        this.ufoSpawnTimer = this._nextUfoInterval();
      }
    }

    if ((events.shipAsteroidHit || events.shipUfoHit || events.shipUfoBulletHit) && this.ship && this.ship.alive) {
      if (events.shipUfoBulletHit) events.shipUfoBulletHit.life = 0;
      if (this.shield.absorbHit()) {
        this.particles.push(...Particle.burst(this.ship.x, this.ship.y, 10, 0.3, [0, 255, 200]));
        this.audio.playShieldBreak();
      } else if (this.effects.shield > 0) {
        this.effects.shield = 0;
        this.particles.push(...Particle.burst(this.ship.x, this.ship.y, 12, CONFIG.PARTICLE_LIFE, [0, 229, 255]));
        this.audio.playShieldBreak();
      } else {
        this._killShip();
      }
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
    this.shake.trigger(CONFIG.SHAKE_MAGNITUDE.SHIP);
    this.lives -= 1;
    if (this.lives <= 0) this._gameOver();
    else this.respawnTimer = 2;
  }

  _gameOver() {
    const earned = Math.floor(this.score / 50) + this.wave * 5;
    this.stardust.earn(earned);
    if (this._activeLeaderboard().qualifies(Math.round(this.score))) {
      this.state = STATES.ENTER_NAME;
      this.nameEntry = { initials: ['A', 'A', 'A'], slot: 0 };
    } else {
      this.state = STATES.GAME_OVER;
      this.gameOverTimer = 5;
    }
    this.audio.stopThrust();
    this.audio.stopSaucer();
  }
}
