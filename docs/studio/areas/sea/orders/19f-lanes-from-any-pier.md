# 19f lanes from any pier            (fix, rules with a headless check; the director looks after the merge)
Model: Opus   Branch: studio/sea/19f-lanes-from-any-pier   From: studio/sea/16c-her-pier-in-sight at d2be4108
Starts: now. Browser: no. About 90 turns: stop at 120 whatever is left, with the Result written.

## Why
Twice now a pier moved and a lane broke. 16b moved her berth and lane 1 on `boat-mend` was held at its town end;
19e fixed that case (the lane search starts a stretch again from further back when her hull does not fit the first
piece round a town quay). 16c (this branch) now picks a pier in sight on seed 7, and again on `boat-mend` the cog
ship's and the trader's lanes stop about a square short of the far end at 67,136 going out, and cannot leave that
end coming home. Also on the trunk (the director's full run) `src/app/ready/every-scene` fails for `boat-mend` and
`boat-oil` on seed 7: "1 homes nobody reaches". The player puts piers anywhere: lanes must not depend on where.

## What the player gets
Wherever she builds her pier, her ships and the trader come and go on every lane, and every home is reached.

## Done when
A commit after each line.
1. **Look first.** Why the lanes stop at 67,136 from 16c's berth (which piece, which refusal), and why one home is
   not reached on `boat-mend` and `boat-oil` (which home, what stands in its way: the pier, her hull, a square),
   in the Result before code.
2. **Any pier.** A new test: on seeds 7 and 12, for every run `pier-run.ts` allows (or the first twelve), her pier
   laid there and her alongside, every lane run arrives both ways. It passes. Fix the cause in the shared lane
   search or the Keeper, not by moving any scene's piers.
3. **Every home reached.** `src/app/ready/every-scene` seed 7 parts 2, 3 and 4 pass (they take minutes: run one
   part at a time). If a marked pier run stands on a home's way, that run is refused in `pier-run.ts` (the one
   file of 16c's you may touch, for this alone).
4. `solid-check.test.ts` passes whole (floors: fleet 176, hulk 34, sloop 32; raise them to what is reached, never
   lower). Targeted tests (`src/empire/voyage`, `src/life/lights/ships`, `src/life/lights/sea`,
   `src/life/lights/fighting`), typecheck, eslint on your files, the Free build line unchanged.

## Yours to touch
`src/empire/voyage/**`, `src/life/lights/ships/**` (the lane search), `src/life/lights/fighting/{fleet,duel,foes}/**`,
`src/life/lights/sea/solid-check.test.ts` and a new test beside it, `src/life/lights/sea/pier-run.ts` (line 3 only).

## Read
`docs/studio/HOW-TO-WORK.md`. The Results of `19c-every-lane-gets-there.md`, `19e-lanes-from-the-new-berth.md`
and `16c-her-pier-in-sight.md`.

## Result   (the builder fills this in, then stops)

**1. Look first (before code).**
- *The lanes at 67,136.* The piece is lane 0 on `boat-mend` (voyage berth to the town at 67,136), laid by keepoff.ts
  `layRound`. Round the check's piers the near search fails and the whole-sea A* lays a detour south to row 157
  that comes back from the south-east (77.25,149.25, then 73.75,142.75, grid cell 67.25,136.25). The A* stops at
  the first lane sample it meets, 66.70,135.63, which lies past where the kept lane turns, so the way doubles back
  (66.70,135.63, then 67.16,135.84 … 68.50,136.50): a hairpin of about 155°. The hairpin pass only cut points
  after the turn, and every such cut failed its own bend test, so the hairpin stayed. The Keeper's look-ahead
  (`freeAt`) aims her bow north-west at 66.70,135.63, which lays the hull into the land at rows 133-134
  (x 65-72): the refusal is "never step deeper in solid than she lies". She is held 0.9 short going out and
  cannot leave the end coming home (both the cog ship and the trader, 4 runs).
- *The unreached home.* Home 579, door at 61,1,96. On this branch (16c, pier picked in sight) `boat-mend` and
  `boat-oil` lay the pier docks at 58,0,92..94 and every home is reached (every-scene seed-7-2 passed, 0
  unreached). With the trunk's choice (no view; tried here by setting `view: null` in scenes.ts, then put back)
  the docks go to 62,0,93..95, whose landward square 62,95 sits diagonally beside the door: home 579 is then
  "no-walk" on both scenes. What stands in its way is the pier itself: the door's walk node falls in the
  dock's own nav part, not the shore's. That is in Home's reach/walk graph, not the lanes; 16c's in-sight pick
  already avoids it, so no run is refused in `pier-run.ts`.

**3. Every home reached.** `src/app/ready/every-scene` seed 7 parts 2, 3 and 4 pass after the lane fix (one part
at a time, about 50 s each). No pier run had to be refused in `pier-run.ts` (untouched): on this branch the pier is
picked in sight and stands clear of home 579's door.
