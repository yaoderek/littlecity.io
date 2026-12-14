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

**Done.**
1. (8a2635bc) `take-on.scene.ts` now starts her 5 to 10 columns off the pier head, at a spot where her hull fits at
   every heading (`offPier`). On E she comes round and lies alongside, and the crates go on deck. In the built game,
   seed 12 started at 65.05,60.64 and was alongside at 69.31,65.00 (heading 180). Seed 7 started at 52.64,97.67 and
   was alongside at 58.00,97.69 (heading 270). Both runs had 0 console errors. `take-on.test.ts` seed 12 is no longer
   `test.fails`.
2. (1ba85fca) `src/render/worldmap-pass.ts` clears the dark-water distance (`gSeaEdge`) and her lamp pool after
   `mistAt`. The map now draws explored sea in its own blue, with no plum ring round Haverstock (seed 7) or Saltash
   (seed 12). `shaders/composite.ts` was not touched, so the helm's wine-and-plum water stays as it was. In the Free
   build `gSeaEdge` is already 0.

**Not done.** I did not run the every-scene seed 12 files (I was at the turn cap). I did not look at the helm's dark
water in a new picture: it is untouched by construction, not seen.

**Pictures** (`.context/sea-16f/`): `take-on-7-e.png`, `take-on-12-e.png`, `before-map-7.png` (the plum ring),
`map-7.png`, `map-12.png` (no ring, blue sea).

**Tests run** (heavy): `vitest run src/life/lights/sea src/render/mapmarks.test.ts`: 29 files, 258 tests, all passed.
`tsc --noEmit` clean. `eslint` clean on `worldmap-pass.ts`, `take-on.scene.ts` and `take-on.test.ts`. Free line
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged.

**Traps.**
- 16e's blame on the light at 64,60 was wrong. The real cause was the boat wedged in the 4 to 5 column wide creek, so
  `stepAlongside` said 'cannot'.
- The berth follows the pier (`followPier` / `homeBerth`).
- The map shares the helm's mist uniforms (`uSeaLights`, `uSeaHeavy` through `...mistUniforms` in `render/index.ts`).
  That is how the dark water leaked onto the map; any new sea effect in `mist.ts` will reach the map too unless
  `worldmap-pass.ts` turns it off.

**Asks.**
- Seed 12: E while she is moored at her own berth beside the pier gives 'cannot' after 1.6 s (voyage/alongside).
- A player 5 columns off the head up the creek is held up turning. `comeAlongside` could look for a roomier way in.

## After the merge (director, 2026-12-14)
Merged. The Free line unchanged, typecheck and eslint clean; sea, mapmarks and every-scene seed 12 (1 to 6): 35 files,
264 passed. Seen on the preview: `.context/director/d-map7.png` (the map's explored sea blue, no ring round Haverstock),
`d-takeon12.png` (after E she lies alongside the creek pier on seed 12). The start spot moved in the scene only: a
player at her own berth beside that pier still gets "cannot". That is the play, so it is the next card, 16g.
