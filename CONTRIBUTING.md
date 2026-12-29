# Contributing to Cave Rescue

Thanks for checking out **Cave Rescue**!

## Running Locally
No build step is required. Open `index.html` directly in a browser or serve the folder with any static server:

```bash
python -m http.server 8000
```

## File Responsibilities
- `src/input.js` — Keyboard input handling and action triggers.
- `src/audio.js` — Procedural Web Audio sound effects and mute toggle.
- `src/levels.js` — Single-screen tile maps, switches, doors, gas vents, prompts, and resource caps.
- `src/game.js` — State machine, physics, collision, equipment logic, lighting, particles, and HUD rendering.
