# TUMBLEWORKS — Physics Sandbox

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Erwinsays12/makefun-tumbleworks/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Erwinsays12/makefun-tumbleworks/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

**Build it. Break it. Build it better.** An original 2D physics sandbox game
for the [make.fun best physics sandbox game bounty](https://make.fun/c/best-physics-sandbox-game-20261129-0300):
a custom rigid-body engine (circles and boxes, SAT collision, impulse solver
with restitution and friction), ten build tools, three scored challenges, and
synthesised WebAudio sounds. Plain static files — no libraries, no network,
no media files.

## How to play

Serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) and play in desktop Chrome.

- **Click** to spawn the selected part, **drag with Plank** to draw wooden
  beams, **Grab** to drag and fling parts, **Pin** to freeze a part in
  mid-air, **Bomb** to blow things up, **Erase** to remove.
- **Tools:** Ball, Crate, Plank, Wheel, Domino, Balloon, Grab, Pin, Bomb, Erase.
- **Materials:** wood, steel, rubber, stone, glass, balloon, gold — each with
  its own density, bounce and grip.
- **Controls:** Space pauses, C clears the yard, G toggles gravity, and the
  wind slider blows everything sideways.
- **Challenges (footer):** Topple the Tower (100 pts), Basket Shot (150 pts),
  Domino Run (200 pts). Win one and confetti falls.

## File layout

- `game/index.html` — page, toolbar, canvas, challenge panel.
- `game/src/config.js` — world constants, material and tool tables.
- `game/src/physics.js` — the rigid-body engine.
- `game/src/world.js` — world state, particles, starter yard, demo scenes.
- `game/src/render.js` — sky, hills, ground, per-material drawing.
- `game/src/input.js` — pointer and keyboard play.
- `game/src/audio.js` — synthesised WebAudio effects.
- `game/src/challenges.js` — the three challenges.
- `game/src/main.js` — fixed-step loop, HUD, wiring.
- `game/src/random.js` — seeded RNG for deterministic scenes.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
