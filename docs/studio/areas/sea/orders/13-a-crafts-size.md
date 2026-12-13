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

Commits: bde216dc (line 1), dbcb92df (line 2) and this Result. Rules only; no browser, no picture.

**Done when.**
1. Done. `SKIFF_SCALE` (0.72) and `drawingOf(kind)` now live in `src/empire/voyage/sailing.ts` beside `HULL`,
   word for word; `src/life/lights/ships/director.ts` imports them and re-exports them
   (`export { drawingOf, SKIFF_SCALE }`), so `yard.system.ts`, `fleet.system.ts` and `director.test.ts` read them
   as before, unchanged. sailing.ts imports only a type from `@/empire/lights-api`, `@/parts/actors/ships/rig`
   and `@/style/boats`: nothing from life. Shown by director.test.ts (unchanged, passes) and
   src/empire/voyage/sailing.test.ts "a ship's is her drawing's rig at her drawing's scale; the drawings'
   numbers are the ones they were".
2. Done. `hullOf(kind: CraftKind): readonly [length, beam]` in sailing.ts: `first` gives `HULL` itself; `dinghy`
   the fishing boat she is drawn as, unscaled (`BOATS.fishLength` × `BOATS.fishBeam`, src/life/lights/sea/meshes.ts
   `dinghyMesh`); skiff, cog, galleon `rigOf(drawingOf(kind).hull, 0)` as (bow − stern) × scale by
   2 × halfBeam × scale. `lengthOf` in fleet.system.ts now reads `hullOf` and halves it (bit-identical: halving
   is exact), keeping no sum of its own; its `rigOf` import is gone. Tests in src/empire/voyage/sailing.test.ts:
   "every kind of craft the game has gives a size", "the first boat's is HULL", "a bigger craft is longer than a
   smaller one: dinghy, skiff, cog, galleon".
   Sizes (columns, long × beam): first 3.10 × 1.25; skiff 2.405 × 1.08; cog 3.34 × 1.50; galleon 6.04 × 1.50;
   dinghy 1.10 × 0.44.
   Trap worth knowing: the skiff (a small cog at 0.72) is shorter than the first boat (2.4 against 3.1), so
   "bigger is longer" holds among the bought ships and the dinghy, not against the first boat.
3. Done. `src/empire/voyage src/life/lights/ships`: 6 files, 59 tests passed (55 before, 4 new). Typecheck clean.
   eslint clean on sailing.ts, sailing.test.ts, director.ts, fleet.system.ts.

**Not done.** Nothing in this order. The duel does not read `hullOf` (Fighting's, afterwards).

**Asks.** None.

**Free build:** 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1 (unchanged).

## Director's notes (after the merge, 2026-12-13)

Merged with Fighting 05e as `d9df73a4`. Free build line held, typecheck and eslint clean. 22 tool calls,
everything done: an order of two lines is the right size. `hullOf` gives the first boat 3.10 by 1.25, the
skiff 2.405 by 1.08, the cog 3.34 by 1.50, the galleon 6.04 by 1.50, the dinghy 1.10 by 0.44. The duel
reads it in Fighting 05f.
