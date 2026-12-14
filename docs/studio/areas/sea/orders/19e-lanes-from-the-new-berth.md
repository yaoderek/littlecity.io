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

### Line 1: why lane 1 is held at its town end (read from the check on 6c3153d4, before any code)
- **Not the berth's end of the lane, and not the check's piers.** The trader's way to town 1 (`traderWay`) ends the same
  from the old berth (57,103) and the new (57,101): ... 99,165 100,166 101,166 102,167 ... 106,169, along the shore of
  row 164-165. What changes is only the lane's length (89.3 columns from the new berth), so where `layRound` samples it
  (every half column from the berth) falls 0.3 columns differently near the town.
- **The refusal: the lane search lays a piece her hull does not fit.** The town berth's end lies in the town's quay, so
  `layRound` takes the last stretch round from LAY_BACK (3 columns) before it, from a kept sample of the lane: from the
  new berth that is 101.50,166.38 (from the old, 101.29,166.69). From 101.29,166.69 the straight line to the berth's
  approach fits and is laid. From 101.50,166.38 it does not, so `round` searches; its pull-straight always takes the
  first grid cell (101.75,166.75) even where her hull does not fit to it. That first piece turns her 29 degrees from the
  lane (yaw 63 to 34) at a point 1.4 columns off the shore, and pivoting there swings her stern 0.39 into the land column
  101,164 (0.24 at its middle). The laid lane itself runs through land at s 92.1.
- **Then the Keeper (correctly) refuses.** Every try lays her deeper in land than she lies, every offset too (the
  shore on one side, the piece's own heading on the other), so she is held at s 90.0 (route s 91.6, 101.3,166.3), and
  coming home held at 3.8 the same piece from the other side. 19d's back-clear (`comeClear`) is the rules' craft's only
  and plays no part on a lane.
- So: a way laid round from wherever a sample happens to fall, with a first piece nobody checks her hull along.
  Fix (line 2), in `layRound`: a stretch taken round whose pieces her hull does not fit along is taken round again from
  further back along the kept way (another LAY_BACK, a few times), keeping the first that fits all along; and nothing
  else changes where the first one fits.

### Line 2: done (ff3d716a)
- `layRound` (keepoff.ts, the shared lane search): a stretch taken round whose pieces her hull does not fit along
  (`lineFits` at no slack) is taken round again from LAY_BACK further back, at most LAY_AGAIN (4) times, keeping the
  first whose pieces all fit; if none does, the first way stands, as before. Nothing changes where the first fits.
  No change to the piers, the berth, `pier-run.ts`, `steps.ts` or 16b's scenes.
- Every lane run arrives: berths, ship and trader 28 of 28 each (were 26 of 28 together on 6c3153d4), 0 through.
- The full solid-check does **not** pass whole: the fleet floor (179) is not reached; see line 3.

### Line 3: partly done (a61a6702)
- Fleet: the rules' `wayRound` takes a `held` flag; the fleet passes it while a cog is being held (fleet.rules.ts).
  A held cog lying clear with her bow more than 90 degrees off her way's first piece, where she cannot turn onto it in
  place, comes clear first (19d's `comeClear`) instead of keeping the straight piece she cannot take. Seed 12's cog-1 no
  longer lies bow-in in the inlet for five orders. Without the `held` gate the same rule went down to 155 (stalls in seed 7 and the duel scenes).
- Numbers (got there + walled, through), 6c3153d4 then now:
  fleet 164+9 = 173 then 167+9 = **176** of 200 (floor 179, not reached; floor left at 179);
  hulk 36 of 37 then **36** (floor 34; meets the "at least 36");
  sloop 31+1 = 32 then **32** of 35 (floor 33, not reached);
  lanes 26 of 28 then **28 of 28**; through 0 then **0**.
- Floors are not lowered and not raised: the fleet and the sloop are below theirs.
- Tried and put back (each made it worse or did nothing): the fleet on `nearest` ways (157); an A* cost for straight
  gaps the hull fits (166, a reshuffle); a nearest way pushed on straight toward its mark (sloop unchanged).
- Seed 12 cog-1: no longer stuck in the inlet. Seed 12's first, cog-2 (to 86.8,64.8) and cog-3 (to 106.9,72.4) still miss some orders.

### Line 4: done
- Targeted tests pass: src/empire/voyage, src/life/lights/ships, fighting/duel and fighting/foes (16 files, 115 tests);
  the rest of src/life/lights/fighting (40 files, 169 tests, with the sizing at FLEET_SEEDS=60).
  In src/life/lights/sea, 222 tests pass and only solid-check fails, on the fleet floor (176 of 179).
- 05f three cogs against five, 300 seeds: lost 0.91 (unchanged). duel/hand.test.ts (10a's hand that leads) passes.
- `tsc --noEmit` is clean, and eslint on keepoff.ts and fleet.rules.ts is clean.
- Free build line: 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1, unchanged. No save shape changed (no state fields
  touched), so old saves load as before. No player text.

### Traps
- The check's fleet runs cascade: each order starts where the last left the ships, so any change in the way search
  moves the fleet total by about ±5 with no real gain or loss. Judge a fleet change on the full run, never on one place.
- `--exclude` on the vitest command line did not drop solid-check from a folder run; run src/life/lights/sea knowing it
  includes the 2.5-minute check.
- CellKeys in keepoff are numbers, not strings.

### Asks
- **The pocket aims (about 11 of the held fleet and duel runs).** Boat-mend 63.4,91.8, the fleet's 62.3,91.7 and the
  first boat's 66.3,93.2 are reached only through a gap of about 2 columns at x 60-61, rows 93-95. A cog (3.34 x 1.5)
  fits through it straight, but the lane grid's wet cells (a B x B square clear at 0 and 45 degrees) refuse it. Either
  the scene's aims move out of the pocket (16b's scenes, not mine), or a later order gives the A* a narrow-gap move
  that is checked with `lineFits` (my try at this reshuffled the fleet to 166).
- **Late arrivals.** Boat-mend's run to 64.8,112.1 arrives in 29-36 s against limits of 27-29 (four runs), and
  goods/voyage/duel cog-3 to 51.1,112.6 is the same (three). Do the check's time limits for those orders want to be
  longer? That is the check's own choice of limit, not the way search.
- **Sloop 32 of 33.** Boat-mend bearing 270 holds at 10.1 off her (needs under 10), and seed 12 bearings 90 and 330
  never close. Bearing 210 is walled (no pose comes within 10). It wants its own look in the duel's `roundTo`.
- The fleet floor stays at 179, which this branch does not reach (176); the director decides whether to merge as is.
