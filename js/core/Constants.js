// Central tunable constants for the game. Nothing here depends on the DOM,
// so this module is safe to import from unit tests.

export const CONFIG = {
  MAX_BULLETS: 10,
  BULLET_SPEED: 640, // px/s
  BULLET_RADIUS: 2,

  SHIP_RADIUS: 14,
  SHIP_TURN_SPEED: Math.PI * 2.2, // rad/s
  SHIP_THRUST_ACCEL: 380, // px/s^2
  SHIP_MAX_SPEED: 480, // px/s
  SHIP_MAX_FLAME_TIME: 0.6, // seconds of held thrust to reach max flame length
  RESPAWN_INVULNERABLE_TIME: 3, // seconds
  FIRE_COOLDOWN: 0.2, // seconds between shots

  STARTING_LIVES: 3,
  EXTRA_LIFE_SCORE: 10000,

  WAVE_START_ASTEROIDS: 4,
  ASTEROID_JAGGEDNESS: 0.4,
  ASTEROID_SIZES: {
    LARGE: { key: 'LARGE', radius: 50, speed: 60, score: 20 },
    MEDIUM: { key: 'MEDIUM', radius: 28, speed: 90, score: 50 },
    SMALL: { key: 'SMALL', radius: 14, speed: 140, score: 100 },
  },

  UFO_MIN_INTERVAL_MS: 30000,
  UFO_INTERVAL_JITTER_MS: 20000,
  UFO_LARGE: { radius: 22, speed: 80, score: 200, fireIntervalMs: 1500 },
  UFO_SMALL: { radius: 12, speed: 160, score: 1000, fireIntervalMs: 900 },
  UFO_BOSS: { radius: 42, speed: 45, score: 5000, fireIntervalMs: 700, hitPoints: 6 },
  UFO_BULLET_SPEED: 420,

  HYPERSPACE_DEATH_CHANCE: 0.1,
  HYPERSPACE_COOLDOWN: 1.0,

  PARTICLE_COUNT_SHIP: 16,
  PARTICLE_COUNT_ASTEROID: 8,
  PARTICLE_LIFE: 1.2,

  COMBO_WINDOW_S: 1.2, // seconds allowed between kills to keep the chain alive
  COMBO_MAX_MULTIPLIER: 8,

  POWER_UP_DROP_CHANCE: 0.18,
  POWER_UP_TTL_S: 10,
  POWER_UP_EFFECT_DURATION_S: 8,
  POWER_UP_SHIELD_DURATION_S: 10,
  POWER_UP_MAGNET_RANGE: 260,

  SHAKE_DURATION_S: 0.25,
  SHAKE_MAGNITUDE: {
    LARGE: 9,
    MEDIUM: 5,
    SMALL: 2,
    SHIP: 14,
    UFO_LARGE: 7,
    UFO_SMALL: 5,
    UFO_BOSS: 12,
  },
  FLASH_DURATION_S: 0.12,

  WAVE_CLEAR_RECAP_S: 2.5,
  WAVE_CLEAR_BONUS_PER_WAVE: 100,

  GRAZE_MARGIN_PX: 16,
  GRAZE_BONUS: 25,

  FRENZY_WAVE_INTERVAL: 3,
  FRENZY_DURATION_S: 10,
  FRENZY_SCORE_MULTIPLIER: 2,
  FRENZY_EXTRA_ASTEROIDS: 3,

  BOSS_WAVE_INTERVAL: 5,

  SHIELD_ENERGY_MAX: 100,
  SHIELD_DRAIN_PER_S: 34, // energy drained per second while the shield is held on
  SHIELD_REGEN_PER_S: 18, // energy regenerated per second while the shield is off
  SHIELD_HIT_COST: 40, // extra energy consumed to absorb one hit
  SHIELD_OVERHEAT_COOLDOWN_S: 3, // lockout after energy hits zero (overheat)

  VOLATILE_ASTEROID_CHANCE: 0.12, // odds a freshly spawned wave asteroid is volatile
  VOLATILE_CHAIN_RADIUS: 150, // px - how far a chain blast reaches to catch neighbors

  MILESTONE_FLASH_S: 0.4, // celebratory freeze-flash duration for extra life / new high score
  MILESTONE_FIREWORK_COUNT: 5,
};

// RGB triples matching the neon palette in RenderingSystem, used for particle bursts.
export const PARTICLE_COLORS = {
  SHIP: [0, 229, 255],
  LARGE: [124, 77, 255],
  MEDIUM: [0, 230, 118],
  SMALL: [255, 64, 129],
  UFO_LARGE: [57, 255, 20],
  UFO_SMALL: [24, 255, 255],
  UFO_BOSS: [255, 23, 68],
};

export const STATES = Object.freeze({
  ATTRACT: 'ATTRACT',
  PLAYING: 'PLAYING',
  GAME_OVER: 'GAME_OVER',
  ENTER_NAME: 'ENTER_NAME',
});
