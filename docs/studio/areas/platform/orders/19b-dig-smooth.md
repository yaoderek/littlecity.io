# Platform 19b The dig smooth      (core)
Branch: `studio/platform/19b-dig`   Worktree: `prague/.context/wt-studio-platform19b`   From: lights/main (latest)   Port 5393.
Model: Opus 5.5. About 150 turns, stop at 180. Beside you: Sea 25 (`wt-studio-sea25`) and World 10 (`wt-studio-world10`:
the outer sea's geography; it may change `src/world/big/geography/*`). Never touch their worktrees.

## Why
Derek, 2026-12-16: "using the dig tool causes a MASSIVE lag spike". Platform 19 (read its Result, `19-the-dig-spike.md`)
took a dab from about 1 s to 70–275 ms. The target stands: **no frame over 50 ms for one click, a drag near 60 fps**, in
`?empire=new&seed=7` and `ready=dock-fleet`, measured with `tools/dig-speed.mjs` on built games before and after.

## The work (19's Asks, in its order of value; measure each)
1. An exact local update of the island's ground types and the river field when water changes (today they are worked out
   whole: 170–275 ms a dab that reaches water).
2. The first click's one-time costs (about 580 ms) warmed at an idle moment after the start.
3. One district joined into the existing whole-world plan, not the plan rebuilt from all 179.
4. The re-dressing of the dug district (30–100 ms, mostly the sea-traffic rules): cached when no water changed, or
   spread over frames without her trees standing on old ground (e.g. trees and props follow the ground at once, the
   rules' facts after).
5. No deleting of cut mechanics yet (Derek: "don't make cuts yet").

## Hard requirements
Free build unchanged (`78d81893…`) and the full digest unchanged (`be24a23f…`: every world made as before);
`tools/free-graph.test.ts` passes; byte-equal tests for every fast path (fail it on purpose once). Free game's dig no
slower. Targeted tests only; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no
attribution. Write the Result: numbers before and after, what changed, what is left, tests, Asks.

## Result

Branch `studio/platform/19b-dig`, from 1ea4ed65. Commits f0657977, a9e1ace6, f5d9cf88, 70b1f42a, then this Result. Nothing
merged, pushed or published. No code deleted. The Free digest (`78d81893…`) and the full digest (`be24a23f…`) were the
same before and after every commit.

Measured on built games (`vite build --minify false`; `.context/p19b/dist-before` = 1ea4ed65, `dist-6` = the work),
port 5393, 1440 × 900 at 1x, with `tools/dig-speed.mjs`. Other sessions loaded the Mac (load average 5 to 15), so
compare the pairs. In a new game the first two clicks change nothing (the harness's clicks before the tool takes
hold). The third click is the first dab.

### Before and after (built game)
| | before (1ea4ed65) | after |
|---|---|---|
| home `?empire=new&seed=7`, Dig by the fire: the first dab | worst frame 567 ms; long tasks 456 + 338 (the dab, then its dressing) | worst 183 ms; long tasks 118 to 123, then 72 to 81 |
| home: drag of 15 to 16 dabs to the shore | p95 50, worst 217, 11 frames over 50 | p95 50, worst 100, 9 to 13 over 50; long tasks 70 to 110 |
| home, CPU in the profile over clicks + drag: the dressing (`poll`) | about 400 ms | about 100 ms |
| home: `deriveTerrain` / `riverField` / `passingLine` | 206 / 192 / 166 ms | 17 / 15 / 1 ms |
| `ready=dock-fleet`, Raise in the town: 3 clicks | worst 433, 7 over 50; long tasks 345, 320, 133 | worst 300, 5 over 50; long tasks 187, 135, 116 |
| dock-fleet: drag of 5 dabs | p95 33, worst 100, 10 over 50 | p95 33, worst 83, 6 over 50 |
| dock-fleet, CPU: the dressing / `riverField` / `passingLine` + `computeLane` | about 520 / 95 / 216 ms | about 160 / 11 / 0 ms |
| Free `?seed=7`, Dig, 2 clicks + Shift drag | worst 33 ms, nothing over 50 | worst 33 ms, nothing over 50 |

A first dab at home was about 350 to 450 ms of main thread. It is now about 90 ms. A dab in a drag is about 20 to 45 ms
plus a dressing frame. In that frame the sea rules no longer work anything out over the whole chart.

### What changed (every file)
1. **The water's ground types round the change** (`src/terrain/land.ts`):
   - `deriveNear` now also takes a dab that makes water or dry land (`rewater`):
     - Where the sea reaches: new water joins the waters beside it, with a walk over the new water and the shut-in water
       it touches. Water that became land can cut the sea: walks from each side, all at once, until one piece is left
       or each piece has reached the map's edge. A piece walked to its end is shut in.
     - Which dug columns are a channel, and which runs of channel are a river: each run within reach is walked whole.
     - Then the land round every water column whose type changed.
   - Each derived island carries which of its water reaches the sea (`Derived.sea`).
   - Water that came and went in one dab, a change at the map's edge, or more than 2^17 columns of water to look at:
     worked out whole as before.
   - `deriveTerrain` only looks at the edited columns, and compares heights four columns at a time.
2. **The river field round the change** (`src/gen/terrain/terrain.gen.ts`): `riverFieldNear`, with the reasons in
   its comment.
   - It works the field out in a window round the changed columns: 12 round each change, 6 round every river the
     change touches (whole), and 12 more, with every river near them whole.
   - It writes those columns over the last field. The rest stays as it was.
   - The whole-island working out is the same code (`fieldIn` over the whole map), so it is byte for byte as before.
   - The old far-from-every-river shortcut is kept.
3. **Item 2, the first dab's one-time costs.**
   - **The cause was a visible bug.** The first edit anywhere turned every lake and inland river that the generator
     had shut in into a pond: on seed 7, 494 water columns (233 of them river) and 118 beaches, world-wide. Inland
     rivers lost their flow. Every chunk with a lake in view was drawn again, and every district with one was
     resolved and dressed again. That was 350 to 450 ms.
   - Fix: water the generator shut in keeps its own type while it stays shut in (`baseShut`).
     - Free islands never have such water (checked: 0 of 800 seeds of generators 1 and 2), so the Free game is the
       same by construction.
     - The full digest is unchanged, and no-throw 001-010 and opening/before pass.
   - `warmIsland`: the island's next derivation is made ready once the world is settled (the district resolver's
     first poll with nothing to do, `src/resolve/districts.ts`). The first dab is worked out round the change, not
     over the whole 1024² chart (32 to 39 ms).
   - `warmTerrainChunk`, from the renderer's idle `prepareGhost` (`src/render/index.ts`, big worlds only): the chunk
     under the view is drawn whole once and let go. Nothing is kept.
