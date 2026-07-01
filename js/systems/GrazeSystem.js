import { distance } from '../utils/math.js';

/**
 * Detects "graze" events: a hazard passing just outside hit range of the ship.
 * Rewards risky flying (Feature 10). Each hazard instance is only graze-scored once.
 */
export class GrazeSystem {
  constructor(marginPx) {
    this.marginPx = marginPx;
    this._graded = new WeakSet();
  }

  /**
   * @param {{x:number,y:number,radius:number}} ship
   * @param {Array<{x:number,y:number,radius:number}>} hazards
   * @returns {Array} the hazards that triggered a fresh graze this call
   */
  detect(ship, hazards) {
    const grazed = [];
    for (const hazard of hazards) {
      if (this._graded.has(hazard)) continue;
      const dist = distance(ship, hazard);
      const hitRadius = ship.radius + hazard.radius;
      const grazeRadius = hitRadius + this.marginPx;
      if (dist < grazeRadius && dist >= hitRadius) {
        this._graded.add(hazard);
        grazed.push(hazard);
      }
    }
    return grazed;
  }
}
