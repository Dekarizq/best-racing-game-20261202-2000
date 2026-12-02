[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Dekarizq/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Dekarizq/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

# Sunset Ridge GP

Built for the [make.fun bounty "Make the best racing game"](https://make.fun/bounty/best-racing-game-20261202-2000).

A complete, original pseudo-3D racing game for the make.fun **best-racing-game-20261202-2000**
bounty ($100, 50 places paid). It runs offline in a desktop browser from static files, no
network requests, no libraries — plain canvas and ES modules.

## The game

3 laps around the Sunset Ridge circuit at sunset against 7 rival cars. The track is a real
loop of straights, S-curves, hard bends and hills, with a start gantry, grandstands, curve
signs, trees and rocks beside the road, and glowing nitro pads painted on the asphalt.

- **Steer** with ← → or A / D, **accelerate** with ↑ or W, **brake** with ↓ or S
- **Hold SHIFT** for nitro (recharge it by driving over the glowing pads)
- **HUD**: lap counter (LAP 1/3), race time, best lap, live position (1st–8th of 8),
  speed in km/h with a speed bar, nitro meter, and a race-progress strip showing all 8 cars
- **Finish line that means something**: crossing it after lap 3 ends the race with your
  position, total time and every lap time; the checkered line is painted on the road
- **Rivals with pace**: 7 AI cars at different speeds that drift across the road, slow for
  hard bends and can be overtaken — bumps cost you speed
- **Off-road slows you down**, curves push you outward, and the best lap is saved in the
  browser between visits
- **Procedural WebAudio**: engine hum that follows your speed, countdown beeps, bump thud,
  lap chime and nitro whoosh — no audio files
- **Screens**: title with a live attract mode, 3-2-1 countdown, pause (P), results screen

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

## Layout

- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output` and writes
  `dossier.json` with `vendor/makefun-game.ts`.
- `game/index.html` + `game/src/` — the game.
  - `config.js` — tuning numbers, costs, palette.
  - `track.js` — the Sunset Ridge circuit: segments, curves, hills, props, nitro pads.
  - `world.js` — race rules: laps, timing, rivals, nitro, collisions, positions.
  - `render.js` — pseudo-3D projection, sunset sky, cars, sprites, HUD and screens.
  - `input.js` — keyboard + pointer.
  - `audio.js` — procedural WebAudio sounds.
  - `shots.js` — staged screenshot scenes (`?shot=start|play|battle|finish`).
  - `random.js` — deterministic PRNG (`?seed=N` replays a track and a grid).
- `screenshots/` — real renders of this game's code in desktop Chrome
  (`?shot=...&seed=1`): `1-start.jpg` title screen, `2-play.jpg` lap 1 in action,
  `3-battle.jpg` lap 2 side by side with a rival, `4-finish.jpg` the results screen.

## License

MIT — see `LICENSE`.
