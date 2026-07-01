import { CONFIG } from '../core/Constants.js';
import { randRange } from '../utils/math.js';

/**
 * Tracks camera-shake and screen-flash "juice" state (Feature 4).
 * Pure timers/values only; RenderingSystem reads them to offset the draw.
 */
export class ShakeSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.timer = 0;
    this.magnitude = 0;
    this.flashTimer = 0;
    this.flashDuration = CONFIG.FLASH_DURATION_S;
  }

  trigger(magnitude) {
    this.magnitude = Math.max(this.magnitude, magnitude);
    this.timer = CONFIG.SHAKE_DURATION_S;
    this._setFlash(CONFIG.FLASH_DURATION_S);
  }

  /** Feature 19: a longer, camera-shake-free flash used for celebratory milestones. */
  triggerFlash(duration) {
    this._setFlash(duration);
  }

  _setFlash(duration) {
    if (duration >= this.flashTimer) {
      this.flashDuration = duration;
      this.flashTimer = duration;
    }
  }

  update(dt) {
    if (this.timer > 0) {
      this.timer = Math.max(0, this.timer - dt);
      if (this.timer === 0) this.magnitude = 0;
    }
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
  }

  /** Current random offset to apply to the world draw, decaying with the timer. */
  getOffset() {
    if (this.timer <= 0) return { x: 0, y: 0 };
    const strength = this.magnitude * (this.timer / CONFIG.SHAKE_DURATION_S);
    return { x: randRange(-strength, strength), y: randRange(-strength, strength) };
  }

  get flashAlpha() {
    if (this.flashTimer <= 0) return 0;
    return 0.35 * (this.flashTimer / (this.flashDuration || CONFIG.FLASH_DURATION_S));
  }
}
