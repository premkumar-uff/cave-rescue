# Cave Rescue

A simple, single-screen 2D HTML5 Canvas emergency rescue game.

## How to Play
Open `index.html` in Chrome (or any modern browser) and press **Space** or **E** to start.

## Controls
- **Move / Jump / Climb:** `WASD` or `Arrow Keys`
- **Select Equipment:** `1` (Rope) | `2` (Drill) | `3` (Medkit)
- **Use Equipment:** `Space` or `E`
- **Pause:** `P` | **Restart:** `R` | **Mute Audio:** `M`

## Files
- `index.html` — Opens the game in the browser
- `style.css` — Page layout and dark cave theme
- `src/game.js` — Main game loop, physics, collisions, HUD, lighting, and rescue logic
- `src/levels.js` — Level 1 (guided starter) and Level 2 (switches + strict resource cap)
- `src/input.js` — Keyboard controls
- `src/audio.js` — Procedural sound effects
- `phases.txt` — 26-phase roadmap
- `explainera.pdf` — Simple PDF guide explaining the game
