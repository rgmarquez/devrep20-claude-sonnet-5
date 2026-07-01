# Asteroids (Vector, Browser JavaScript)

A colorful-free, faithful-to-1979 vector remake of *Asteroids*, built with
zero dependencies: native ES modules, Canvas 2D, and the Web Audio API.

## Running the game

```bash
python3 -m http.server 8100
```

Then open `http://localhost:8100/` in a browser.

## Controls

| Key          | Action              |
|--------------|---------------------|
| ArrowLeft/Right | Rotate ship       |
| ArrowUp      | Thrust              |
| Space        | Fire                |
| C            | Insert coin (credit)|
| 1            | Start game          |
| H            | Hyperspace          |
| G            | Toggle debug overlay (hitboxes, FPS) |
| T            | Toggle single-step test mode |
| N            | Advance one tick while single-step mode is active |

## Project layout

```
index.html
js/
  main.js            Entry point
  core/              Game, GameLoop, Constants
  entities/          Ship, Asteroid, Bullet, Ufo, Particle
  systems/           Physics, Collision, Rendering
  managers/          Input, Audio, UI
  utils/             math helpers, vector font
assets/              (no external assets; graphics/audio generated at runtime)
tests/               Unit tests for pure game logic
```

## Running tests

Unit tests use Node's built-in test runner (Node 18+) and cover the
DOM-independent logic (math helpers, entity physics, asteroid splitting,
collision detection) — not rendering/input/audio, which require a browser.

```bash
npm test
# or directly:
node --test tests/*.test.js
```

## Manual/visual testing

Because this is a canvas-rendered game, gameplay and rendering correctness
were additionally verified with Playwright screenshots against the running
server, exercising: attract mode, coin/start, ship rotation/thrust/fire,
hyperspace, and the debug overlay (`G`) which draws collision circles and
live entity counts for visual verification.
