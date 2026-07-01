/**
 * Bridges game state to the surrounding DOM (page title, cursor).
 * Kept separate from RenderingSystem, which only draws to the canvas.
 */
export class UIManager {
  constructor(doc = document) {
    this.doc = doc;
  }

  updateTitle(score) {
    this.doc.title = score > 0 ? `Asteroids - ${score}` : 'Asteroids';
  }
}
