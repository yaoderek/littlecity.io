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
