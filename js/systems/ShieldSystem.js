import { CONFIG } from '../core/Constants.js';

/**
 * Feature 16: player-activated energy shield with an overheat mechanic.
 * Distinct from the timed Shield power-up (Feature 3): this is held down by
 * the player (key 'B'), drains while active, regenerates while off, and
 * locks out ("overheats") for a cooldown once fully drained.
 */
export class ShieldSystem {
  constructor() {
    this.energy = CONFIG.SHIELD_ENERGY_MAX;
    this.active = false;
    this.overheated = false;
    this.overheatTimer = 0;
  }

  /** Advances the meter each tick. `held` is whether the player is holding the shield key. */
  update(dt, held) {
    if (this.overheated) {
      this.active = false;
      this.overheatTimer -= dt;
      if (this.overheatTimer <= 0) this.overheated = false;
      return;
    }

    this.active = held && this.energy > 0;
    if (this.active) {
      this.energy = Math.max(0, this.energy - CONFIG.SHIELD_DRAIN_PER_S * dt);
      if (this.energy <= 0) this._triggerOverheat();
    } else {
      this.energy = Math.min(CONFIG.SHIELD_ENERGY_MAX, this.energy + CONFIG.SHIELD_REGEN_PER_S * dt);
    }
  }

  /** Call when a hit lands while the shield is active. Returns true if the hit was absorbed. */
  absorbHit() {
    if (!this.active) return false;
    this.energy = Math.max(0, this.energy - CONFIG.SHIELD_HIT_COST);
    if (this.energy <= 0) this._triggerOverheat();
    return true;
  }

  _triggerOverheat() {
    this.overheated = true;
    this.active = false;
    this.overheatTimer = CONFIG.SHIELD_OVERHEAT_COOLDOWN_S;
  }

  get energyFraction() {
    return this.energy / CONFIG.SHIELD_ENERGY_MAX;
  }

  reset() {
    this.energy = CONFIG.SHIELD_ENERGY_MAX;
    this.active = false;
    this.overheated = false;
    this.overheatTimer = 0;
  }
}
