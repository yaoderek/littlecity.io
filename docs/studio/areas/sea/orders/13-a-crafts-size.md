# 13 a craft's length and beam, said once            (fix, rules only)
Model: Opus   Branch: studio/sea/13-a-crafts-size   From: lights/main with Sea 12 merged
Starts: now. Browser: no. About 30 turns: stop at 40 whatever is left, with the Result written.

## What the player gets
Nothing she can see yet. The fight, the berths and the pictures will all take a ship's size from one
place, so a cog is never fought as if she were the first boat.

## Done when
In this order, a commit after each.
1. **The drawings' sizes live in the rules.** `drawingOf` and `SKIFF_SCALE` move from
   `src/life/lights/ships/director.ts` down into empire (beside `HULL` in `src/empire/voyage/sailing.ts`,
   or `src/empire/lights/sea/`), and `director.ts` gives them on from there, so nothing that reads them
   changes. Nothing drawn changes by a pixel: the same numbers, moved.
2. **`hullOf(kind): [long, beam]`** in columns, public beside `HULL`: the first boat gives `HULL`; every
   other craft the length and beam its drawing has (as `lengthOf` in
   `src/life/lights/ships/fleet.system.ts` works them out, which then reads `hullOf` and keeps no sum of
   its own). A test: every kind of craft the game has gives a size, the first boat's is `HULL`, and a
   bigger craft is longer than a smaller one.
3. Targeted tests only (`src/empire/voyage`, `src/life/lights/ships`), typecheck and eslint on your files,
   the Free build line unchanged.

## Yours to touch
`src/empire/voyage/sailing.ts` (or a new file beside it), `src/life/lights/ships/director.ts` and
`fleet.system.ts` (only the lines that read the moved things), tests beside them.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` (top). The Result of
`12-she-moors-at-her-berth.md` (line 2 and the Ask: what was found is there).

## Not in this order
The duel reading it (Fighting's, afterwards). Any size changed. Anything drawn.

## Result   (the builder fills this in, then stops)
