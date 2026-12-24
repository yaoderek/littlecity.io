# World 17 Mountains with sharp ridges      (core)
It takes the place of World 14 (never begun). Read that order first: its "What the player gets" holds.

## Derek
2026-12-17: "add mountains and sharp ridges". 2026-12-23: "Sharp mountain ridges instead of stepped domes".

## What the player gets
Ranges with a knife-edge crest, peaks along it, spurs running down to the coast with valleys between, steep on one side and gentler on
the other. From the map they read as spines with branching ridges, as on a relief map; from the helm as a jagged skyline.

## Hard limits
- **No player loses a town.** Saves keep what they were made with: an old save opens with its own land, its blocks, ships and places where
  they were. Prove it with a save made before your change and a town built on and beside a mountain. If the new land can only be given to
  new worlds, do that and say so.
- Every place, wonder, tower, pier and strait stays reachable, every tower hittable, home's bay as it is.
- Making the world takes no longer than now, and the ranges cost the card no more than now (measure the survey and a range at the helm).
Pictures before and after: the map, three ranges at the helm, one from the town's view.

## Yours
The world's land (`src/world/big/**`, terrain). Scene `ridges`: at the helm before the finest range.

## Rules
Follow `docs/studio/WAVE-2026-12-22.md` (model Opus 5.6; the queue; pictures at full size; nine languages; the Free digest stays
`a3a8703fb59950ff03cc9336e7dadfab8110c48a`; `tools/free-graph.test.ts` passes; old saves load). Before you report, start the
Free game and the Empire through the dev server (`node tools/starts.mjs <a free port>`): no page errors. Five agents work side by side now:
stay in your own files as far as you can, and name in your Result every shared file you changed.
The helm's view is new since 2026-12-23 (`src/empire/jobs/helm.ts`): the eye about 52 degrees up, down to the horizon as the mouse goes up.
Judge everything at sea from that view. W sails, S backs, A/D steer; the mouse only looks and aims. Do not change that.
Speed was hard won: 60 frames a second at 2560x1440. No allocation every frame, far things sleep; measure your scene before and after.
