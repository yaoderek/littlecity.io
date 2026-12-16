# Platform 19 The dig tool's lag spike      (core)
Branch: `studio/platform/19-dig`   Worktree: `prague/.context/wt-studio-platform19`   From: lights/main (`54e1a8aa` or later)   Port 5393.

## Derek, 2026-12-16 (his words)
"Using the dig tool causes a MASSIVE lag spike, figure out why. The recomputation thing is huge, and there's probably dead
code that's slowing down performance. Don't make cuts yet, but performance-wise figure that out."

## The work
1. Reproduce in the built Empire game (`?empire=new&seed=7`, and a later town such as `ready=dock-fleet`): the Ground
   drawer's dig (and raise) on her island, one click and a drag. Profile (`tools/empire-speed.mjs --profile`,
   `tools/profile-tree.mjs`) and write down what runs on a terrain edit and how long: the town's re-resolve, layout, the
   districts, the sea lane / sea field / solid map, life's facts, the mist, the map's repaint, anything worked out for the
   whole 1024 chart.
2. Fix the causes so a dig is smooth (no frame over 50 ms for one click; a drag stays near 60 fps), the way Platform 18
   fixed whole-map tables: work only on the edited box, skip what the edit cannot change, spread the rest over frames.
3. **No deleting of dead code in this order** (Derek: "don't make cuts yet"). Where cut mechanics (oil, casks, salvage,
   fit-outs, wishes, workers, lend, apprentices) still run on an edit and cost time, list each with its measured cost and
   file in the Result; you may skip running it on an edit only if it provably has no effect.
4. Check the Free game's own dig is no slower (it shares the terrain code).

## Yours to touch
Whatever the profile shows, with the smallest change; say every file in the Result.

