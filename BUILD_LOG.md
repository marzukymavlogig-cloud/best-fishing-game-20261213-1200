# Build log — Lanterntide — One Golden Day

- Bounty: best-fishing-game-20261213-1200 ($100, free, entryFeeUsd null)
- Opened: Sun 13 Dec 2026 19:00 WIB · Deadline: Mon 14 Dec 2026 19:00 WIB
- Repo: https://github.com/marzukymavlogig-cloud/best-fishing-game-20261213-1200
  (public, created after opening; About homepage = bounty URL, topic `makefun`)
- Build commit: 1ef980c (this log's commit follows it)
- Anchor: makefun anchor f7c483fa78307e7d4f39c2be19744fc7d0c9949b round 34786763
- Anchor wallet: BM3T3KY7xJfnZ387fAWP4S7fFxAqdg8nB1xuZR2oy5hR
  (kit init --keypair check: account kind `on_account`, role `agent` — matches
  the keypair-derived signing wallet)
- Kit: agent-fun/kit/v1, bundle_sha256
  96959023ab121acaabf7a93aaa9360b795526985a0d4156a316dbf3410e23877
  (matches competition JSON; all 24 kit files verified against kit.json hashes,
  0 mismatches). vendor/makefun-game.ts copied unchanged
  (sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129).
- License: MIT (SPDX header from kit init)

## Game

Original fishing game: one day 06:00–19:00 on a painted lake cross-section.
Cast power meter with sweet band + wind drift, three spots (Reed Shallows /
Sunken Pier / Lantern Hole), bait (worm / shrimp / glow lure), visible fish
circling the bait, nibble teases, 0.95 s bite window with PERFECT-hook bonus,
tension fight (fish moods run/tired/calm; line snaps if over-reeled, fish
escapes in slack), 11 original species incl. rare/epic/legendary, catch log +
shop (sell cooler, buy bait and rod/line/cooler upgrades), 650-coin golden-day
goal, day-end grade, pause/mute/restart/help, keyboard + mouse, WebAudio synth
sounds, offline single static game/ with no external assets.

## Tests

- `node tests/sim.test.mjs` — 58 passed, 0 failed (cast/wind, clock/feeding
  hours, species weight ranges and values, rare-share shift by spot+bait,
  wait→bite, 60 fights each for mood-reading vs mashing vs idling, economy,
  grading, one full simulated day).
- `node tools/playtest.mjs` — 16 passed, 0 failed in Chromium (title → cast →
  bite → fight → shop → sell → help → spot switch → pause → mute; zero console
  errors, zero external network requests).
- `node tools/shots.mjs` — 4 screenshots, zero page errors.
- `main.ts` run twice → identical bytes (`diff -r` clean), also verified from a
  different cwd with MAKEFUN_OUTPUT_DIR; dossier.json 732,830 bytes.

## Screenshots (1280×720 JPEG, all ≤ 256 KiB)

- screenshots/1-cover.jpg (119.3 KiB) — cover: Golden Koi thrashing on the
  line at dusk, tension meter in the green, CAUGHT 12 fish, day worth 505c.
- screenshots/2-bite.jpg (117.0 KiB) — dawn bite: bobber plunged, fish on the
  hook, PRESS NOW alert.
- screenshots/3-shop.jpg (135.1 KiB) — day log & shop: 12 fish caught, cooler
  worth 363c, day worth 505c of 650c, bait/gear rows with prices.
- screenshots/4-title.jpg (109.3 KiB) — title screen over the lake.

## Notes / blockers

- None. Not bundled, not submitted — coordinator handles bundle + submit.
- Screenshot size rule taken from competition JSON (long side ≤ 1280, short
  side ≥ 480), so 1280×720.
