# Striker Showdown

[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/ahmed1813544/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/ahmed1813544/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

An original 2D five-a-side soccer game for the [make.fun "Make the best soccer game" bounty](https://make.fun/bounty/best-soccer-game-20261207-1600). Static files only — no build step, no network requests. Open `game/index.html` in desktop Chrome and play.

## The match

**Azure Strikers** (blue) vs **Crimson Rovers** (red), two real minutes, five a side including goalkeepers. You control the blue player marked with the yellow arrow; control switches automatically to the blue outfield player best placed to play the ball.

- **Move:** WASD or arrow keys
- **Shoot:** SPACE (aims at the far goal; shots lift off the turf)
- **Pass:** X, or click anywhere on the pitch to pass toward that spot
- **Sprint:** SHIFT — drains stamina (the bar under your player); ease off to recover it
- **Pause:** P · **Mute:** M · **Restart after full time:** R

The computer Rovers chase, press, dribble, pass and shoot when in range; their keeper shadows the ball along his line. Defenders can tackle the ball loose. Goals trigger a celebration banner, a whistle and a crowd roar, then a kickoff. When the clock hits 00:00 the full-time screen shows the result plus shots and passes.

## How it is built

Plain canvas 2D, split into one file per job under `game/src/`:

| File | Job |
| --- | --- |
| `config.js` | Pitch, teams, formations, physics and clock constants |
| `input.js` | Keyboard and mouse state |
| `audio.js` | Synthesised whistle, boot thump and crowd bed (WebAudio, no files) |
| `physics.js` | Ball friction, wall bounces, dribbling, shooting, passing, tackles |
| `teams.js` | Squad setup, formations, stamina, and the opponent AI |
| `match.js` | Match phases, clock, score, goal detection, player switching |
| `render.js` | Stands and crowd, marked pitch, goals, kits, ball, scoreboard, screens |
| `main.js` | Game loop, title screen, pause/restart, screenshot presets |

`main.ts` at the repository root hands the entry in with the kit's `vendor/makefun-game.ts`. Run it locally with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`. Serve the game for play-testing with `node serve.ts` (http://localhost:8080).

## Screenshots

`1-cover.jpg` is the kickoff shape with both teams, both goals, the ball, the scoreboard and the clock. `2-goal.jpg` is a goal celebration. `3-fulltime.jpg` is the end-of-match screen. All three are real renders of this game's own code in headless Chrome.

## License

MIT — see [LICENSE](LICENSE).
