# lantern-tide

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/lhj289902417-glitch/lantern-tide/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/lhj289902417-glitch/lantern-tide/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Lantern Tide** — a dawn-to-dusk fishing day in one cove. Charge your cast,
watch the bobber through the nibbles, strike on the red **!**, then fight the
fish in with a tension needle: too slack and it shakes free, too tight and the
line snaps, and it surges when you least want it to. Twelve invented species
from Pale Minnow to the Gilded Leviathan, deeper water and better bait for
rarer fish, a catch log that counts every fish and coin, day quests, and a
shop for bait, rod, line and lantern upgrades. The sun crosses the sky as your
day clock; legends only stir near dusk. All art is drawn on a canvas and every
sound — plucked strings, lapping water, splashes — is synthesized with
WebAudio. No assets, no network, no fonts to load.

## How to play

- **Hold Space / mouse** — charge the cast, release to throw (gold = deep water)
- **Space / click** on the red **!** — strike and hook the fish
- **Hold** to reel, keep the needle in the green; **release** when it surges
- **1–4** swap bait · **B** shop · **L** catch log · **P** pause · **M** mute

## Run it

Play in a browser by serving the `game/` folder with any static server, e.g.:

```sh
cd game && python3 -m http.server 8000
# then open http://localhost:8000/
```

Build the competition output (copies `game/` and `screenshots/` and writes
`dossier.json`):

```sh
MAKEFUN_OUTPUT_DIR=./out node main.ts
```

Staged scenes for screenshots live behind URL parameters:
`?scene=cover`, `?scene=reel`, `?scene=catch`, `?scene=shop`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
