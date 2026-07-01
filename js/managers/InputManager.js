/**
 * Tracks raw keyboard state and turns key presses into game intents.
 * Exposes both "held" state (rotation/thrust/fire) and one-shot "pressed"
 * events (coin, start, hyperspace, debug toggles) so a key repeat from the
 * OS never fires more than one logical action.
 */
export class InputManager {
  constructor(target = window) {
    this.keysDown = new Set();
    this.oneShot = new Set();
    target.addEventListener('keydown', (e) => this._onKeyDown(e));
    target.addEventListener('keyup', (e) => this._onKeyUp(e));
  }

  _onKeyDown(e) {
    if (!this.keysDown.has(e.code)) this.oneShot.add(e.code);
    this.keysDown.add(e.code);
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(e.code)) e.preventDefault();
  }

  _onKeyUp(e) {
    this.keysDown.delete(e.code);
  }

  isDown(code) {
    return this.keysDown.has(code);
  }

  /** Returns true once per physical key press, then clears the flag. */
  consumePressed(code) {
    if (this.oneShot.has(code)) {
      this.oneShot.delete(code);
      return true;
    }
    return false;
  }

  get rotateDirection() {
    let dir = 0;
    if (this.isDown('ArrowLeft')) dir -= 1;
    if (this.isDown('ArrowRight')) dir += 1;
    return dir;
  }

  get thrusting() {
    return this.isDown('ArrowUp');
  }

  get firing() {
    return this.isDown('Space');
  }
}
