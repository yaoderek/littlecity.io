# World 01 The hand-made world: the chart and the first two wonders      (core)
Model: Opus   Branch: studio/world/01-the-hand-made-world   From: lights/main
Browser: yes, one, port 5371. World 02 (rendering) runs beside on 5373 and owns `src/render/`. About 130 turns, stop at 150.

## Why
Read `docs/studio/FIRST-PRINCIPLES.md` whole first. Derek: "I don't expect like random auto-generated cities just all
around. I want actual megastructures ... the world tree, like some of the other crazy builds, like stuff even beyond
these." The world is designed by hand and is the goal everything else is worked back from.

## Build
1. **The chart.** A new hand-made Empire world, 512 a side (its chart in FIRST-PRINCIPLES.md): home where it is today
   at the south, the early places near it as they are, a named slot for every wonder at its place. One file holds the
   chart (positions, footprints, which wonder), not scattered constants. `?empire=new` makes this world. Old Empire
   saves must still open, with their own world as saved (prove it with `src/world/big/fixtures`). If 512 cannot work
   (grid limits, saves), use the largest that does and say why under Result.
2. **The World Tree** in its slot, built with the showcase kit (`server/showcase-kit.ts`, `src/scenario/builder.ts`
   `TownBuilder`; start from `server/showcase-fantasy.ts` `worldTree`), bigger than the showcase one: taller than
   anything else in the world so far, a town in its boughs, its lighthouse in the crown.
3. **The Drowned Cathedral**, new: spires and a rose window rising out of the sea, half under water, its light in
   the tallest spire.
4. Scenes: `ready=world-tree` and `ready=cathedral` (her ship near it at the helm, mist cleared round it, by day);
   `&at=dusk` works on both.
Each wonder: judge it against `.context/wt-showcase/.context/showcase/world-tree.png`, `upside-down.png`,
`sky-village.png` and `babel.png` (in the prague folder). If it isn't as striking, it isn't done.

## Not yours
`src/render/` (World 02's: it makes a world this big draw fast; tell it under Asks what you stamp and where). No new
mechanics. The Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Done when
Pictures at 1440 × 900 in `.context/world-01/`, every one opened: `tree-helm.png` (from her helm, the tree filling
the view), `tree-far.png` (from far off, its silhouette over the mist), `cathedral-helm.png`, `cathedral-dusk.png`,
`chart.png` (the whole chart from above). Frame time in each scene noted. Targeted tests (`src/world/big`), eslint on
your files, every-scene for your scenes on seed 7. A commit after each line.

## Asks

## Result   (the builder fills this in, then stops)
