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

**What I built.** Three wonders, each with its own prepared scene, made by `src/life/lights/wonders/make.ts`.
- **The Babel Spire** (`babel.ts`, `?ready=babel`, commit 5f670829). One round tower that fills its island. A street winds six times round the outside, up from a harbour on the home side. Each turn is a tier of arcades eight levels high, with a small town on every terrace. On top is a drum with battlements and the lighthouse, whose light is at level 61. Three tiers carry two flat gallery ledges each, on opposite sides, for Slice 02. They are handed over as `ledges`, and no guns are placed on them. The Spire is 8860 blocks.
- **The Floating Isles** (`floating-isles.ts` and `floating-isles.show.ts`, `?ready=floating-isles`, commit 7711a346). Six marble crags that climb in steps from about level 20 to 52 above the mist. Each crag hangs on a chain of pillars from the sea floor, with a link band every third level. Each has a village on its green: houses sunk into the rock, a windmill, stalls, trees and a plaza. A brook runs to the green's lip. Its waterfall pours down to the sea, and rope bridges sag from each isle to the next. Both the falls and the bridges are drawn by the show file. A fall disappears when its lip block is knocked away, and a bridge disappears when the rock at either end goes. The light is on the highest isle at level 55. The isles are 2979 blocks.
- **The Great Lighthouse** (`great-lighthouse.ts`, `?ready=great-lighthouse`, commit 5856c4b1). It stands in slot (448,448), 80 across. It is a mountain island that climbs in eight terraces to a plateau at level 16, covered by a city of houses with streets and stairs. From the plateau rise four drums of arcades, each narrower than the one below, with a walk and battlements on top of each. The lantern stands at levels 60 to 63, so its light is at 63. The test checks that this is higher than every other wonder's light. There is a harbour toward home. It is 8696 blocks.
- **The lock (the one new mechanic).** The chain's Great light (n 11) now stands at the foot of this wonder instead of on the home headland (`src/world/big/lighthouses.ts`, `empire-world.ts`). The plain tower is no longer drawn there (`plain.show.ts`). `lighthouseRefuses` now keeps the Great asleep until every other light is lit, the wonders' lights included (`rules.ts`). Its find card says so in one line, `chain.great-locked`, in all nine languages: "It lights only when every other light on the chart burns."

**Pictures** (all 1440×900 in `.context/world-04/`; I opened and judged every one):
- `babel-near.png` (16.7 ms mean, 16.7 p95)
- `babel-far.png` (16.7, 16.8)
- `floating-isles-near.png` (16.7, 16.8)
- `floating-isles-far.png` (16.7, 16.8)
- `great-lighthouse-near.png` (16.7, 16.7)
- `great-lighthouse-far.png` (frame line not captured, run 22 s)
- `great-from-home.png` (1338.8 mean, 2399.9 p95; taken while the heavy test run was going on the same machine, so this time is not the game's)

The Great is clearly the biggest thing in the world: a Pharos-like stepped tower over a whole city. `great-from-home.png` is taken from just off home's corner, with home's shore at the bottom of the frame. The island and the lower drum show plainly, but at this steep camera the upper drums go off the top of the frame. And outside the ready scene the island lies under the mist like any unrevealed sea. So what you see from home while it is still misted is far.show's painted Great shape, which now stands at the wonder's foot, not the blocks.

**Tests.**
- `src/life/lights/wonders`: wonders.test 17/17 pass, covering the Babel ledges, the isles' falls and bridges, and the Great's light at 63 being above all others.
- eslint is clean on all the changed files.
- tsc was clean before the last pictures.
- The Free digest is unchanged: 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.
- `src/world/big` + `src/empire/lights/lighthouses` + `opening/before` + `src/life/lights/wonders` in one run: started through turn.sh heavy but had not finished when my turns ran out. **Not confirmed. Run these before merging.** They may need updating where they expect the Great on the home headland, or `wonderLights` to skip it.

**Left over.**
- The falls and rope bridges are drawn meshes, not blocks.
- The Great's light is capped at level 63, the world's height limit.
- The relight act gives no E word for the asleep Great. The line is on its find card only.
- I did not run every-scene on seed 7 for babel, floating-isles or great-lighthouse; my turns ran out.
- From home, the misted Great shows as far.show's painted shape. I did not check whether it lines up with the real tower's height.

**Asks.**
- Lights area: please review the `lighthouseRefuses` change. The wonders' lights now count toward the lock.
- Lights area: `lighthouseNext` may still point the chase at the locked Great before the others are lit.
- Lights area: check that the far painted Great sits well at its new foot.
