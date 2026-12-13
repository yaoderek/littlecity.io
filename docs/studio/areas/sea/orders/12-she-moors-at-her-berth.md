# 12 she moors at her own berth            (fix, rules only)
Model: Opus   Branch: studio/sea/12-she-moors-at-her-berth   From: lights/main with Fighting 05d merged
Starts: now. Browser: no. About 35 turns: stop at 45 whatever is left, with the Result written.

## What the player gets
When she leaves the helm at her own pier the boat moors, every time. Today a bottle lying near the berth
on the default world can stop it.

## Done when
1. **Her berth wins.** Leaving the helm within reach of home's berth moors her, whatever find lies near.
   Elsewhere, a find within reach stops the mooring only while it still has something to offer (not
   taken, not relit). Read `takeHelm(false)` in `src/empire/voyage/voyage.ts` and Fighting 05d's Result
   (its first Ask) first. Tests: seed 7 at home's berth with the bottle untaken and taken; a find
   elsewhere untaken and taken; an old save loads and moors.
2. **A craft's size is public.** Sea's public face says each craft's length and beam in columns (for
   example `hullOf(kind): [long, beam]` beside `HULL`), from the numbers the boats are already drawn by,
   not a second copy. A test that every craft of hers has one.
3. Targeted tests only (name the files), typecheck and eslint on your files, the Free build line
   unchanged.

## Yours to touch
`src/empire/voyage/**`, `src/life/lights/sea/**` (rules and public face only, nothing drawn), tests
beside them.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` (top). The Result of
`docs/studio/areas/fighting/orders/05d-the-duels-loose-ends.md`.

## Not in this order
Anything drawn. Her sail in a fight (Sea 11). The duel's rules.

## Result   (the builder fills this in, then stops)

Commits: b0328af0 (the mooring) and this Result. Rules only; no browser, no picture. Line 1 done; line 2 not
reached on the turn budget (what was found is below, ready for the next agent).

**What was built** (`src/empire/voyage/voyage.ts`, `takeHelm(false)`).
- `BERTH_REACH` (exported, `LAND_REACH + 4` = 12, the reach the berth already had inside `landing()`): left
  within it of home's berth, she always comes in (`landing()`, where her berth carries its bonus of 6), whatever
  find lies near.
- Elsewhere a find within FIND_REACH keeps her where she is only while it still offers something: not salvaged,
  relit or mended (`stillOffers`, read from `rules.finds()`; a shoal is never done, so its net still holds her).
- `VoyageRules.finds()` may now also give `salvaged` and `mended` (the real Empire already does). A host that
  gives only `seen` and `relit` (an old host, the tests' fake rules) counts only `relit` as done.

**Done when.**
1. Done. Tests in src/empire/voyage/voyage.test.ts, "she moors at her own berth (Sea 12)": "seed 7: the bottle
   lies within reach of home's berth; left there, she moors at her berth, the bottle unread or read" (both
   unread and read, at the pose nearest the berth with the bottle in reach and one 3 columns further out);
   "away from home: beside a find still to be taken she lies where she is; once it is taken she comes in to the
   shore"; "an old save (her pose alone, rules that know only seen and relit) loads beside the bottle and moors
   at her berth". All three fail on the old rule (checked by putting it back for one run).
   Trap: a test world has no town beach, so the berth is laid off the cove (59.2, 94.6), 14 columns from the
   bottle. The game lays it off the beach's wreck; the tests pass that wreck as (57.4, 102.4), the berth Fighting
   05d measured, which puts the bottle within reach.
2. Not done. No public call for a craft's size yet. What was found: the first boat is `HULL` [3.1, 1.25] in
   `src/empire/voyage/sailing.ts`; a ship is drawn by `rigOf(drawingOf(kind).hull, 0)` scaled by
   `drawingOf(kind).scale` (`src/life/lights/ships/fleet.system.ts` `lengthOf`: long = (bow - stern) × scale,
   beam = 2 × halfBeam × scale); `drawingOf` and `SKIFF_SCALE` 0.72 live in `src/life/lights/ships/director.ts`
   (Ships' file); the dinghy is `fishingBoatSpec()` at scale 1, BOATS.fishLength 1.1 × fishBeam 0.44. Rules files
   may not import life, so `hullOf(kind)` beside `HULL` (empire) cannot read `drawingOf`: see Asks.
3. Done for what was changed: voyage.test.ts 35 passed; typecheck clean; eslint clean on voyage.ts and
   voyage.test.ts; Free build line below.

**Asks.**
- Ships: move `drawingOf` and `SKIFF_SCALE` from `src/life/lights/ships/director.ts` down to empire (for example
  `src/empire/voyage/sailing.ts` or `src/empire/lights/sea/`), director re-exporting them, so Sea can give
  `hullOf(kind): [long, beam]` beside `HULL` from `rigOf` (parts, which empire may import) without a second copy.
  Then line 2 is one function and one test for a fresh Sea agent.

**Free build:** 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1 (unchanged).

## Director's notes (after the merge, 2026-12-13)

Merged as `e6d1f7db`. Free build line held, typecheck and eslint clean. Seen in the game, by the page's
own word (`.context/director/ask-moor.mjs`, `ready=price-blocks`, seed 7): she sails 6.7 columns off her
berth and the helm is left. On the build before (the dev site at `229177bf`) she stays adrift at
(53.7, 109.1); on this one she is back at her berth (59.0, 105.6). The builder's worry (that a test
world's berth is not the game's) is answered: the game's berth is in reach of the bottle and the fix holds.

**Went where.** A craft's length and beam: it needs `drawingOf` and `SKIFF_SCALE` moved down from
`src/life/lights/ships/director.ts` into empire. A fix card on the board; Fighting 05e waits on it only
for its fourth line and is written without it.
