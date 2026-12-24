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

## Result
Done 2026-12-24 on `yaoderek/empire-mountain-ridges`. Not merged, not pushed. A trial merge with `lights/main` has no conflicts.

**What changed.** The ranges have a crest one column wide that zigzags between uneven summits, saddles and teeth. Spurs run from it to the
headlands with green valleys between, steep on one side and gentler on the other. Summits reach 22 levels (the old land stopped at 16;
the limit is now 24). The code is `src/world/big/geography/ridges.ts`, a last step over the finished old land.

**No town is lost: only new Empires get the ridges.** An Empire already begun keeps the rounded mountains it was made with, for good. A new
one is Landing 8 with Land 5; Landing 7 and older keep Land 4 and the same hash, so they are never laid again.
- Proof: `save-before-ridges.test.ts` opens a save made on the code before this change (6adfb196c): 92 pieces, 24 of them high on Greycrown,
  16 at its foot and 12 on Strand Fell, with shaped ground and two ships. Land, blocks, ships and places come back the same.
- Records of new Empires are version 2, so a build from before this change says such a save is newer. It does not open it on the wrong land.

**Reach.** Coasts, rivers and water depths are the same column for column as before, so straits, piers and home's bay are as they were. The
tower test passes (every tower hittable).

**Numbers** (Landing 7 → 8, the same code, on a Mac that was busy)
| | before | after |
|---|---|---|
| making the geography, base build → new, first run | 506 ms | 506 ms |
| the same within the new code, final ridges | 358 ms | 406 ms |
| frame at 2560x1440, `ridges` and `survey`, median | 16.7 ms | 16.7 ms |
| the same, 95th percentile | 16.7–16.8 ms | 16.7–16.8 ms |
| corners drawn, far world | 1061k | 1093k (+3%) |
| corners drawn, all near scenes and far | 37622k | 37278k (−0.9%) |

- The new shape alone costs about 50 ms; quicker code elsewhere in the maker pays for it. The base was not timed again after the last pass.
- Near ground by scene: crags +3%, reach +3%, strait +8%, grey court −6%, wreck −6%.
- First frames came after 8–15 s in both, swinging with the load, so they show no difference either way. Card memory was too noisy to compare.

**Scene.** `?empire=new&ready=ridges`: at the helm under the Hanging Crags. It opens looking down on the boat, as the helm does now; move the
mouse up for the skyline.

**Pictures** (`docs/studio/areas/world/pictures/`), `17-before-…` and `17-after-…`: `chart`, `helm-ridges`, `helm-snowy_range`,
`helm-river_valley` (mouse up, wheel out), `town-view`. Also `17-after-helm-ridges-as-it-opens`.

**Checks on the final code.** Passed: geography, empire-world, every save test, lands, towers, `app/lights`, `app/ready/scene`, terrain,
`tools/free-graph`; typecheck; lint; Free digest `a3a8703f…`; `tools/starts.mjs`: all four up, no page errors. No new player words.

**Shared files changed**
- `src/app/lights.ts`, `src/app/near.worker.ts`: which land a save gets.
- `src/gen/terrain/terrain.gen.ts`: levels up to 24. Also mends an old mix-up: on the wide chart some corner questions were read as column ones.
- `src/world/big/{empire-world,relay,save}.ts`; `tools/chart-look.*` (`--land 4|5`). New: `tools/ridge-cost.*`.

**Not done, and to know**
- The wider Empire tests did not finish here (stopped with the Mac's overload, then left out by the director's word): no-throw, regions,
  round-home, sea-ways, near-keep, chart, harbour, openings, places, hostile sea, iron city, foes. Run the gate before merging.
- Close up the mountains are still built of steps, as all land is; the sharpness is in the crest and the skyline.
- Ground round places and lookouts keeps its old rounder shape, and low hills changed little.
- To see the ridges Derek must start a new Empire.
