# SANDSTONE DUEL

A complete two-player fighting game for make.fun's
`best-two-player-fighting-game-20261129-1200` bounty. Two fighters share one
keyboard in a bright sandstone courtyard at noon — and the floor is falling.

## Fighters

- **BRAM, the Stone Mason** — big, slow, hits like a quarry. Teal tunic,
  yellow belt. Heavy close-range punches, Bedrock Slam special.
- **KITE, the Wind Dancer** — small, fast, far-reaching ribbons. Crimson
  dress, white sash. Quick flicks, Gale Kick, Cyclone Ribbon special.

## How to play

Open `game/index.html` in a desktop browser (no network needed, no build
step). Click or press Enter to fight. Best of 3 — first to 2 rounds. The
timer is 60 seconds; if it runs out, the healthier fighter takes the round.

| | P1 (BRAM) | P2 (KITE) |
|---|---|---|
| Move | A / D | Arrow Left / Right |
| Jump | W | Arrow Up |
| Block | S | Arrow Down |
| Jab | F | K |
| Heavy | G | L |
| Special (50 meter) | H | ; |

Meter builds when you land hits and when you block. Every 15 seconds one
edge tile of the floor crumbles away and the arena narrows — get caught
outside the new edge and you take damage and tumble back to the middle.

## Feel

Hitstop on every landed hit (heavier on heavy/special), screen shake, hit
sparks, floating damage numbers, block flashes, KO slow-motion with a zoom
and a big K.O. banner. Sound is synthesized live with WebAudio — no audio
files. Press M to mute the drum loop.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/index.html` — the page. `game/src/` — one job per file:
  `config.js` (tuning), `moves.js` (the move list), `input.js` (keyboard +
  mouse + input buffer), `fighter.js` (fighter state machine),
  `physics.js` (hitbox overlap + edge-fall rule), `stage.js` (the courtyard
  + crumbling-floor hazard), `render.js` (fighters, HUD, effects, screens),
  `audio.js` (WebAudio synth), `shots.js` (deterministic screenshot
  setups), `main.js` (game loop + match state machine).
- `screenshots/` — four real renders of the game: the KO cover, a mid-fight
  exchange, the special + hazard, and the result screen.

## Screenshots

Capture them from the live game with `?shot=ko|fight|special|result` —
each one drives the real game state into that moment.