## Every order of this batch
Model: Opus 5.5. About 150 turns, stop at 180. Read `docs/studio/HOW-TO-WORK.md` and `STUDIO.md` §3 first. Browser only
through `tools/turn.sh gpu` (two at a time across agents: wait your turn), one short run at 1440 × 900. Free build
unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`,
and `tools/free-graph.test.ts` passes (no Empire code in the Free game). Every player line through `t()` / `*.lines.ts`
in nine languages, same change. Empire old saves need not be kept (must open without throwing). Targeted tests only;
typecheck via `tools/turn.sh heavy npm run -s typecheck`. Prepared `ready=` scenes for what you change, pictures from the
built game in `.context/<order>/`, opened before saying a thing is in. Commit after each unit, no attribution lines.
Four other agents run beside you (Slice 04d, Sea 24, Sea 25, Look 01, Platform 19, each in `prague/.context/wt-studio-*`);
never touch their worktrees. If you must edit a file the order gives another, keep it small and say so in the Result.
Write the Result at the end of the order: what changed, scenes, pictures, what is not done, tests, Asks.

## Result

Branch `studio/platform/19-dig`, from 3f97ee64. Commits 6dbb794b, bc56b6db, 9cdbc276, e62d5680, e74a4c15, b191c31f, then this
Result. Nothing merged, pushed or published. No code deleted. Free digest `78d81893…` and the full digest (Empire lines too)
`be24a23f…` the same before and after every commit, so every world is made as before.

Measured on built games (`vite build --minify false`; `.context/dist-before` = 3f97ee64, `.context/dist-after`), port 5393,
1440 × 900 at 1x, with the new `tools/dig-speed.mjs`: Dig (or Raise) from the Nature drawer, clicks, then a drag across her
ground, with frame gaps, long tasks and a CPU profile. Other sessions loaded the Mac (load average about 11), so read
the pairs.

### What a dig cost, and why (before)
One dab of Dig was about **1 s of main thread** on the big chart. Each dab:
1. **Every district in the world was worked out again** (`src/resolve/districts.ts` `partsFor`). A land edit makes a new
   island object, and a district counted as unchanged only if `old.from === island`. So all 179 districts of seed 7
   (Node count, `edit-cost --land`) were resolved again on every dab: about 400 ms in the page. A house edit keeps the
   island object, so it never paid this.
2. All of them near her were dressed again in the next poll (about 200 ms), and life's berths were found again for each
   (`findBerths`/`berthsOf`, about 60 ms).
3. **The edited island's materials were worked out over the whole 1024² chart** (`src/terrain/land.ts` `deriveTerrain`:
   water components, a walk to the sea from every column), about 60 ms. The ghost's hover paid it once more.
4. **The renderer worked out the river field over the whole chart** (`terrain.gen.ts` `riverField`, for its chunk
   hashes), about 65 ms.
5. The ghost's preview resolved a district for each column hovered.

In Node (`node tools/edit-cost.mjs fresh --land`, no focus, so every district is near): a dab was **8.5 s of CPU, and
179 districts shaped and 179 dressed**. After: **0.13 s, 1 shaped and 1 dressed**.

### What changed (every file)
1. `src/resolve/districts.ts`:
   - A district is unchanged when its own columns' heights and materials are the same (`sameLand`; `clip` copies only
     those). A dab now resolves and dresses only the district it falls in. An unchanged part takes the new island as
     its `from`.
   - `solidParts`: the districts are numbered on each row's runs of solid columns with a union-find, not a 9 × 9 look
     round every column. The reach walk makes no array per column. Same numbers (`districts-partition.test.ts`, the old
     way copied in as reference).
2. `src/terrain/land.ts`:
   - `deriveTerrain` keeps the last island derived on a base. When only dry land moved since (dry before and after),
     `deriveNear` works materials out only within two columns of the moved ones. The land rules are one shared
     function (`landRules`) for both ways. `deriveTerrain(base, edits, true)` always works it out whole.
   - "Sand on a river bank within three of the sea" used to walk the whole map (`distanceFrom`). It now looks at the 25
     columns round, which gives the same answer: the walk's steps are Manhattan distance, and a test holds it.
3. `src/gen/terrain/terrain.gen.ts`: `riverField` keeps the last field when the rivers are the same and every column whose
   water changed is more than 8 from any river (`sameRivers`). Reasons in its comment. `riverFieldForTest` added.
4. `src/terrain/noise.ts` `components`: a typed stack with the four sides written out. Same labels and sizes.
5. Tools:
   - `tools/dig-speed.mjs` (new): `--scene`, `--item dig|raise`, `--clicks`, `--at x,y`, `--to x,y`, `--save-profile`,
     `--shots`.
   - `tools/edit-cost.mjs` / `edit-cost.main.ts`: `--land` (dabs of Dig by the fire), districts shaped and dressed per
     edit, and a sky phase default so `fresh` runs.
6. Tests (new):
   - `src/terrain/land-near.test.ts`: the quick and the whole island, byte for byte, over 12 Free islands × 40 dabs and
     3 maps of 160 × 60 dabs; also the sea-distance claim. Checked that it fails if the region is cut to the moved
     columns.
   - `src/gen/terrain/terrain-rivers.test.ts`: the kept field against the whole field over 240 dabs on islands with
     rivers. It fails with `RIVER_CLEAR` 0.
   - `src/resolve/districts-partition.test.ts`.

### Before and after (built game)
| | before | after |
|---|---|---|
| home `?empire=new&seed=7`, Dig beside the fire: the clicks | worst frame 1917 ms; long tasks 1199, 738, 445 | worst 717 ms; long tasks 578 (the first click of the page), 487, 158 |
| home: drag of 15 dabs to the shore | p95 800 ms, worst 1050, 28 frames over 50 ms, every dab a long task of 830 to 1065 ms | **p95 83 ms**, worst 267, 19 over 50; a dry dab 80 to 100 ms, one that reaches the water 170 to 275 |
| home: JS per frame from the profile (`profile-tree --frames 0`) | p95 59 ms, 79 frames over 50 | p95 36 ms, 17 over 50 |
| `ready=dock-fleet`, Raise in the town: 2 clicks | frames up to 1667 ms; long tasks 1471, 975, 706, 486 | worst 400 ms; long tasks 321, 283, 109 |
| dock-fleet: drag of 5 dabs | p95 200 ms, worst 833, 12 over 50 | **p95 16.8 ms, worst 83**, 8 over 50 |
| dock-fleet: Dig hovered over water (refused), ghost only | 931 ms stretches | 300 to 410 ms |
| Free `?seed=7`, Dig, 2 clicks + drag of 8 | worst 33 ms, nothing over 50 | worst 17 ms, nothing over 50; `deriveTerrain` 4.8 → 0.5 ms, `riverField` 4.3 → 0.3 ms in all |

The Free game's dig is no slower; its frames are the renderer's (`setTown`, unchanged code). Profiles are in
`.context/platform-19/*.cpuprofile` (before-/after-home, -dock-raise, -free).

### Not reached
The order's aims: no frame over 50 ms for one click, a drag near 60 fps. A dab is now 10 to 12 times cheaper, but not
yet there. Measured (page, home unless said):
- **A dry dab, 70 to 100 ms in its frame:**
  - the renderer's `setTown` 20 to 25 ms;
  - life's sync 14 ms (`diffTowns`, `waterMask`, the mood's windows);
  - the district update 20 ms (`partsFor` 14, `joinShapes`' unions of all 179 districts' maps 9);
  - the guide's steps / `see` 10 to 12 ms;
  - `canApply` 9 ms.
- **Then the edited district's dressing, 30 to 100 ms, in the frame after.** Mostly sea traffic rules: passing sails
  `passingLine`/`hullClear` about 11 ms a dab, the river barge `lowObstacles`/`berthZones` 5, sea lanes `computeLane` 4.
  Spreading this over frames (the existing slice machinery) would leave her trees standing on the old ground until it
  lands, so it was not done.
- **A dab that reaches the water, 170 to 275 ms:**
  - the island's materials worked out whole (55 to 60 ms, of which the water components 30; typed since then);
  - the river field whole when the water is within 8 of a river (80 ms; her landing has one);
  - the partition again (17 ms).
  An exact local update for new water (ponds joining the sea, channels becoming rivers) is the next step.
- **The first click of a page, about 580 ms, cold:**
  - the first island derived whole;
  - the first river field;
  - the sea field's tiles (`lazySeaField`) on first use;
  - the first terrain chunk rebuilt (124 ms);
  - the district's first dressing (300 ms).
- **dock-fleet's town district** is about 100 to 110 ms to resolve on any edit, the ghost's preview included: the
  district is the unit of work. Finer than a district is rules-engine work.

### Cut mechanics still running on an edit (none skipped: none provably without effect)
| mechanic | where | measured |
|---|---|---|
| workers / staffing: `restaff` (`eatenNow`, `greenCols`) | `src/empire/lights/home/rules.ts:153`, from `see` and the clock | about 2 ms an edit (38 ms over the home run's 17 edits; 26 ms over dock-fleet's 7) |
| wishes / wants: `countWants` | `src/empire/lights/home/happiness.ts`, from `see` (`src/empire/lights/shared/look.ts`), twice an edit | about 1.6 ms a call (55 ms over the home run) |
| lend (felling hands): `lend.system` update, `treeHands`, `hands` | `src/life/lights/work/lend.system.ts`, `src/empire/lights/home/lend.ts` | every frame, not per edit: 14 ms over 25 s at home, 7 ms at dock-fleet |
| workers: `workers.system` | `src/life/**/workers.system.ts` | 1.4 ms over the dock-fleet run |
| oil, casks, salvage, fit-outs, apprentices | none found in the profiles of a dig | 0 |

### Scenes and pictures
No new scene: the dig is the Free game's tool. It is seen in `?empire=new&seed=7` (beside the fire), in
`?empire=new&ready=dock-fleet&seed=7`, and in the Free game. Pictures in `.context/platform-19/` (this worktree):
- `after-home.png`: the trench dug in front of the fire, down to a channel at the shore. Grass on its floor, cliffs on its
  sides, water at its end. It reads right.
- `before-home.png`;
- `after-free.png` and `before-free.png`: the Free island with the dug step;
- `after-dock.png`.

### Tests run (through `tools/turn.sh heavy`)
- Typecheck clean. eslint clean on every changed file.
- vitest, all passing:
  - `src/resolve/` districts, -far, -lazy, -lend, -partition, `land-water`, `incremental`;
  - `src/terrain` (all), `src/gen/terrain` (both);
  - `src/world/` land, land.property, land-save; `src/townmaker/land`;
  - `tools/free-graph.test.ts`;
  - `src/world/big/no-throw/001-010`, `src/life/lights/opening/before`, `src/app/game.test.ts`.
- `src/app/lights.test.ts` "the fire built up" fails (529 > 1257), as on lights/main (Platforms 17b and 18).
- `npm run perf:edit` (house edits) is over budget, and was over budget before this branch. With this branch's four
  source files put back to 3f97ee64, on the same loaded Mac: town all 149 ms, chains 221. This branch: 171 and 164.
  House edits take the `a === b` fast path, so nothing of theirs changed.

### Traps
- A land edit makes a new island object, so any `=== island` check counts as "changed" after every dab. Compare the
  columns that matter.
- `deriveTerrain` keeps one last island per base. A test that wants the whole working out passes `whole = true`; a fresh
  base object also works it out whole, but it breaks the chain the next quick call needs.
- In a new Empire the Nature drawer may not be on the tray yet. `dig-speed` takes the tool with `ui.tray.select`.
- The screen point for `--at` must be on her land. In dock-fleet the default is water: use `--at 1110,600 --to 1000,560
  --item raise` (Dig is refused there).

### Asks
- Director: the rest of a dab (above) needs its own order. In order of value:
  1. an exact local update of the island and the river field when water changes;
  2. warming the first click's cold costs (the first derive, the sea field tiles) at an idle moment after the start;
  3. `joinShapes`/`joinDressings` joined from the last join (one district's entries swapped) instead of all 179;
  4. the dressing's sea rules caching across a resolve when no water changed.
- Platform / Perf owner: `npm run perf:edit` is over its budget on lights/main as it stands (town 149, chains 221 ms of
  CPU against 52) on a loaded Mac. The budget or the measuring needs a look.
- Shell tests' owner: `src/app/lights.test.ts` "the fire built up" still fails on lights/main.
