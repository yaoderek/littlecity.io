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
