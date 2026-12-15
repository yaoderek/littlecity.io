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
- **World 02 (src/render/).** What is stamped and where: the Empire map is now 512 a side for every new world
  (`src/world/big/chart.ts` CHART_SIZE); the seeded world sits unchanged in the near sea, columns [0,256) each way.
  Every wonder has a slot in `SLOTS` (middle, `across`, box by `slotBox`); no slot crosses column 256 or comes within
  16 of the edge. A built wonder is stamped (`src/world/big/wonders.ts` `stampWonders`) as plain world blocks, floors,
  edges and land inside its box, numbered on from the world's own; `plan.wonders` carries for each: id, ring, box,
  `built`, `light` (chart cell), `top` (level) and `cells`. Built now: the World Tree at (336,112), box 80, top 60,
  about 4900 blocks; the Drowned Cathedral at (212,328), box 64, top 46, about 1900 blocks. Far silhouettes can be
  read from `top` and `box`. Grid keys past 256 use bits 22 and 23 (`src/core/grid.ts`); keys under 256 unchanged.
- **Sea (src/empire/jobs/helm.ts).** The chase eye cannot frame a wonder: at most about 12 degrees above level, so from
  any distance she can sail at, a 60-level tree shows only its foot (see tree-helm.png). Wanted: near a wonder, the
  eye draws back and up (as it does for a beacon's lamp) so the whole wonder is in view. Also: the middle sea has no
  lit water of the chain's, so the wonder scenes WRITE a sea light round the wonder (`addSeaLight`, id
  `wonder:<id>`, reach 76) or her lamp founders her there. Who lights the middle sea in play is open.
- **Director / Lighthouses.** A wonder's light is a world `lighthouse` stack, so the existing `lightsOf` makes it a
  great light already lit. Decide whether wonder lights start burnt out (to be relit). `tuning.ts` `CHAIN.map` stays
  256: the old Great reach covers only the near sea; decide whether it becomes 512. The generated far bands and the
  old Great Lighthouse near (211,206) are still in the near sea; the chart's own Great Lighthouse slot is (448,448).
  Home stays north-west, so the rings run south and east from it.
- **Platform.** `src/app/ready/every-scene/check.ts` now compares the boot's landing with `landingOnChart(...)` (the
  stream's column indices on the 512 map); it failed for every scene after the chart opened.

## Result   (the builder fills this in, then stops)
Built, on `studio/world/01-the-hand-made-world`, a commit per line:
- **The chart** (0a06f39d). `src/world/big/chart.ts`: 512 a side, ten named slots in rings from home (the World Tree,
  the Upside-Down City, the Drowned Cathedral, the Sky Village; Babel, the Sea Wall, the Star Fortress, the Colossus,
  the Floating Isles; the Great Lighthouse). `?empire=new` makes it (LANDING 4: landing 3 on the chart with the
  wonders stamped). Home and the early places are untouched (no-throw 001-010 and opening/before pass on the near
  sea, fingerprints not re-taken). Old 256 saves open on their own land, widened (`save.ts`, tested).
- **The World Tree** (500d8162). `src/life/lights/wonders/world-tree.ts`, built with the showcase kit's rules
  (`kit.ts`, every piece through canApply): a root-island and stair, a six-square trunk, four storeys of boughs with
  hanging gardens, tree houses, stalls and bridges, and a crown thirty squares across in nine tiers with a ring of
  tree houses on top and its lighthouse at level 60, the tallest thing in the world. Scene `ready=world-tree`.
- **The Drowned Cathedral** (644b85bd). `src/life/lights/wonders/cathedral.ts`: the sea for its floor, two
  west spires, a rose window and a door the sea runs in at, nave windows down to the water with buttresses and
  pinnacles, broken transepts, an apse of pillars, the light in the crossing spire at level 46. Scene `ready=cathedral`.
- **Pictures** (`.context/world-01/`, 1440x900, all opened) and frame time (shared GPU, mean / p95 ms):
  tree-helm.png 16.7 / 16.8; tree-far.png 29.4 / 49.9; tree-dusk.png 23.2 / 33.4; cathedral-helm.png 21.7 / 33.4;
  cathedral-dusk.png 27.8 / 33.4; cathedral-far.png 20.5 / 33.4; chart.png 16.7 / 16.7. The picture tool:
  `src/life/lights/wonders/testing/look.mjs`.
- **Tests.** tsc; eslint on every file touched; src/world/big (empire-world, save, lighthouses, no-throw 001-010),
  opening/before, core/grid; every-scene seed 7 parts 3 and 4 (the parts holding both scenes): all pass. Free line
  unchanged (78d81893...).
- **Not done / short of the bar.** tree-helm.png cannot show the tree filling the view (the helm eye; Asks, Sea):
  it shows the root-island and trunk, the crown is out of frame; tree-far.png shows the whole tree. A few thin piers
  still drop from the crown's edge to the boughs. The tree is not yet as wild as the showcase picture (fewer
  boughs win their room than planned). chart.png is mostly mist, as a new world is.
