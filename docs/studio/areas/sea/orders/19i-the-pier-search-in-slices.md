# 19i the pier search in slices            (fix, rules; no browser)
Model: Opus   Branch: studio/sea/19i-the-pier-search-in-slices   From: lights/main at 19h's merge or later
Starts: now. Browser: no. About 60 turns: stop at 80 whatever is left, with the Result written.

## Why
19h (read its Result) moved her pier search out of the tap, but the search still runs whole once it starts:
0.24 s on seed 7, 0.72 s on seed 12, in one idle callback. The page is frozen that long, once on the pier step
and again each time the town changes while it shows.

## What the player gets
The pier step never freezes the page; the squares appear within about a second.

## Done when
A commit after each line.
1. **Measure where the time goes** (Node, seeds 7 and 12): how much is laying lanes per candidate, how much the
   rest; in the Result.
2. **In slices.** The search runs as a resumable job: each slice does at most about 6 ms of work and yields to the
   next idle callback (19h's own call), so no single call is over 8 ms; a town change while it runs restarts it;
   the answer is the same run as the whole search's (a test on seeds 7 and 12 compares them). Cheap first: a lane
   laid for one candidate and reused where the next differs only past it, if that halves the work, do it; no
   second search, `layRound` unchanged.
3. A test with a fake clock: no slice over 8 ms of measured work on seed 12 (or the count of slices and the
   longest, in the Result, if timing in tests is unsteady); the squares follow within 1.5 s of idle time.
4. Targeted tests (`src/ui/lights/guide`, `src/life/lights/sea` without solid-check, split in two runs under four
   minutes), typecheck, eslint on your files, the Free build line unchanged.

## Yours to touch
`src/life/lights/sea/pier-run.ts` and its tests, the pier part of `src/ui/lights/guide/index.ts`.
Not `src/empire/voyage/**`.

## Read
`docs/studio/HOW-TO-WORK.md`. The Results of `19g-no-pier-short-of-its-berth.md` and `19h-the-pier-search-off-the-frame.md`.

## Result   (the builder fills this in, then stops)

Builder 2026-12-14, branch studio/sea/19i-the-pier-search-in-slices. No browser (the order says none), so no picture.

**1. Where the time goes (Node, `herRuns(town, 10)` on the `boat-pier` town as the guide is given it).** Timed with
a throwaway counter in `pier-run.ts`, since removed. On another builder's loaded Mac the totals were 300 to 370 ms on
seed 7 and 770 to 1040 ms on seed 12.
- Seed 7 (322 ms): 10 candidates had their lanes laid, 12 were tested for closing water, 23 looked at for sight.
  - Laying lanes per candidate (`shortOf` to `pierLanes`): 214 ms. Of that, `traderWay` took 145 ms over 30 calls
    (max 8 ms), `SeaRoute.round` 67 ms over 30 (max 8.5 ms), and `solidOf` 1.5 ms.
  - The rest: `closesWater` 83 ms (`layRound` 30 calls, max 15.6 ms), `pierSea` 18 ms (its three `traderWay`), and
    sight, `columnTops`, `wayOver` and the scan together 4 ms.
- Seed 12 (858 ms): 21 candidates had their lanes laid, 30 tested for closing water, 31 looked at for sight.
  - Laying lanes per candidate: 672 ms. `traderWay` took 530 ms over 63 calls (max 12.8 ms), `SeaRoute.round` 139
    ms over 63 (max 5.9 ms), and `solidOf` 1.7 ms.
  - The rest: `closesWater` 153 ms (`layRound` 63 calls, max 5.8 ms), `pierSea` 25 ms, and the rest 5 ms.
- Inside `traderWay`, `distanceToLand` costs about 1 ms per call. The rest is `seaPath`, and most of that is its
  `open` test, which looks each column up in a Set.
- Reuse:
  - Every candidate has its own berth: 8 different ones over 10 candidates on seed 7, and 21 over 21 on seed 12. A
    lane from one candidate's berth can never be reused for the next one.
  - `closesWater`'s `layRound` over the home lanes does reuse. On seed 7, all 30 calls asked `solid` about no column
    of the run. On seed 12, 61 of 63 did not. Such a call gives the same answer as the lane with no run.
  - `traderWay` with its `open` test taken once per sea, as a mask over the columns, gives the same way at about half
    the cost (seed 12: 474 to 268 ms, max 8.7 to 4.8 ms).

**2. In slices (48272d4a).** The work is in `pier-run.ts`. The guide's only change is that `findPier` is now a job
(`yield* herRunsJob`).
- Every part of the search is now a generator, a `Job`: `herRunsJob`, `pierSeaJob`, `pierRunsJob`,
  `closesWaterJob`, `shortOfJob` and `pierLanesJob`. Each yields after one piece of work:
  - the solid, and the trader's open water;
  - each way laid (`seaPath`);
  - each laying round (`SeaRoute.round`, `layRound`);
  - each run's sight;
  - the gathering of the candidates.
- `herRuns`, `pierRuns` and the rest run their job to the end (`whole`), so the scenes and the tests go through the
  same code.
- `sliceOf` runs steps until the time spent, plus the last step's time again, would pass SLICE_MS = 6 ms, and
  always runs at least one step.
- `pierSearch` runs one slice for each `later` (19h's `afterFrame`, unchanged). Before each slice it checks the
  town. If the town has changed, it drops the job, and the next `ask()` starts a new one.
- Less work, with the same answer:
  - `laneWay` is `traderWay`'s own `seaPath` over its `traderSea`. Its open water is taken once for each sea (a mask)
    instead of once for each way.
  - `closesWater` lays each way from home once with nothing built, and notes every column `layRound` asked the solid
    about. It lays the way again with the run only when the run is in one of those columns. If it is not, every
    answer would be the same.
  - `pierRuns` asks `shortOfJob` to stop at the first lane that is over SHORT. The run is refused either way, so the
    other lanes are not laid. The cache keeps whether it saw all the lanes.
- No second search was added, and `layRound` is unchanged.
- **Same answer:** with a throwaway copy of the old `pier-run.ts` (since deleted), the whole list from
  `herRuns(town, 12)` was the same on seeds 1, 3, 7, 12 and 23.
- **Half the work:** in Node, back to back, old against new: seed 7 went from 283 to 287 ms down to 143 to 154 ms.
  Seed 12 went from 760 to 767 ms down to 291 to 320 ms. Seeds 1, 3 and 23 went from 448 to 624 ms down to 215 to
  277 ms.
- `her-pier.test.ts` has a new test, "in slices" (seeds 7 and 12). It runs the idle callbacks one by one on vitest's
  fake clock and times each one.
  - It places a House after 6 slices. The running job is dropped, and `ask()` starts it again.
  - The answer of the run in slices equals `herRuns(town, 10)` run whole.
  - The total work stays under IDLE_MS = 1.5 s.

**3. The fake clock (5bb0f820).** `pier-run.test.ts`, "the search in slices", runs made-up jobs on a fake clock:
- Steps of 1 ms: every slice is 6 ms or less.
- Steps of 4 ms: one step to a slice.
- A step much longer than the one before it is not foreseen, and it ends its slice: [1, 1, 9, 1, 1] gives slices of
  11 and 2.
- `closesWaterJob` answers as `closesWater` on the strait test seas. Strait 5 lays the way again with the run.

**Seed 12 in slices**, the run after the House (the test's log, with a load average of about 100):
- 50 slices, the middle one 5.0 ms, the longest 7.8 ms, none over 8 ms.
- 249 ms of idle time in all.
- At one slice a frame (60 a second), the squares come about 833 ms after the pier step starts.

Seed 7: 27 slices, middle 4.8 ms, longest 7.6 ms, 131 ms of work in all, about 450 ms at one a frame.

A slice's length depends on how loaded the Mac is. At a load average of 188, with the code before the early stop, the
middle slice was 9 ms and the longest 67 ms. So the test logs the slice lengths and does not check them.

The steps that cannot be cut smaller are one `seaPath` (seed 12: middle 4.3 ms), one `SeaRoute.round` (middle 1.6
ms), and the first `layRound` of a way from home (up to 9.7 ms on seed 7). They are in `finds.ts` and `keepoff.ts`,
which are not mine.

**4. Checks.**
- Sea, part 1 (berth/*, any-pier, her-pier, pier-run, scenes): 11 files, 140 tests, pass in 110 s.
- Sea, part 2 (acts, met, eye, fight-view, horizon, landfall, limp, slide, turnback) together with
  `src/ui/lights/guide`: 17 files, 178 tests, pass in 5 s.
- That is all 24 sea test files apart from solid-check.
- Typecheck passes. eslint on `pier-run.ts`, both test files and `guide/index.ts` is clean.
- The Free line is 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1, unchanged. No save format was touched.
- `perf:edit` was not run (it needs a browser, and this order has none). The edit frame itself did not change:
  `ask()` still only names the town.

**Traps.**
- `afterFrame` keeps 19h's timeout of 400 ms. On a page with no idle time at all, each slice waits until that
  timeout, so the 50 slices could take about 20 s. On a page that has idle time between frames, it is about one slice
  per frame.
- A step much longer than the one before it ends its slice past 6 ms. The usual cases are the first `layRound` of a
  way from home, or a `seaPath` on a loaded Mac.
- `laneWay` gives `traderWay`'s answer only while `traderWay` stays `seaPath` over `traderSea`'s `open`. If
  towns.ts changes that, change `laneWay` with it.
- `closesWater`'s saving needs `layRound` to depend only on the solid's answers. It does today (its grid cache is per
  solid).

**Asks.** None.

## Director's notes (after the merge, 2026-12-14)
Merged (the Free build line, typecheck, eslint clean; pier-run, her-pier and guide tests pass). Decided after it: the idle
wait is 50 ms a slice, not 400 (`PIER_IDLE_MS`), so a page that is never idle still gets her squares in under 3 s on
seed 12. The three steps in files not this order's (`seaPath`, `SeaRoute.round`, the first `layRound`) stay whole.
