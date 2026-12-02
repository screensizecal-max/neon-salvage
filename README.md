# Neon Salvage

A complete, original neon arcade game: pilot a small salvage drone through a
debris field, collect glowing energy orbs, dodge mines and chaser drones,
chain combos, and clear waves that get faster and denser. Three lives,
power-ups, a pulse blast, and a local high score.

Entered in make.fun's **"Make the best arcade game"** bounty ($100 in USDC).

## Run it

```sh
python3 -m http.server 8080 --directory game
```

Then open <http://localhost:8080> in desktop Chrome and press Enter (or
click) to start.

> Opening `game/index.html` directly with `file://` does not work: the game
> uses ES modules, which browsers block over `file://` for security. Serve
> it over HTTP as above — no build step, no network requests, everything
> is a local file.

## How to play

- **Move:** Arrow keys / WASD, or steer with the mouse (the drone follows
  your pointer).
- **Pulse blast:** Space or click — zaps every mine and chaser within range.
  3-second cooldown, shown in the bottom-left bar.
- **Goal:** collect the orbs shown in the wave quota (top centre) to clear
  the wave. Each wave spawns more mines and faster chasers.
- **Combo:** collect orbs without taking a hit to raise the multiplier,
  up to ×8. Overdrive doubles all points for 8 seconds.
- **Power-ups:** **S** shield (absorbs one hit), **M** magnet (pulls orbs
  in for 10 seconds), **×2** overdrive.
- **Lives:** 3, shown as drone icons in the top-right corner. A hit costs
  one life and resets the combo; the game ends at zero lives and the
  game-over card shows your final score.
- **P** pause · **M** sound on/off · your best score is saved in the
  browser (localStorage).

## Scoring

- Orb: 10 × combo (×2 during overdrive); big gold orbs are worth the same
  points but burst brighter.
- Pulse kill: +5 per hazard zapped.
- Wave clear bonus: 50 × wave number.

## Layout

- `main.ts` — Node 22 entry program: copies `game/` and `screenshots/`
  to `/output` and writes `dossier.json` (see the make.fun kit).
- `vendor/makefun-game.ts` — the kit's vendored library, copied verbatim.
- `game/index.html`, `game/style.css` — the page shell.
- `game/src/config.js` — all tuning numbers and colours.
- `game/src/rng.js` — deterministic RNG (stable screenshots).
- `game/src/state.js` — the saveable run state and best-score storage.
- `game/src/world.js` — the simulation: drone, orbs, mines, chasers,
  power-ups, waves, pulse, collisions.
- `game/src/render.js` — all drawing, including the HUD and the
  title / pause / game-over cards.
- `game/src/input.js` — keyboard and mouse.
- `game/src/audio.js` — synthesized WebAudio sounds, no audio files.
- `game/src/shots.js` — deterministic staged scenes for the screenshots.
- `game/src/main.js` — the fixed-step loop and wiring.
- `shots.json` — the four screenshot scenes.
- `screenshots/` — real renders of the game in desktop Chrome.

## License

MIT — see `LICENSE`.
