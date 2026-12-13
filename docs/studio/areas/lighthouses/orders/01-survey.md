# 01 survey                                                                    (lead-survey)
Model: Fable   Branch: studio/lighthouses/01-survey   From: lights/main at the commit holding this order
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-lh   Browser: no

You are the Lighthouses lead for this one run. You write; you do not build. Your output is the brief's top
rewritten and the work orders, good enough that builders can start the minute you stop.

## What the studio gets
The campaign's backbone decided: where the ten or so lesser lighthouses and the Great one stand in the
world, in what order they are chased, what each costs, who guards it and what its trick is, what one
lighthouse is made of as a folder of files, and the orders that build the chain and its first three.

## Do
1. **Read what exists.** No browser. The one dead beacon and how it is found, priced and relit
   (`src/world/big/finds.ts`, `src/empire/lights/sea/rules.ts` and `water.ts`, `src/life/lights/finds/`,
   `src/life/lights/sea/start.ts`); the nations, their forts and the forts' beacons
   (`src/world/big/nations.ts`, `empire-world.ts`, `src/empire/lights/fighting/`, `neighbours/`); the
   chapters (`src/empire/lights/shared/chapters.ts`); the size of the world and how many landmasses a seed
   has, and where (write a small node script against the world generator for seeds 7, 11 and 23 and print
   the landmasses, the towns, the forts and the beacon with their distances from home; keep it and its
   output in `.context/survey/`). Is there a Great Lighthouse in the world or the rules today? Say so.
2. **Rewrite `docs/studio/areas/lighthouses.md` above the Log** (60 lines at most). Keep Direction exactly
   as it is. Replace "The director's calls" with **The chain**: decided, in the player's terms. Settle:
   - how many, and where: the rule the world uses to place them so that each is within reach of one before
     it (70 columns for the first boat, 105 for a ketch or cog), they lead outward through every part of
     the map, the nations' forts hold some, and the Great one is last and farthest. Give the numbers for
     seed 7 from your script. Say what happens to today's single beacon and to a save made before this;
   - the order of chase: what `nextLighthouse()` answers, whether there is ever a choice of two (my lean:
     yes, from the fourth on, a near easy one and a far rich one), and how the player always knows which;
   - the list, one line each: name, place, price, guard, trick, gift. Ten lesser and the Great one. No two
     tricks alike. The first three peaceful (no gun, no squads); from the fourth on they may need what
     Fighting and Neighbours will build (the ship's gun, squads landed from a ship, simple fleet command,
     a town that joins, the bought powers): name the dependency on each line. Use Derek's examples: one
     heavily walled off, one that is simply a great many enemies, one that needs a power from above, some
     held by the Red Sails, the Iron Fleet and the Grey Court. Prices rise so that a lighthouse is an
     evening's wanting, not a tap: say them in gold and in what must be made or carried;
   - the four gifts of relighting, exactly: how far the water is lit, how much ground clears and that it
     can be built on, what comes home, how the next is pointed out;
   - the Great Lighthouse as the boss fight, in outline only (its own order later), and that play goes on
     after it;
   - **the slot**: what one lighthouse's folder holds (`src/life/lights/lighthouses/<name>/` with
     `<name>.rules.ts`, `.show.ts`, `.lines.ts`, `.scene.ts`, `.test.ts`), what the shared chain gives it
     (its place, its state dead/contested/lit, the price being paid, the relight), and what it must make
     true. You do not write the slot's code.
3. **Write the orders** as `docs/studio/areas/lighthouses/orders/02-….md` onward, in the shape given in
   `docs/studio/STUDIO.md` section 7 ("Work orders": read that part only). Three to five orders, each one
   deliverable of at most about 150 turns, rules before life before screen; say which may run side by
   side and which need a browser. The first is the chain itself (the world's placing, the rules, old saves,
   `nextLighthouse()`), with no browser. The last builds **the first three lighthouses through the slot**.
   Each order with something to see names its prepared scene and what the picture must show.
4. **Log**: ten lines at most under the brief's Log.

## Know before you write orders
- Content is found by file name (HOW-TO-WORK.md, "Adding one piece of content"; the template is
  `src/life/lights/sea/met/driftwood/`). The rules are split by area under `src/empire/lights/`.
- Sea owns lit water, the lamp, the shapes above the mist and the answering beam (Sea orders 02, merged,
  and 03, building now: read `docs/studio/areas/sea.md` top and both orders). Do not redo them; say what
  you need from them.
- Fighting and Neighbours have no core yet. Orders here must not wait on them: guarded lighthouses are
  listed with their dependency and built later as cards.
- There is no robot player. Derek plays. An order is done when its builder has seen it in the built game.
- Empire is unreleased: the world for a seed may change. A save of today's Empire must still load.

## Yours to touch
`docs/studio/areas/lighthouses.md`, `docs/studio/areas/lighthouses/orders/**`. Scripts and output under
`.context/survey/` (untracked). No source file.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/lighthouses.md`. `docs/studio/STUDIO.md` section 7 from
"What a slot must be" to the end of "Work orders", and section 9. `docs/studio/areas/sea.md` (top),
`fighting.md` and `neighbours.md` (Direction only).

## Not in this order
Building anything. The Great Lighthouse's fight in detail. Fighting's or Neighbours' cores.

## Result   (fill this in, then stop)
