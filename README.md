# Gobble Getaway — a turkey escape game

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Lxq516008/make-lxq-turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Lxq516008/make-lxq-turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

An entry for the [make.fun turkey escape game bounty](https://make.fun/bounty/turkey-run-game-01). Pip the turkey has heard the word "Thanksgiving" once too often. Farmer Hollis has a carving knife, a fork and a hot oven, and he is right behind. Run 1,600 metres through three stages and out of the kitchen's back door before he puts you in the roasting pan.

![Kitchen chase](screenshots/1-chase.jpg)

## The escape

- **Hollis Farmyard.** Fences, mud that slows you, laundry lines to duck under and hay wagons to flap over.
- **The Red Barn.** Pitchforks, rolling barrels, low beams and hay piles. The pace picks up.
- **The Hot Kitchen.** Ovens that glow "HOT!" and then blast flame along the floor, carving knives that drop from the rack as you pass, rolling pins and stock pots. The back door marked FREEDOM is at the end.

Farmer Hollis is a little faster than Pip, so standing still never works. He shouts, he raises his knife (a warning tells you whether to jump or duck) and throws it. If he catches up he grabs a feather. When he runs through the things you cleared he can trip, which wins you ground.

**Hiding.** Every so often there is a haystack, a hay pile or a pantry cupboard. Press E to hide. Hollis comes over with his lantern and looks around. While he faces your spot the suspicion meter fills, and if it fills he finds you. Wait until his back is turned, then sneak out with E. He is left scratching his head and you get a bonus.

You have 3 feathers (lives), up to 4 with pumpkin pie. Corn is worth points and golden corn gives a burst of speed. Close calls, sneaking away and getting out with feathers to spare all add to your score. An escape earns up to three stars. Your best score, stars and escapes are saved in the browser.

## Controls

| Keys / mouse | Action |
| --- | --- |
| Space, W, Up or left-click | Jump; press again in the air to flap once |
| Hold jump while falling | Glide |
| S or Down | Duck (or drop fast in the air) |
| Shift | Sprint (uses stamina) |
| E, F or right-click | Hide; press again to sneak out |
| P or Esc | Pause |
| M | Mute |
| Enter | Start (and restart from the end screen) |
| R | Restart from pause or the end screen |

## How to run

The game is static files under `game/` with no build step. Everything is drawn on a canvas in code, and every sound and the music are made with the Web Audio API. Nothing loads over the network.

```sh
node serve.ts          # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # the hand-in
```

The screenshots are real renders of the game. `game/index.html?shot=chase|title|hide|escape&seed=2` plays the real rules forward with a simple autopilot (`game/src/autopilot.js`) and holds the frame.

## Source layout

- `game/src/main.js` — page wiring, the fixed-step loop and the screen flow
- `game/src/run.js` — one run's rules: collisions, scoring, hiding, the farmer's attacks
- `game/src/turkey.js` — Pip's movement: jump, flap, glide, duck, sprint
- `game/src/farmer.js` — Farmer Hollis: chase, throw, search, trip, speech
- `game/src/level.js` — builds the seeded course for each stage
- `game/src/hazards.js` — obstacle kinds, the oven cycle and the falling knives
- `game/src/scenery.js`, `course.js`, `actors.js`, `hud.js`, `screens.js`, `render.js`, `paint.js` — drawing
- `game/src/audio.js` — synthesised sound effects and the chase tune
- `game/src/effects.js`, `save.js`, `input.js`, `random.js`, `config.js`, `shots.js` — juice, saves, input, seeded randomness, tuning and screenshot scenes

## License

MIT, see [LICENSE](LICENSE).