4. **Item 4, the dressing's sea rules**: cached exactly by what they read, not spread over frames, so her trees never
   stand on old ground.
   - `src/rules/life/L42.passing-sails.rule.ts`:
     - The passing ship's line was a hull walk along the whole chart's four edges for every dressing, 12 ms a dab.
     - It is now kept by the scan box and the obstacle columns within 16 of the map's edges, up to 1024 entries: each
       district asks in a box of its own, so the old 8 always missed.
   - `src/rules/life/sea-lanes.fact.ts`:
     - The sea lane is kept by the obstacles in its scan box and the columns round it, not the whole 1 MB mask.
     - 64 are kept, not 4.
   - `src/rules/life/ship-routes.ts` `landMask`: the land masks of `obstacleColumns` and `lowObstacles`
     (`L41.river-barge.rule.ts`) skip open sea four columns at a time.
5. **Item 3, joining one district**: not done as asked.
   - Copying a joined Map costs what the union costs: measured, 179 maps of 1,500 entries, copy 21 to 32 ms, union 25 to
     29. So joining from the last join only wins if the joined maps are shared with the last plan.
   - The renderer and life compare the old and new plans, and `berths.fact.ts` caches obstacle columns by `f.kinds`
     alone while reading the terrain. A shared `kinds` would give stale obstacles after a dab.
   - Done instead: `unionInto` uses `forEach`, the same entries in the same order, about a third less (join 101 to
     88 ms in the profile).
