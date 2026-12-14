# 19g no pier short of its berth            (fix, rules with a headless check)
Model: Opus   Branch: studio/sea/19g-no-pier-short-of-its-berth   From: lights/main at bd711a2b or later
Starts: now. Browser: no. About 60 turns: stop at 80 whatever is left, with the Result written.

## Why
19f (read its Result) made every lane arrive from any pier `pier-run.ts` allows, but where no clear turning
spot lies at her pier, a lane now ends at its nearest clear sample, up to 6 columns short (seen in seed 12's
narrow channels). A ship that stops six columns from the pier she sails to reads as broken.

## What the player gets
The marked pier squares are only ever where her ships come right in to the pier; a ship never stops short.

## Done when
A commit after each line.
1. **Measure.** In `any-pier.test.ts` (19f), for every allowed run on seeds 7 and 12, how far each lane's end
   lies from its berth; list in the Result the runs whose worst is over one column.
2. **Refuse them.** `pier-run.ts` refuses a run where any lane would end more than one column short of its
   berth (the same `layRound` call the test makes; no second search). `any-pier.test.ts` asserts every allowed
   run ends within one column. If that leaves a seed with no run, say so and stop.
3. The scenes' piers (`herPier`) follow `pier-run.ts`; `solid-check.test.ts` passes whole (floors only raised),
   every-scene seed 7 parts 2 to 4 and seed 12 pass (one part at a time). Targeted tests (`src/life/lights/sea`,
   `src/empire/voyage`, `src/ui/lights/guide`), typecheck, eslint on your files, the Free build line unchanged.

## Yours to touch
`src/life/lights/sea/pier-run.ts` and its test, `src/life/lights/sea/any-pier.test.ts`,
`src/life/lights/sea/solid-check.test.ts` (floors up only). Not `src/empire/voyage/**`.

## Read
`docs/studio/HOW-TO-WORK.md`. The Results of `19f-lanes-from-any-pier.md` and `16c-her-pier-in-sight.md`.

## Result   (the builder fills this in, then stops)

Builder 2026-12-14, branch studio/sea/19g-no-pier-short-of-its-berth. No browser (the order says none), so no picture.

**1. Measure (b9ba2182).** `any-pier.test.ts` prints, for every run `pierRuns` offers (the first twelve, in sight
first), how far each lane's end at her pier lies from her berth (`lieAt`'s middle), and its end at the town from the
town's berth. Before the change:
- Seed 7: every run 0.27 to 0.39 from her middle, apart from 59,96 to 57,96 at 1.23 to 1.24 (the berth moved clear
  sideways off the pier, inside her own length). No run stops short.
- Seed 12: every run is over one column from her middle. Two kinds:
  - 70,64-70,66; 67,66-69,66; 69,63-69,65; 66,65-68,65; 68,62-68,64; 65,64-67,64: 1.23 to 1.78. Split along and
    across her hull, that is 0.6 to 1.4 along (her half length is 1.55) and 1.05 to 1.12 across. That is the berth
    moved clear beside her hull, not short of it.
  - **Short:** 69,68-69,66 (4.13 to 4.16), 71,65-69,65 (3.96 to 3.97), 68,67-68,65 (4.13 to 4.16), 70,64-68,64
    (4.14 to 4.17), 67,66-67,64 (4.13 to 4.17), 69,63-67,63 (4.17 to 4.49). These are about 3 along and 2.5 across:
    the lane starts at its first clear sample, past her bow or stern.
- The town ends are 0.38 to 1.20 off the town's berth on every run of both seeds. The pier does not change that, so it
  is not counted.
- **The measure used:** her middle cannot be the measure. With it, every seed-12 run would be refused and seed 12
  would have no pier, only because 19f moves the berth a column out to clear the pier. "Short of its berth" is
  measured instead as the gap between the lane's end and her hull lying alongside (`offLie`: 3.1 x 1.25 at the lie,
  0 on it). By that measure the six moved-berth runs are 0.43 to 0.50 and the six short runs about 2.6.

**2. Refuse them (a8640328).** In `pier-run.ts`:
- `pierSea` now also carries the sea's ground.
- `pierLanes(sea, run, lie)` lays the ways from her berth at a run to each town. It is the test's own code, moved
  there: `traderWay` from the berth's column, then `SeaRoute.round` (the one `layRound` call) on `solidOf` with the
  run built.
- `shortOf` takes the farthest lane start off her hull. `pierRuns` refuses a run over `SHORT` = 1, after `closesWater`.
- `any-pier.test.ts` now takes its lanes from `pierLanes` (one source) and asserts every lane of every run offered is
  within SHORT.

After the change, seed 7 keeps the same 12 runs (worst 0.60) and all reach the far end. On seed 12 the six short runs
are gone, and six further ones come in: 67,61-67,63; 64,63-66,63; 66,60-64,60; 63,62-63,60; 66,59-64,59; 61,63-61,61.
Their worst is 0.60, and 12 of 12 lanes arrive on each, with nothing through. No seed is left without a run. The first
run is unchanged on seeds 1, 3, 7, 12 and 23 (checked with a throwaway test, since deleted), so the guide's mark and
the scenes' `herPier` stay where they were. `pier-run.test.ts` has a test for `offLie`.

**3. Checks.**
- The whole solid-check passes (216 s): fleet 167 + 9 walled, hulk 36 of 37, sloop 31 of 35. These are the same as
  19f's numbers, so no floor was raised.
- every-scene seed 7 parts 2, 3 and 4 pass (one at a time, 43 to 49 s each).
- Seed 12 has no every-scene file, so I ran it through six throwaway part files (since deleted), one part per run.
  Parts 0 to 3 and 5 pass. Part 4 fails only on `over-the-water: 0 homes nobody reaches`: check.ts expects exactly 4
  there (`UNREACHED`, set on seeds 1, 7 and 23), and seed 12 reaches every home. The pier there is unchanged, so this
  does not come from this change.
- `src/empire/voyage` and `src/ui/lights/guide` (8 files, 133 tests) pass. `src/life/lights/sea` apart from
  solid-check (24 files, 230 tests) passes.
- Typecheck passes, and eslint on the three changed files is clean.
- The Free line is 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1, unchanged. No save format was touched.

**Traps.**
- Laying three lanes per candidate run costs time. `pierRuns` (max 10) went from about 80 ms to 260 ms on seed 7, and
  from about 75 ms to 670 ms on seed 12, the first time.
- `shortOf` keeps its answers by the world's land and what was asked. The guide asks again on every change to the
  town, and a second ask with nothing new at sea costs 66 ms on seed 7 and 156 ms on seed 12 (mostly `closesWater`,
  which was there before).
- The first ask still lands on an edit frame while the guide's pier step is on.

**Asks.**
1. Guide: `findPier` (src/ui/lights/guide/index.ts) calls `pierSea` without `wrecks`, so its lanes and solid differ a
   little from the scenes' and the tests'. Pass `wrecks: plan.finds` wreck positions as scenes.ts does.
2. Guide or Perf: the first `findPier` of the pier step now takes 0.26 to 0.67 s in Node. Could it run off the edit's
   frame, or only once the pier step starts?
3. every-scene: `UNREACHED['over-the-water'] = 4` is exact and seed-blind. If seed 12 joins every-scene, it should be
   "at most 4" or set per seed.

## Director's notes (after the merge, 2026-12-14)
Merged. Measuring "short" off her hull alongside, not off the berth's middle: right. Fix card 19h: the guide's pier
search passes the wrecks as the scenes do, and runs off the edit's frame (no tap waits 670 ms).
