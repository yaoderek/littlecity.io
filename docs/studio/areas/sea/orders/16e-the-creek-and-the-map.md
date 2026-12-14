# 16e the creek take-on, and the map's sea            (fix card, by eye)
Model: Opus   Branch: studio/sea/16e-the-creek-and-the-map   From: lights/main at 4f47adcc or later
Starts: now. Browser: yes (one of two; Fighting 03b runs beside on 5338). About 70 turns: stop at 90.

## Why
16d (read its Result and after-merge note) left two things. On seed 12 the guide's pier for the take-on lands in a
narrow creek (built at 70,64–66 in `ready=take-on`); on E, `comeAlongside` says yes, then `alongside` fires with ok
false at 67.4,63.5 and she lies four columns off while the crates hang at her yard. And on the map (M), seed 7's
Haverstock sits in a dark plum ring: the explored sea's dark water drawn on the map.

## What the player gets
On seed 12 she comes alongside the pier the guide marks and takes on her apples as on seed 7. The map's sea round a
town is the map's own sea colour.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/sea-16e/`. A commit after each line.
1. **The pier she can reach.** The guide's run (`herRuns` / `pier-run.ts`) never offers a run whose berth her hull
   cannot come alongside (test it the way `alongside` will: her hull, her turn). On seed 12 the run moves to one she
   reaches; seed 7's run stays where it is (no change there: check its cells before and after). `ready=take-on` on
   seeds 12 and 7: `take-on-12-e.png`, `take-on-7-e.png`, each after E, her alongside, the crates on her deck.
2. **A unit test for `ready=take-on`** on seeds 7 and 12: the pier stands, E brings her alongside (ok true) within
   the time a player would wait (say 20 s of frames).
3. **The map's sea.** `before-map-7.png` first. No dark plum ring round a town on the map; explored sea on the map in
   the map's own colours; the helm's dark water (Sea 03b's wine and plum) untouched. `map-7.png`, `map-12.png`.
4. Targeted tests (`src/life/lights/sea` with `solid-check.test.ts` whole, `src/empire/voyage`, `src/app/ready`'s
   ships test, `src/render/mapmarks.test.ts`), typecheck, eslint on your files, the Free build line unchanged. Old
   saves load; worlds already made stay the same.

## Yours to touch
`src/life/lights/sea/**` (the pier search, the take-on and its scene), the pier part of `src/ui/lights/guide/**`,
the map's drawing of explored sea (`src/render/mapmarks.ts` and what draws the map's water, Empire only).
`src/empire/voyage/alongside.ts` only for a fix the pictures prove, named in the Result.

## Read
`docs/studio/HOW-TO-WORK.md`. `16d-the-ways-seen.md` (Result, after-merge note), `16c-her-pier-in-sight.md` (Result),
`19i-the-pier-search-in-slices.md` (Result).

## Not in this order
The seed 7 give behind rock pillars, the salvage boat's oars. "Make them happy" in the route scene's goal card.

## Result   (the builder fills this in, then stops)

**Done**
- Line 1, in part (bf06af6d). `pier-run.ts`: a new `reaches(g, run)` / `reachesJob` tests a run as the voyage will
  bring her in: from 5 columns off its head (turned up to 90° until her hull fits), `wayAlongside` with `HULL`, then
  `stepAlongside` a frame at a time for up to REACH_S (20 s). `pierRunsJob` puts the runs she reaches before those she
  cannot (never fewer runs than before), and takes a new `lit` test (`HerTown.lit`): a run with a square under the mist
  is never offered. The guide passes `canBlock(x, z, 'dock')` (its old filter, now inside the search) and `herPier`
  passes `st.field.clear`. Seed 12's boat scenes (`boat-mend`, the guide in `her-pier.test.ts`) now build
  64,60..66,60, which she reaches, not 70,64..66 up the creek; seed 7 stays at 58,92..94 (checked by the tests).
- Line 2, in part: `src/life/lights/sea/take-on.test.ts`, seeds 7 and 12. Seed 7 passes: the pier stands, and E gives
  ok true at about 9 s of frames. Seed 12 is `test.fails` (see Not done) and flips to a failure the day it passes.

**Not done**
- Seed 12's `ready=take-on` still builds 70,64..66. That scene starts from `trader`, whose light field holds only the
  creek lit, and every lit run in the creek fails `reaches`: she gets near the place (for example 67.4,63.5) and
  `stepAlongside` says 'cannot' after HELD (about 4.5 to 5 s), or `wayAlongside` finds no way. The runs she reaches
  (64,60..66,60 and others by the creek mouth) are under the mist there, and the rules count only a pier in the light
  (`look.ts` filters `ctx.found` by the mask), so `herPier` cannot take them. Lighting the landing in the scene
  (`st.field.look`) did not move it; I reverted that.
- No pictures: `take-on-12-e.png`, `take-on-7-e.png`, `before-map-7.png`, `map-7.png`, `map-12.png` were not taken.
  I did not see any of this in the built game.
- Line 3, the map's sea (the plum ring): not started.

**Pictures**: none.

**Tests run** (all through `tools/turn.sh heavy`): `src/life/lights/sea` whole (with `solid-check.test.ts`),
`src/empire/voyage`, `src/app/ready/ships.test.ts`, `src/render/mapmarks.test.ts`: 35 files, 322 passed, 1
expected fail (take-on seed 12). `tsc --noEmit` clean; eslint clean on the five files touched. Free digest
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged. No save or world-making code touched.

**Traps**
- The rules count a pier only in the light: `ctx.found` is filtered by the light mask (`src/empire/lights/shared/look.ts`
  line 59). A search that ignores the mist fills its `max` with runs the rules will never count; hence `lit`.
- Seed 12's lit water in the `trader` scene is only the creek, about four columns wide; the first cog cannot turn
  alongside anything in it. `boat-mend`'s light is wider and reaches the mouth.
- `herPier` keeps its `max` of 12: with `lit` the misty runs no longer use up the slots.

**Asks**
- For seed 12's take-on: either a light in `ready=trader` / `take-on` that covers the creek mouth (64,60) the way
  her sailing out would, or `alongside.ts` turning her in a four-column creek. Either needs the pictures first.

## After the merge (director, 2026-12-14)
Merged at `0f5c553e`. The Free line unchanged, typecheck and eslint clean; sea, guide and every-scene seed 12: 39
files, 343 passed, 1 expected fail (seed 12's take-on). Seen on the preview: `.context/director/d-boatpier12.png`,
`ready=boat-pier` on seed 12 marks the squares at the creek's mouth, in sight, beside the town. Ruled: in play the
take-on uses the pier built at the boat step, so `ready=take-on` must build its pier where `boat-pier` marks it (the
same lit run), not light more of the sea. That and the map's sea are card 16f.
