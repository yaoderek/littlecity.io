# 19e lanes from the new berth            (fix, rules with a headless check; the director looks after the merge)
Model: Opus   Branch: studio/sea/19e-lanes-from-the-new-berth   From: studio/sea/16b-alongside at 1efa47ee
Starts: now. Browser: no. About 90 turns: stop at 120 whatever is left, with the Result written.

## Why
Sea 16b lays her alongside her pier and moves the landing berth (seed 7: 57.9,103.7 to 57.1,101.2). On that
branch `solid-check.test.ts` fails on `boat-mend` alone: her ship and the trader on lane 1 are held at its town
end (out held at 90.0 of 94.9 near 101.3,166.3; home held at 3.8 of 94.9 at 102.0,167.0; the trader the same),
and in the same scene fleet orders fall from 26 to 20 of 28 and the sloop from 5 to 3 of 5. 16b's builder
reads it as the check's own piers round the new berth pushing lane 1 into a long detour that ends in a passage
the Keeper will not take. A lane that works from one berth and not from one two columns away is fragile: the
player moves piers all the time. Sea 19d (merged in lights/main at b5385c06, in your branch's base) left the fleet
at 179 of 200; its held runs are listed in its Result.

## What the player gets
Wherever her pier stands, her ships and the trader come and go on every lane, and a fleet order arrives.

## Done when
A commit after each line.
1. **Look first.** Why lane 1 is held at its town end on `boat-mend` from the new berth and not the old: which
   passage, which refusal (the Keeper, the lane search, the 19d back-clear), in the Result before code.
2. **The lanes.** `solid-check.test.ts` passes whole on this branch: every lane run arrives on every place.
   Fix the cause in the shared way of going round, not by moving the scene's piers or the berth.
3. **The fleet.** With the same cause fixed, the fleet's number goes up from 179 of 200 (raise the floor in
   the check to what it reaches); the hulk stays at least 36 of 37, the sloop at least 33 of 35. Seed 12's
   cog-1 held at 88.5,58.6 for five orders is the next biggest: try it if turns allow. Still 0 through.
4. Targeted tests (`src/empire/voyage`, `src/life/lights/fighting`, `src/life/lights/ships`,
   `src/life/lights/sea`), typecheck, eslint on your files, the Free build line unchanged, old saves load.
   Fighting 05f's three-cogs-against-five stays near 0.91 (19d's) and 10a's hand-that-leads unchanged.

## Yours to touch
`src/empire/voyage/**`, `src/life/lights/fighting/{fleet,duel,foes}/**`, `src/life/lights/ships/**` (the lane
search only), `src/life/lights/sea/solid-check.test.ts`. Not `src/life/lights/sea/pier-run.ts`, `steps.ts`
or anything of 16b's scenes: name it in Asks if the cause is there.

## Read
`docs/studio/HOW-TO-WORK.md`. The Results and Director's notes of `19c-every-lane-gets-there.md`,
`19d-the-rules-craft-get-there.md` and `16b-alongside.md` (its second builder's Asks).

## Not in this order
Where the marked squares go (16b). The salvage (17). How well anyone fights.

## Result   (the builder fills this in, then stops)
