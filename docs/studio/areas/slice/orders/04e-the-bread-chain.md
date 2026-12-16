# Slice 04e The bread chain: field, windmill, bakery, bread at the stall      (core)
Branch: `studio/slice/04e-bread`   Worktree: `prague/.context/wt-studio-slice04e`   From: lights/main (latest)   Port 5391.
Model: Opus 5.5. No hard turn cap; high quality bar; commit as you go. Beside you: World 10, Platform 20, Fighting 14;
never touch their worktrees.

## Derek, 2026-12-16 (his words)
"Add the windmill and farm mechanics. Make the field pretty cheap: your default size is a batch of four [squares] for the
field and it only costs one block to place. That way you can place more farms and fields. Otherwise blocks are unequal,
because a house is a block too." And: the same progression mechanics as the early game everywhere (Missions, tuckable
hints, the hand, unlocks, gold and blocks), one plain step at a time.

## What the player gets
1. **The Field**: placed four squares (two by two) at a time by default, **1 Block for the four** (Derek's call; the
   Slice 04d agent asked, the answer is yes). Wheat grows on it and is harvested by itself, as the orchard's apples are.
2. **The Windmill**: priced in Blocks or a small gold sum she can reach soon after the orchard sells (today 90 gold: tune
   it to the start's pace), turns wheat into flour; its sails turn.
3. **The Bakery**: a building she places (today it is a shop the game picks for itself: make it a piece or an Almanac
   building she can build plainly), turns flour into bread; the stall sells bread, worth more than apples.
4. **Guided like the orchard**: after the orchard sells (or offered beside it), a Mission "Bake bread for your stall" and
   its hints, one at a time: "Plant a field: four squares for one Block", "Build a windmill beside it", "Build a bakery",
   each with the pencilled ghost of where it fits and the tutorial hand on its piece; the stall's coin rises when bread
   sells. Uses the Empire's own goods and chains (`src/empire/lights/home/goods.ts`, `chains.ts`).
5. Reachable in the first ten to fifteen minutes; does not hold up the ship (the mend, dock, set sail, shipyard stay as
   they are; bread is a second earner, not a gate).

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, the Results of Slices 04b, 04c, 04d (`04d` says what was begun: the
Garden lays four squares by default); `src/empire/lights/home/*`, `src/ui/lights/guide/*`, the tray.

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Every line in nine languages. Prepared scenes
`ready=bread-field`, `ready=bread-mill`, `ready=bread-sold`. Pictures from the built game at 1440 × 900 in
`.context/slice-04e/`, opened. Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after each
unit, no attribution. Write the Result: the chain, prices, the pace on seed 7, scenes, pictures, what is not done, Asks.
