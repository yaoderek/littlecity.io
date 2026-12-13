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
