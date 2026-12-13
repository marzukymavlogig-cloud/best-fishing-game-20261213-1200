# Lanterntide — One Golden Day

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/marzukymavlogig-cloud/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/marzukymavlogig-cloud/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

One lake, one dock, one day from dawn to dusk. **Lanterntide** is an original
fishing game built for the make.fun bounty
**[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200)**:
charge a cast into three spots, watch fish circle your bait under the surface,
set the hook on the plunge, then fight every catch on a tension line that
snaps if you bully it. Sell the cooler, buy better bait and gear, and earn
**650 coins before the lantern is lit at 19:00**.

![Mid-fight: a Golden Koi on the line, tension in the green, 12 fish caught](screenshots/1-cover.jpg)

Everything runs offline in a desktop browser from this repo's own files:
vanilla JavaScript and canvas, no libraries, no network requests. The lake is
a painted cross-section — sky, dock and angler above, the underwater world
below — so the line and the fish are always in frame. Every pixel is drawn in
code and every sound (cast whoosh, splash, bite plip, reel clicks, line creak,
catch jingle, lapping water) is synthesised with WebAudio.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. Node 22+ for
`serve.ts` / `main.ts`; the game itself is plain static files.

| Input | Action |
| --- | --- |
| Hold + release Space / mouse | Charge and cast (golden band = sweet cast) |
| Space / click on the plunge | Set the hook (under 0.32 s = PERFECT, +25% value) |
| Hold / release Space / mouse | Reel in / ease off — keep tension in the green |
| 1 · 2 · 3 | Reed Shallows · Sunken Pier · Lantern Hole |
| Q | Cycle bait (worm / river shrimp / glow lure) |
| B | Day log & shop: sell the cooler, buy bait and gear |
| H | Help |
| P / M / R | Pause · mute · restart the day |

## The day

- **A cast that matters** — power meter with a sweet band, wind drift shown by
  the dock flag, and distance that reaches deeper, rarer water.
- **A bite you read** — fish visibly circle the bait, nibbles tease with small
  dips, and the real bite plunges the bobber with a 0.95 s window.
- **A fight, not a mash** — fish run, tire and surge; holding through a run
  spikes tension into the red and snaps the line, while slack lets it shake
  free. Better line widens the safe band; a better rod reels faster.
- **Eleven original species** — Pebble Minnow to the legendary Old Man of the
  Lake, each drawn to look like itself (bars, spots, scales, whiskers, plates),
  weighted by spot depth, bait, cast distance and the feeding hours at dawn
  and dusk.
- **A day worth counting** — every catch is logged with species, weight and
  value; the shop sells the cooler and stocks shrimp, glow lures, and rod /
  line / cooler upgrades that change the mechanics, not just the numbers.
- **A sky that keeps time** — 06:00 to 19:00 in one sitting: sun arc, drifting
  clouds, birds, glitter on the water, and the dock lantern lighting at dusk.
  The day ends with a grade from E to S.

![The bite: bobber plunging, fish on the hook](screenshots/2-bite.jpg)
![Day log and shop: what the day was worth](screenshots/3-shop.jpg)
![Title screen](screenshots/4-title.jpg)

## Layout

- `game/` — the playable game (`index.html` + `src/` ES modules: `config`,
  `random`, `sim`, `audio`, `render`, `shots`, `main`). No network, no libs.
- `main.ts` — the make.fun entry program: copies `game/` + `screenshots/` to
  `MAKEFUN_OUTPUT_DIR ?? /output` and writes `dossier.json` via
  `vendor/makefun-game.ts` (kit copy, unchanged). Two runs write identical bytes.
- `screenshots/` — four real renders (1280×720) from `?shot=` presets in
  `game/src/shots.js`, taken by `tools/shots.mjs` in Chromium.
- `tests/sim.test.mjs` — 58 Node checks over the pure simulation (cast, bite,
  mood-reading vs mashing vs idling across 60 fights each, species tables,
  economy, a full simulated day).
- `tools/playtest.mjs` — 16 browser checks driving the real game in Chromium
  (title → cast → bite → fight → shop → sell → help → spot → pause → mute),
  zero console errors, zero external network requests.

## Verify

```sh
node tests/sim.test.mjs
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed — see `LICENSE`.
