# Architecture Overview

## Modules
- **`src/input.js`** — Captures keyboard events, normalizes keys, prevents default scrolling, exposes `getMoveAxis()`, and triggers one-shot callbacks (`onPause`, `onRestart`, `onSelectSlot`, `onUse`).
- **`src/audio.js`** — Lazily initializes Web Audio API `AudioContext` and synthesizes all sound effects procedurally with a mute toggle (`M`).
- **`src/levels.js`** — Defines `TILE_SIZE = 40`, grid dimensions (`24×13`), and data-driven definitions for Level 1 & Level 2.
- **`src/game.js`** — Owns the fixed-timestep loop (`1/60s`, clamped `dt <= 0.05s`), state machine, AABB collision, physics, equipment deployment, particle/lighting effects, and HUD rendering.

## Rendering
Logical canvas size is `960×540`, scaled cleanly by `devicePixelRatio` (capped at `2x`).
