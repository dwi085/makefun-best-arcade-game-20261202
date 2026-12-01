# Emberfall — Keeper of the Last Light

[![Prize](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fmake.fun%2Fapi%2Fcompetitions%2Fbest-arcade-game-20261201-2000&query=%24.rewardAmount&prefix=%24&suffix=%20USDC%20prize&label=prize&color=orange)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Entries](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fmake.fun%2Fapi%2Fcompetitions%2Fbest-arcade-game-20261201-2000&query=%24.submissionCount&label=entries&color=blue)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Bounty status](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fmake.fun%2Fapi%2Fcompetitions%2Fbest-arcade-game-20261201-2000&query=%24.status&label=make.fun%20bounty&color=green)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original one-screen arcade game built for the
[make.fun "Make the best arcade game" bounty](https://make.fun/bounty/best-arcade-game-20261201-2000)
($100, top 50 share). It runs offline in a desktop browser from static files —
no network requests, no libraries, no build step.

## The game

Night is falling and the embers are slipping from the sky. You are the
**Wisp-Keeper**, guardian of the last light. Glide along the ground with your
lantern and catch the falling embers before they hit the dark earth — but
dodge the **void shards**, jagged crystals that cost a life on touch.

- **Catch embers** to score: 10 points times your combo step. Catch in a row
  and the combo climbs (up to x8); let an ember hit the ground and the combo
  breaks.
- **Every 12 embers** the wave climbs: embers fall faster, spawn quicker, and
  more shards appear. Clearing a wave pays a +50 bonus.
- **Power-ups** drift down rarely: **Aegis** (a shield that shatters one
  shard), **Slow** (time crawls for 8 seconds), **Magnet** (embers bend
  toward your lantern for 8 seconds).
- **3 lives.** A shard costs one life — unless your Aegis shield eats it
  (+25 points). Lose all three and the light fades: the game-over screen
  shows your final score, the wave you reached, and your best.

One screen shows it all: the score at the top, lives as lantern flames in
the top-left corner, the wave number top-right, and a game over with the
final score.

## Controls

| Key / mouse | Action |
| --- | --- |
| ← → or A / D, or mouse | Move the keeper |
| Enter / click | Start, and play again after game over |
| P | Pause |
| M | Mute |
| R | Restart after game over |

## Sound

Every sound is synthesized live with WebAudio — a catch pluck that rises in
pitch with your combo, a low thud for a shard hit, a chime for power-ups, a
fanfare for a new wave, and a descending line for game over. No audio files.

## Play it

```sh
# serve the game folder with any static server, then open it in Chrome
npx serve game
# or: python3 -m http.server --directory game 8080
```

Open `game/index.html` and press Enter.

Screenshot scenes can be opened directly (used to take the screenshots in
`screenshots/`): `game/index.html?shot=title`, `?shot=play`,
`?shot=powerup`, `?shot=over`.

## Layout

```
main.ts                  Node 22 entrypoint: copies game/ + screenshots/ to
                         /output and writes /output/dossier.json
vendor/makefun-game.ts   make.fun dossier library, copied from the kit unchanged
game/
  index.html             the page
  style.css              page chrome around the canvas
  src/config.js          tuning: speeds, spawn rates, scoring, waves
  src/audio.js           WebAudio synth sound engine
  src/input.js           keyboard + mouse input
  src/world.js           falling things, spawner, particles, keeper state
  src/render.js          all canvas drawing, HUD, title / pause / game over
  src/main.js            game loop, states, scoring, collisions
screenshots/            1-title, 2-gameplay, 3-powerup, 4-gameover
```

## License

MIT — see [LICENSE](LICENSE).
