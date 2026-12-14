# 16f the take-on at the boat's pier, and the map's sea            (fix card, by eye)
Model: Opus   Branch: studio/sea/16f-take-on-at-the-boat-pier   From: lights/main at 0f5c553e or later
Starts: now. Browser: yes (one of two; the Lighthouses fallen-tower card runs beside on 5341). About 50 turns: stop at 70.

## Why
16e (read its Result and after-merge note) made the guide offer a run she comes alongside first: on seed 12 the
boat's pier now goes at the creek's mouth (64,60..66,60). But `ready=take-on` builds its own pier up the creek at
70,64..66, where she is held four columns off. In play the take-on uses the pier built at the boat step. And the map
(M) still draws a dark plum ring round Haverstock on seed 7.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/sea-16f/`. A commit after each line.
1. **`ready=take-on` builds its pier where `ready=boat-pier` marks it** (the same run, from the same search, with the
   same light), on seeds 7 and 12. On E she comes alongside and the crates go on her deck. `take-on-7-e.png`,
   `take-on-12-e.png`. `take-on.test.ts`'s seed 12 no longer an expected failure.
2. **The map's sea.** `before-map-7.png` first (`ready=red-sails-heard`, seed 7, M). No dark plum ring round a town;
   explored sea on the map in the map's own colours; the helm's dark water (wine and plum: Derek likes it) untouched.
   `map-7.png`, `map-12.png`.
3. Targeted tests (`src/life/lights/sea`, `src/render/mapmarks.test.ts`, every-scene seed 12 files), typecheck, eslint on
   your files, the Free build line unchanged. Worlds already made stay the same.

## Yours to touch
`src/life/lights/sea/**` (the take-on scene and its test), the map's drawing of explored sea (`src/render/mapmarks.ts`
and what draws the map's water, Empire only).

## Read
`docs/studio/HOW-TO-WORK.md`. `16e-the-creek-and-the-map.md` and `16d-the-ways-seen.md` (Results, after-merge notes).

## Result   (the builder fills this in, then stops)
