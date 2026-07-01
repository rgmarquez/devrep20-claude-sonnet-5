import { Game } from './core/Game.js';
import { GameLoop } from './core/GameLoop.js';
import { InputManager } from './managers/InputManager.js';
import { AudioManager } from './managers/AudioManager.js';
import { UIManager } from './managers/UIManager.js';

function boot() {
  const canvas = document.getElementById('game');
  // Playfield is sized once to the window at startup and never resized.
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const input = new InputManager(window);
  const audio = new AudioManager();
  const ui = new UIManager(document);
  const game = new Game(canvas, input, audio, ui);

  const loop = new GameLoop((dt) => game.tick(dt));
  loop.start();

  // Expose for debugging / Playwright-driven visual tests.
  window.__game = game;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
