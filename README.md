# Turkey Run — outrun the farmer before Thanksgiving

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![Rank](https://make.fun/badge/turkey-run-game-01/laowu199377/turkey-run-game-01/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![Reward](https://make.fun/badge/turkey-run-game-01/laowu199377/turkey-run-game-01/reward.svg)](https://make.fun/c/turkey-run-game-01)

Thanksgiving is coming and the farmer is coming for you. You are the turkey:
run 1500 m across the farm to the forest and escape before he catches you.

## How it plays

- **You run on your own** — the world scrolls left and the turkey keeps going.
- **Jump** with Space / ↑ / W (or click / tap) — clear fences, hay bales,
  ovens and the carving knife on the ground.
- **Duck** with ↓ / S (hold) — slip under the low hanging branches.
- **Corn** pays points: +10 a cob, +25 for a golden cob. Grabbing corn also
  pushes the farmer back — he is always gaining on you, and every stumble
  lets him close in. If he reaches you, dinner is served.
- **Three lives.** Hit an obstacle and you lose one and stumble (the farmer
  surges forward); lose all three and you are caught.
- **Reach the forest at 1500 m to escape** and win. The run gets faster as
  you level up every 12 seconds, so the farm gets meaner the further you get.
- **P** pauses. **Space** starts, and starts again.

The farm is seeded, so a run is the same every time from the same seed, and
the best score is kept in your browser.

## The view

A golden-hour farm at sunset: a low sun, drifting clouds, layered hills, a
red barn, a turning windmill, pumpkins, trees and falling leaves. The turkey
runs, flaps and ducks; the farmer chases from the left with his straw hat and
his reaching arm. The HUD shows score, distance to the forest, level, corn
and hearts, plus a warning when the farmer is close and a progress bar to
the forest.

## Run it

No build step, no network, no library — plain ES modules and a 2D canvas.

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Open the page, press Space, and run.
