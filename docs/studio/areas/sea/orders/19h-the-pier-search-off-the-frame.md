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
