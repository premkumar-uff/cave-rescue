# Cave Rescue

A single-screen 2D HTML5 Canvas / JavaScript emergency rescue game.

## How to Play
Open `index.html` in any modern browser.

### Controls
- **Move / Jump / Climb:** `WASD` or `Arrow Keys`
- **Select Equipment:** `1` (Rope), `2` (Drill), `3` (Medkit)
- **Use Equipment / Confirm:** `Space` or `E`
- **Pause:** `P`
- **Restart Level:** `R`
- **Mute Audio:** `M`

## Levels
1. **Level 1 — Guided Descent:** Starter stage with in-world prompts teaching Rope, Drill, and Medkit rescue mechanics.
2. **Level 2 — Pressure Vault:** Combines secondary environment switches (blast door & gas vent shut-off) with a strict equipment charge cap.

## Project Structure
```text
cave rescue/
├── index.html
├── style.css
├── src/
│   ├── audio.js
│   ├── input.js
│   ├── levels.js
│   └── game.js
├── phases.txt
└── README.md
```

## Documentation
- [`docs/CONTROLS.md`](docs/CONTROLS.md) — Keyboard quick reference
- [`docs/EQUIPMENT.md`](docs/EQUIPMENT.md) — Equipment charges and Level 2 cap tips
- [`docs/LEVEL_DESIGN.md`](docs/LEVEL_DESIGN.md) — Tile legend and stage progression
- [`docs/AUDIO.md`](docs/AUDIO.md) — Procedural Web Audio SFX reference
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Module layout and rendering specs

## Roadmap
All 26 phases documented in [`phases.txt`](phases.txt) are complete and committed to GitHub.
