# Top-Down 3D Endless Shooter

A lightweight Three.js prototype where you kite waves of melee enemies across a bounded 3D arena while your character auto-aims and fires at the nearest threat.

## Features

- **Core wave loop**: enemies scale up in count and HP as waves progress, with hit-flash/scale feedback, death cleanup, scoring, and a brief wave-clear countdown.
- **Responsive controls**: keyboard movement (`WASD` / Arrow keys) kept completely separate from the analog NippleJS touch joystick.
- **Minimal HUD & game states**: health bar, wave counter, score, damage vignette, pause menu (`P` / `Esc`), and Game Over overlay with quick restart (`R` / `Enter` or button).
- **Zero-asset arena floor**: procedural HTML5 canvas grid texture, soft PCF shadows, and visible perimeter boundaries.

## Controls

| Action | Control |
| --- | --- |
| Move | `WASD` or Arrow keys (or touch joystick on mobile/narrow screens) |
| Aim & Fire | Automatic toward the nearest enemy |
| Pause / Resume | `P`, `Esc`, or the top-right pause button |
| Restart (Game Over) | `R`, `Enter`, or the Restart button |

## Quick Start

Because this project uses ES modules, serve it over HTTP rather than opening `index.html` directly via `file://`:

```bash
python -m http.server 8000
```

Then open <http://localhost:8000> in your browser. All local paths (`src/main.js`, `lib/nipplejs.min.js`) are relative, so it also works cleanly on subpath hosts like GitHub Pages (`/Shooter-game/`).

## Project Notes

- This is a lightweight prototype built with placeholder primitives (cubes and spheres), no bundler or build step, and Three.js `0.160.0` loaded via CDN import map (with `nipplejs` vendored locally under `lib/`).
- Design notes, roadmap, technical details, and testing notes live in [`docs/`](docs/README.md).

## License

This project is licensed under the [MIT License](LICENSE).
