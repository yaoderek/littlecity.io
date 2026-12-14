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

**2. Any pier (a55f9a07).** `src/life/lights/sea/any-pier.test.ts`: on seeds 7 and 12, the first twelve runs
`pierRuns` offers (in sight first), three Docks laid on each, her berth by `lieAt`, the trader's ways to every town
laid by `SeaRoute.round`, her cog ship and the trader's cog each sailed out and home by the Keeper. It passes: 12
piers at 12 of 12 lanes on each seed, no stop, nothing through. The fix is all in keepoff.ts `layRound`:
- the hairpin pass may now also cut points *before* a turn (up to 12 gone, 8 after), so the doubled-back end on
  `boat-mend` is cut and the lane runs …73.75,142.75 straight to 68.50,136.50;
- a lane's end at a pier (a bad berth) is left by `spinOff`: out along her heading to the first point where her
  hull turns round clear, so she does not turn beside the pier head; where no such point exists (seed 12's narrow
  pockets, about 2-3 columns wide) the lane starts or ends at its own first or last clear sample within 6 columns.
- These two are for lanes only (`layRound(..., lane = true)`); `wayRound` (fleet, sloop) passes `false`, since
  they cost the fleet 3 runs (173 of 176) when shared. The backward hairpin cut is shared.

**4. Checks.**
- Numbers, whole solid-check before (16c at c29ee057) and after: lanes, ship 26 of 28 to 28 of 28, trader 26 of
  28 to 28 of 28 (the four `boat-mend` runs); fleet 167 + 9 walled = 176 both; hulk 36 of 37 both; sloop 31 of 35
  both; nothing through, both.
- The hulk's floor is raised to 36. The fleet's stays 176 (reached exactly).
- **solid-check does not pass whole:** the sloop's floor is 32 and it reaches 31, as it already did on 16c before
  any change here (the floor was set on 16b's berth). The run held: `boat-mend`, bearing 330 from 44.5,103.4, the
  sloop at 47.4,105.3 heading 213, least 10.4 from her at 57.4,102.5 (it needs under 10). Not lowered.
- Passing: any-pier (both seeds), every-scene seed 7 parts 2, 3, 4; `src/empire/voyage`, `src/life/lights/ships`,
  `src/life/lights/fighting` (49 files, 245 tests); `src/life/lights/sea` apart from solid-check (23 files, 228
  tests); typecheck; eslint on keepoff.ts, any-pier.test.ts, solid-check.test.ts. Free line
  78d81893f0ac28b8e2fbbaa8dc179c134e945fb1, unchanged.

**Not done.** The sloop's 32nd run (above). `pier-run.ts` untouched (no refusal was needed).

**Traps.** A whole-sea A* stretch ends at the first lane sample it meets, which may lie past the turn: the hairpin
then sits *before* the corner, and a cut of points after it alone never passes its bend test. The every-scene
parts take about 50 s each here; the whole solid-check about 150 s.

**Asks.**
1. Home (reach/walk graph): with the trunk's no-view pier (docks at 62,0,93..95) home 579's door at 61,1,96 is
   unreached on `boat-mend` and `boat-oil`. A dock diagonally beside a door should not take the door's walk node;
   if 16c's in-sight pick is not merged, this comes back.
2. The sloop's floor: a small order for the duel's approach to her at 16c's berth on `boat-mend` (it stops 10.4
   off, heading away), or the director's word that 31 is the floor on this berth.
3. In seed 12's narrow pockets a lane now ends at its last clear sample, up to 6 columns short of her pier, when
   no point lets her hull turn clear. Is a ship stopping there (not alongside) acceptable to the fleet and the
   trader's look, or should such runs be refused in `pier-run.ts`?

## Director's notes (after the merge, 2026-12-14)
Merged with 16c. The whole solid-check passes with the sloop's floor at the 31 it reaches from 16c's berth (my
call). Answers: (1) a dock beside a door leaving a home unreached is Home's walk graph's to fix: a fix card.
(2) The sloop's 32nd run is a later order. (3) A ship stopping 6 columns short of her pier is not acceptable:
fix card 19g, `pier-run.ts` refuses a run where any lane ends more than a column short of its berth.
