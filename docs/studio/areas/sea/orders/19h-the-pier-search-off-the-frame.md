# 19h the pier search off the frame            (fix, rules and the guide; no browser)
Model: Opus   Branch: studio/sea/19h-the-pier-search-off-the-frame   From: lights/main at 19g's merge or later
Starts: now. Browser: no. About 50 turns: stop at 70 whatever is left, with the Result written.

## Why
19g (read its Result) made `pier-run.ts` lay every lane from each candidate pier. The first search on seed 12 now
takes about 670 ms and runs inside the edit that shows the guide's pier step: the tap that places a block hangs.
And the guide's `findPier` (`src/ui/lights/guide/index.ts`) leaves out the wrecks the scenes and tests pass in,
so the squares it marks can differ from the scenes'.

## What the player gets
No tap hangs while the guide finds her pier; the squares marked are the ones the scenes and tests check.

## Done when
A commit after each line.
1. **The same sea.** `findPier` passes what `herPier` passes (the wrecks among it); one function builds that
   input for both. A test: on seeds 7 and 12 the guide's run equals the scene's.
2. **Off the frame.** The search never runs inside an edit or a tap's handler: it is asked for after the frame
   (the game's own idle or next-tick hook if one exists; find it, do not add a second), the squares appear when
   it answers, and a cached answer is shown at once. A test with a fake clock: placing a block returns before the
   search runs; the squares follow. Measure in the Result: the edit's own time before and after, seeds 7 and 12.
3. **every-scene's count.** The exact "4 unreached homes in `over-the-water`" becomes a count per seed (or at most
   the measured one), and a seed-12 every-scene file is added if the parts take under 2 minutes each; else say so.
4. Targeted tests (`src/life/lights/sea` without solid-check, `src/ui/lights/guide`, `src/app/ready/every-scene`
   seed 7, one part at a time), typecheck, eslint on your files, the Free build line unchanged.

## Yours to touch
`src/ui/lights/guide/index.ts` (the pier part only), `src/life/lights/sea/pier-run.ts` and its tests,
`src/app/ready/scenes.ts` or wherever `herPier` builds its input (that input only), `src/app/ready/every-scene/**`.

## Read
`docs/studio/HOW-TO-WORK.md`. The Results of `19g-no-pier-short-of-its-berth.md` and `16c-her-pier-in-sight.md`.

## Result   (the builder fills this in, then stops)

Builder 2026-12-14, branch studio/sea/19h-the-pier-search-off-the-frame. No browser (the order says none), so no picture.

**1. The same sea (0e22aa3e).** `pier-run.ts` has `herRuns(town, max)`: it builds the ground, the sea (`pierSea`, the
wrecks taken from the town's `finds`) and the home view, and calls `pierRuns`. The guide's `findPier` and the scenes'
`herPier` both call it; neither builds its own input any more. The guide gives it `findsOf(stage).finds` (the
plan's finds, so the wrecks), the voyage's berth, the towns and the beach's wreck; the scenes give the plan's finds,
`homeBerth`, the plan's towns and the same wreck. `her-pier.test.ts`: on seeds 7 and 12, the first run `herRuns`
gives with the guide's inputs (`findsFromPlan`, `berthOf` as `createVoyage` lays it) is the run of Docks `boat-mend`
builds.

**2. Off the frame (7139429d).** `pier-run.ts` has `pierSearch({ town, find, kept, later })` and `afterFrame`.
- The idle hook: the game has none exported. `src/app/main.ts` (the ghost's shaders) and `src/ui/fly.ts` each call
  `requestIdleCallback` inline, with a `setTimeout` fallback. `afterFrame` makes the same call, with a timeout of
  PIER_IDLE_MS = 400 ms, and falls back to the next tick. It adds no second mechanism.
- The guide's pier point no longer searches in its frame. `ask()` answers at once in two cases: with the run she is
  building along (the old kept path), or with the answer already found for the town as it stands (`pierTown`: the
  block count and two sums over the block keys, plus her berth; the last 16 towns are kept). Otherwise it asks
  for the search after the frame and draws no squares until the search answers. The next frame then marks them. An
  answer found for a town that has changed since is dropped.
- Test (`her-pier.test.ts`, fake `setTimeout`, seeds 7 and 12): when the pier step comes on, the frame returns
  nothing and the search has not run. After the clock runs, the run is there. A House placed on land: that frame
  returns with no search run, and the squares follow after the clock. The House taken down again: the run comes in
  that frame, with no search. A stale answer is dropped.
- **Timings (Node, the test's log).** "Before" is the search that used to run inside the frame. "After" is the
  frame's own ask.
  - Seed 7: before 242 ms when the step comes on and 67 ms after a House is placed. After 0.01 to 0.26 ms.
  - Seed 12: before 724 ms and 154 ms. After 0.01 to 0.19 ms.

**3. every-scene's count (a2c55cf8).** `UNREACHED` is now set per seed: over-the-water has 4 on seeds 1, 7 and 23,
and 0 on 12. A seed missing from the table counts as 0. Six files `seed-12-1..6.test.ts` were added, each 28 to 34
s, and all pass. Part 5 holds over-the-water, with 0 unreached.

**4. Checks.**
- `src/ui/lights/guide`: 4 files, 80 tests, pass.
- `src/life/lights/sea` without solid-check: 25 files, 234 tests, pass. This run took 241 s, slot wait included,
  so it went just over the four minutes. Next time, split it in two.
- every-scene: seed 7 parts 1 to 6 pass, one at a time, 43 to 57 s each. Seed 12 parts 1 to 6 pass, as above.
- Typecheck passes. eslint on the changed files is clean.
- The Free line is 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1, unchanged. No save format was touched.
- `perf:edit` was not run (it needs a browser, and this order has none).

**Traps.**
- The search still takes 0.24 to 0.72 s when it runs. It now runs in an idle callback, or at most 400 ms after the
  ask, not in the tap. A busy page may still drop a frame or so then, once each time the town changes during the
  pier step. Splitting `herRuns` across idle slices, or running it in a worker, would remove that.
- While the search is out, no squares are marked: the first frame or two of the pier step, and each change to the
  town that is not on her run. The note and the Dock ring show at once.
- `pierTown` names the town by its blocks and her berth only. A change that alters `canBlock` without a block
  changing (the build gate, the lit land) gets the kept answer until a block changes.

**Asks.** None.

## Director's notes (after the merge, 2026-12-14)
Merged. An idle callback that runs 724 ms still freezes the page for 724 ms: fix card 19i, the search in slices.
