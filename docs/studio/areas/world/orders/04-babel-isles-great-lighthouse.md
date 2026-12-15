# World 04 The Babel Spire, the Floating Isles, the Great Lighthouse      (core)
Model: Opus   Branch: studio/world/04-babel-isles-great   From: lights/main (World 03, Slice 01c merged)
Browser: yes, one, port 5375. Slice 02 (one blast) runs beside on 5379 and owns the blast, guns, gun towers and
wreckage. About 130 turns, stop at 150.

## Why
Read `docs/studio/FIRST-PRINCIPLES.md` (the world chart), then World 03's order and Result
(`03-three-more-wonders.md`): the same kit, slots and scene pattern (`src/world/big/chart.ts`,
`src/life/lights/wonders/`). Slice 01c gave every built wonder a dark light at its foot lit with E for gold
(`tree-light.scene.ts`): your three get theirs the same way. Derek: "the crazy builds, like stuff even beyond
these". Judge each against `prague/.context/wt-showcase/.context/showcase/`; if it isn't more striking, it isn't done.

## Build, in its chart slot, each with its scene
1. **The Babel Spire** (`ready=babel`, slot `babel`): a spiral tower in tiers, each tier a ring of arches with a
   town on its terrace, a ramp winding up the outside, the light at the top, the tallest thing in the far sea
   after the Great Lighthouse. Leave flat gallery ledges on three tiers where Slice 02's gun towers can stand
   later (mark them in a list the slot exports; build no guns).
2. **The Floating Isles** (`ready=floating-isles`): five or six islands of earth and rock hanging in the air at
   different heights over the sea, each with a village, joined by rope bridges, each held down by a chain of
   blocks to the sea floor, waterfalls off their edges (a column of water-blue blocks). The light on the highest.
3. **The Great Lighthouse** (`ready=great-lighthouse`, slot (448, 448), 80 across): a tower the size of a
   mountain on a rock island, a city climbing its base, the lamp at the top far above everything else. It is the
   last goal: the far silhouette must be plain from anywhere on the chart within 300 columns. Its light stays
   unlit and locked (`guarded`) until every other wonder is lit: a plain rule, one line in its tag.
If the far islands in the 256 corner of the old map get in the way of a slot, remove them.

## Not yours
The blast, guns and wreckage (Slice 02). The camera and the mist (Slice 01c's, merged). No new mechanics except
the Great Lighthouse's lock. Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged; nine languages.

## Done when
Per wonder, pictures at 1440 × 900 in `.context/world-04/`, every one opened: `<id>-far.png` over the mist,
`<id>-near.png` from her ship, and `great-from-home.png` (the Great Lighthouse on the horizon). Frame time in each.
Targeted tests (`src/world/big`, `src/life/lights/wonders`), eslint on your files, every-scene for your scenes on
seed 7. A commit after each wonder.

## Asks

## Result   (the builder fills this in, then stops)
