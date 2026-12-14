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
