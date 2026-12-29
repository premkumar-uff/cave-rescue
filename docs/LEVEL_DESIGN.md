# Level Design Notes

## Tile Legend (`src/levels.js`)
| Symbol | Meaning |
| --- | --- |
| `#` | Solid cave wall |
| `B` | Breakable cracked boulder (clear with `[2]` Drill) |
| `.` | Open cavern air |
| `S` | Rescuer spawn point |
| `E` | Extraction exit beacon (activates once all explorers are saved) |
| `X` | Trapped explorer (rescue with `[3]` Medkit) |

## Level Progression
- **Level 1 — Guided Descent:** Generous charges (`R:6 D:6 M:4`), `110s` O₂ timer, in-world prompts for Rope, Drill, and Medkit.
- **Level 2 — Pressure Vault:** Strict charge cap (`R:3 D:3 M:3`), `95s` O₂ timer, plus `GATE A` blast door switch and `VENT B` gas vent shut-off switch.
