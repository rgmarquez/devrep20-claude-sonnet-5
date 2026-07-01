import { CONFIG } from '../core/Constants.js';

/**
 * Tracks the player's kill-chain multiplier (Feature 2: Combo Multiplier Chain).
 * Pure state machine, no DOM/timers, so it's trivially unit-testable.
 */
export class ComboSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.count = 0;
    this.timer = 0;
  }

  get multiplier() {
    return 1 + Math.min(this.count, CONFIG.COMBO_MAX_MULTIPLIER - 1);
  }

  /** Call once per player kill. Extends/increments the chain. */
  registerKill() {
    this.count += 1;
    this.timer = CONFIG.COMBO_WINDOW_S;
  }

  /** Call once per frame; drops the chain if the window elapses with no kill. */
  update(dt) {
    if (this.timer <= 0) return;
    this.timer -= dt;
    if (this.timer <= 0) this.reset();
  }
}
