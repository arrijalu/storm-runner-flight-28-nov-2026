[![make.fun - best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/arrijalu/storm-runner-flight-28-nov-2026/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/arrijalu/storm-runner-flight-28-nov-2026/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)

# Storm Runner

A storm-chase flight game for the browser: you fly a light aircraft through a
front of towering cumulonimbus, threading gaps, reading the instruments and
holding the line between the squall and the ground. Static files, keyboard and
mouse, no network.

An entry for **Make the best flight game** on make.fun
(https://make.fun/bounty/best-flight-game-20261126-0057).

## Layout

```
main.ts                 entrypoint: copies game/ + screenshots/ to $MAKEFUN_OUTPUT_DIR and writes dossier.json
vendor/makefun-game.ts  the kit's dossier builder, unchanged
game/                   the game: index.html and the modules it loads
screenshots/            3-4 renders of the game running in Chrome
serve.ts                tiny static server for local play
```

## Run it

```bash
node serve.ts                 # http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Node 22.18 or later.

## License

MIT — see LICENSE.