6. Tools:
   - `tools/dig-speed.mjs --probe name` prints a page global at the end.
   - A time-sliced profile reader was used from /tmp, not kept.
7. Tests (new or extended), each failed on purpose once by shrinking or breaking the fast path:
   - `src/terrain/land-near.test.ts`:
     - Dabs at the shore, two levels deep: 2,400 dabs, 97% the quick way.
     - Ponds made and joined to the sea, rivers dug and cut.
     - Drags round generator lakes and inland rivers.
     - The first dab keeps the generator's lakes.
   - `src/gen/terrain/terrain-rivers.test.ts`: dabs on the rivers, two levels deep, worked out round each.
   - `src/rules/life/passing-sails.test.ts`.
   - `src/rules/life/sea-lanes-kept.test.ts`.

### Tests run (through `tools/turn.sh heavy`)
- Typecheck clean. eslint clean on every changed file.
- vitest, all passing:
  - `src/terrain`, `src/gen/terrain`, `src/rules/life`, `src/resolve` (all 20 files);
  - `src/world/land*`, `src/townmaker/land`;
  - `src/world/big/no-throw/001-010`, `src/life/lights/opening/before`;
  - `tools/free-graph.test.ts`.
- `districts-lend.test.ts` ("took < whole / 2", a timing check) failed once in a big batch on the loaded Mac. It
  passed alone and in the next run.

### Picture
`.context/p19b/after-home.png` (this worktree): the trench dug from the fire to the shore, with grass on its floor,
cliffs on its sides and water at its end. The inland river behind the fire is still a river after the digs. It reads
right.

### Not reached
The order's aims (no frame over 50 ms for a click, a drag near 60 fps) are still not met. A dab now costs, in the page:
- **The renderer's `setTown`**, 10 to 15 ms: the dug chunks drawn again, `farHash`, `landHash`.
- **Life's sync**, 6 to 9 ms: `diffTowns`, `waterMask`, the mood's windows.
- **The district update**, 10 to 14 ms:
  - the partition over the whole chart, 4;
  - the district resolved, 3 to 5;
  - the join, 5.
- **The rules' `see`**, 7 to 8 ms, including the cut mechanics `countWants` (wishes) and `restaff` (workers), about
  3 ms together.
- **The dressing of the dug district** in the next frame, 6 to 10 ms a dab at home. At dock-fleet the town district is
  bigger: `berthZones`, street lamps and trees.
- **dock-fleet's Raise**, still 120 to 190 ms a click, mostly `setTown`, the rules' `see` (50) and the dressing.

### Asks
- **World owner (please confirm):** the change of rule in `src/terrain/land.ts`. Water the generator shut in (the big
  chart's lakes and inland rivers) now keeps its own type until an edit joins it to the sea. Before, the first dab
  anywhere made all of it pond, world-wide, and inland rivers lost their flow. Empire islands with edits saved before
  this open with those lakes as water again (no throw).
- **Director:** the rest of a dab needs its own orders:
  1. the rules' `see` on an edit, and the cut mechanics in it (`countWants`, `restaff`), once cuts are allowed;
  2. the renderer's `setTown` for a land edit (`farHash`; the chunk drawn whole because its terrain object is new);
  3. the partition worked out only round the edit;
  4. a join that shares unchanged maps safely, once the caches keyed by plan maps are audited
     (`berths.fact.ts` `byKinds`).
- **Shell tests' owner:** `districts-lend.test.ts` times itself and fails on a loaded machine now and then.
