# 03b people start from the first town                                             (core)
Model: Opus   Branch: studio/home/03b-people-from-the-first-town   From: lights/main once Platform 05 (prices) has merged
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-home3b
Starts: when a slot is free. May run beside every order with a browser. Browser: no (the director takes the picture).

The part of order 03 that was left whole (read 03's "People start from the first town" item and its
Result first: this order is that item, with three names changed).

## What the player gets
A house on new ground over the water stays dark and empty until people can get there: by a bridge she
builds, or carried over in her boat. Settling a second shore is something she does, not something that
happens.

## Done when
- New people land only at the first town's pier. A home is **reached** when a walk leads from that pier
  to its door (bridges count). An unreached home stays empty and reports why.
- On the Empire (`src/empire/lights-api.ts`), with these names (03's `aboard` is taken by the
  lighthouses' load):
  - `embark(n: number): number` takes up to n people with no home onto a boat at the first town's pier;
    answers how many went.
  - `land(n: number, at: CellKey): number` sets down up to n of those carried at `at`; homes within 30
    steps on foot of that place count as reached from then on; answers how many came ashore.
  - `carried(): number`, how many are on the boat now.
  - `unreached(): readonly { home: number; at: CellKey; why: 'no-walk' }[]`.
- Nobody already living in a home is moved or lost: an old save with homes over the water keeps the
  people it has (those homes count as reached from the day the save was made), and loads without a throw
  from every fixture under `src/empire/lights/**/fixtures/`.
- Kept in the save (who is carried, which places were landed at), read so a missing or broken part never
  throws.
- Tests in `src/empire/lights/goods.test.ts` or a new file beside it: houses over the water stay empty;
  filled once a bridge joins; filled by `embark` and `land` without it; the old-save case above.
- A prepared scene `over-the-water` (`src/life/lights/home/scenes/over-the-water.scene.ts`, from `town`):
  four empty houses on the island across the channel, the boat at the pier, 8 people with no home. Its
  test opens it as the shell does and holds `unreached().length === 4`.
- Targeted tests pass (`src/empire/lights`, `src/life/lights/home`, `src/app`); typecheck and eslint clean
  on your files; the Free build line unchanged. "reached" is already in the glossary.

## Yours to touch
`src/empire/lights/home/**`, the Home section of `src/empire/lights-api.ts` (added only), the new scene
and tests. The pacing simulator must still pass its chapter 1 to 3 groups; if its model player now needs
to carry people, say so under Asks and do not edit it.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` above the Log. Order 03 (the item and the
Result). `src/empire/lights/home/goods.ts` (how "steps on foot" is walked today: use the same walk).

## Not in this order
Anything on screen: the boat taking people aboard and setting them down is Sea's order 09. Traders.

## Result   (the builder fills this in, then stops)
