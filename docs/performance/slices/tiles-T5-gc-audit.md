# Tiles T5 · Allocation and GC audit of the streaming and tile path

Unit 5 of [05-quadtree-tiles.md](../05-quadtree-tiles.md) §5. Branch `perf/littlew-tiles`, on top of T4 (`8e511d4`, record `a7fd053`).

## Problem

The order asks that the stream and the tiles make no garbage a frame, and that no worst frame is a garbage-collection pause. Until this slice nothing measured either: `tools/lib/gc-trace.mjs` existed (Platform 25) but `tools/frame-stutter.mjs` did not use it, and there was no allocation profile.

Measured first, on T4 (`dist-t5base-diag`, unminified, `--gc --alloc`, one run per scenario; the raw trees are `alloc-base2.alloc-{fly,builder}-1.json` and `alloc-base3.alloc-{map,zoom}-1.json`):

- **The page allocates 5.9–7.8 MB a frame** (1.7–2.7 GB in a 15–18 s window), in every scenario.
- **The stream and tile path was 3–5% of it**, 63–287 KB a frame:

| Allocated in the window (MB) | fly | builder | map | zoom |
|---|---|---|---|---|
| `streamPlan` (every frame) | **73.0** | **58.7** | 1.4 | **39.2** |
| `stepTiles` (posting jobs, eviction, putting results) | 16.6 | 0.2 | 5.9 | 0.9 |
| `selectTiles` (the cut) | 2.8 | 0.3 | 0.1 | 0.3 |
| the map's `stepFor` (wanted tiles, uploads) | 0 | 0 | 14.4 | 7.3 |
| **Tile and stream path, KB a frame** | **287** | **217** | **63** | **164** |

- Inside those:
  - `streamPlan`: half was `Math.hypot`. The builtin returns a new heap number on every call, and it was called twice for each of the 4096 chunks every frame. The other half was an object `{ c, d }` for every chunk to bring in (thousands when flying high), sorted every frame.
  - `stepTiles`: `packStructures`'s `forEach` callback, its iterators and its `Map` (7 MB); `structuresIn`'s template-string keys and arrays (2.6 MB); and `TileCache.evict`. Evict runs every frame while the cache is over its budget with nothing it may let go, and each run built a candidate array and sorted it (2.2 MB).
  - The map's `rewant` ran `wantedTiles` every frame, even with the view standing still. Each run built a `Map` and a `childrenOf` and a `tileRect` array for every tile on every way down, then joined the result into a string to compare.
- **GC pauses are in some worst frames.** In the same runs there were 170–316 pauses (315–511 ms in all), with a few major and minor collections of 20–122 ms. In each scenario one or two of the 8 worst frames held a pause of 20–122 ms. The other worst frames held 0–12 ms of GC.
- **Most of the garbage is not the tiles'** (inclusive, base `fly` / `builder`):
  - district resolving (`game.poll`, `withScanBox`, `growShapes`, `partSteps`): 768 / 563 MB
  - three.js `render` (including the stream's arrival builds, `stepArrival`, 148 MB in `builder`): 316 / 547 MB
  - the life update (`update`, `mendTick`, `createGround`, `hullsAfloat`): 298 / 391 MB
  - the rules tick (`guarded`): 288 / 345 MB
  - the dressing (`drawSeen`, `laneOf`, `corner`): 288 MB in `builder`
  - fly's solid map (`createSolidMap`): 59 MB in `fly`
  - The tool's own twice-a-second `view.stats()` sample is 37–45 MB of every window. That is a measuring artefact.
- The scope also names a **new `MeshBuilder` per build** (`silhouetteOf`, `farTerrain`, `coarseTile`, `vectorLand`, `vectorPieces`). Since T2 these run in the workers, or on the page only for the start's silhouettes, an edit's chunks and without a Worker. Each build grew seven typed arrays from nothing by doubling.
- **DataTextures made per band** are already gone: T4 removed the 4096² picture and its 64 bands. Today's per-upload `Uint8Array` views (9 a tile, two tiles a frame at most) are negligible.
- **Map churn in `syncFar`:** `syncFar` now runs only for synchronous builds. Its replacement, `stepBuilders`, made under 1 MB in a window beyond the items above.

## Design decisions

- **`tools/frame-stutter.mjs --gc --alloc [--alloc-raw 1]`** (`tools/frame-stutter.mjs:81`, `:577`).
  - `--gc` adds V8's GC categories to the tool's own trace. A second `Tracing.start` on the page is not allowed, so `tools/lib/gc-trace.mjs` now exports `isGcPause` and `mainThreadPauses` (`:26`), and `startGcTrace` uses them as before.
  - A `console.timeStamp('fs-sync')` lines the page clock up with the trace clock. Each worst frame then lists the GC pause time inside it (`gc.worstGap`). Each animation frame's task gets its GC time too (`gc.inRafMs`, `rafGcMax`).
  - `--alloc` runs V8's sampling heap profiler (16 KB interval, objects already collected included) over the window. It reports bytes by function, self and inclusive.
  - `--alloc-raw` writes the whole tree beside `--out`, so a function's allocation can be broken down by what it called.
- **`streamPlan` fills a plan in place** (`src/render/stream.ts:97`). It takes an optional `out` and keeps its arrays, plus a `Float64Array` of distances and two `Int32Array`s of indices, sized once. The view passes the same `framePlan` every frame (`src/render/index.ts:2219`).
  - Sorting is `sortIndicesBy` (`src/render/tiles/sort.ts`), a bottom-up merge sort into a spare array. It is stable, as `Array.prototype.sort` is, so ties keep the list's order and `enter` comes out in exactly the old order. Without `out` a new plan is made, so the tests and other callers are unchanged.
- **`chunkDistance` uses `Math.sqrt(dx*dx + dz*dz)`** (`stream.ts:73`) and the lift is added the same way, not with `Math.hypot`. The two can differ in the last bit of a double. That can only reorder two chunks whose distances are within one part in 10¹⁶; the thresholds are NEAR/FAR/SNAP in whole columns.
- **`TileCache.evict` sorts into arrays made once** (`src/render/tiles/tile-cache.ts:111`), with the same merge sort. The view's keep-the-blocks test is one function (`keepBlock`, `index.ts:1723`), not a closure made every frame.
- **Posting a tile** (`src/render/tiles/tile-build.ts:30`, `src/render/tiles/workers.ts:141`, `index.ts:1621`):
  - `packStructures` uses plain loops and a short list of kinds.
  - `structuresIn` fills one scratch list using chunk keys written once (`chunkKeyAt`, `index.ts:1071`).
  - The job's two typed arrays are transferred to the worker, not copied. The shared empty structure list has no bytes and is never transferred.
- **One `MeshBuilder` per build site, reset for each build** (`MeshBuilder.reset`, `src/gen/mesh.ts:201`; `stream.ts:156`; `coarse.ts:25`; `vector.ts:40`).
  - `reset()` puts the builder back as new: no vertices, the colour, ink, edge and sway a new one has, an identity matrix, an empty stack. It keeps the arrays.
  - `build()` copies out, so a mesh built earlier is untouched.
  - In a worker this is the design's "each worker keeps one MeshBuilder"; on the page it covers the start's 4096 silhouettes.
- **The map's wanted tiles are worked out only when its views move** (`src/render/worldmap-pass.ts:351`). The last views' numbers are kept in a `Float64Array`, and the same views give the same list. `wantedTiles` works out the four siblings in place (`src/render/tiles/image-tiles.ts:112`) instead of with `childrenOf` and `tileRect` arrays. The order of the `Map`, and so the order of the result, is the same, and so are the distances, up to `sqrt` against `hypot`.
- **`mapView()`** walks its four corners with a counter, not a literal array of pairs made every call.
- `src/app/main.ts` is untouched. In `index.ts` the change is the plan, the scratch list, the key table and `keepBlock` (about 20 lines).

## Alternatives and trade-offs

- **Removing the GC pauses from the worst frames needs the game's other 95% of garbage gone.** That is district resolving, life, the rules, the dressing and fly's solid map, which are Platform 31 §2's work. This slice does not touch them; it names the allocators above so that work can start from them. The tile path is now about 0.3% of what the page allocates.
- **A pooled `{ c, d }` object array** for `streamPlan` would keep the comparator sort, but V8's `Array.prototype.sort` allocates its own work array on long inputs. The index merge sort makes nothing and costs about the same: O(n log n) over the chunks to bring in, usually a few hundred.
- **Lazy `enter`** (only the nearest few, since `streamStep` takes them one at a time) would be cheaper still. It was not done, because the jump branch walks `enter` up to SNAP and the order must stay exactly `streamPlan`'s.
- **Shared builders by ink, not by site:** a nested build of the same ink would then corrupt its caller's mesh. One builder per call site cannot nest, because none of these functions calls itself.
- **Memory cost of reset builders:** each keeps the arrays of its largest build. On the page that is a chunk silhouette or far land, tens of KB. A worker's coarse or vector builder for a block can hold a few MB, which stay for the worker's life. The page's coarse and vector builders are only used without Worker.
- **Transferring the structure arrays** detaches them on the page. Nothing reads a posted job's structures after the post (a failed job is built again from the town, not from the job).
- **Pausing `rewant` on a still view** depends on the views' numbers being the only input besides the pyramid. A new pyramid clears `wantedSig`, which forces a new list.

## Benchmark results

`tools/frame-stutter.mjs --dpr 1 --nodraw` on the 8-core VM with no GPU (`SwiftShader Device (Subzero)`), under the bench lock with no `tools/startup.mjs` running. Before is `dist-t5base` (T4, `a7fd053`) and after is `dist-t5` (this commit), both minified. Runs were interleaved: base a, T5 a, base b, T5 b, each with `--gc`. Allocation profiles are one run per scenario per build, unminified (`dist-t5base-diag`, `dist-t5-diag`, `--gc --alloc --alloc-raw 1`).

**Allocation** (sampled, MB in the window; categories are the first named frame on the stack):

| Scenario | Total MB, KB a frame (base → T5) | `streamPlan` | `stepTiles` | `selectTiles` | map `stepFor` | Tile and stream path, KB a frame |
|---|---|---|---|---|---|---|
| fly | 1894, 5878 → 1834, 5352 | 73.0 → 0 | 16.6 → 3.6 | 2.8 → 2.8 | — | **287 → 18** |
| builder | 2024, 7430 → 2143, 7267 | 58.7 → 1.0 | 0.2 → 0.1 | 0.3 → 0.3 | — | **217 → 5** |
| map | 2710, 7817 → 2783, 8166 | 1.4 → 0 | 5.9 → 1.0 | 0.1 → 0.1 | 14.4 → 3.9 | **63 → 14** |
| zoom | 2282, 7841 → 2292, 7694 | 39.2 → 1.1 | 0.9 → 0.2 | 0.3 → 0.4 | 7.3 → 3.2 | **164 → 16** |

Under `streamStep` in `fly`: 90.4 MB before, 4.5 MB after. What is left in `selectTiles` (2.8 MB, under 10 KB a frame) is heap numbers from the cut's per-tile callbacks.

**Frames and GC** (minified, 2 runs each):

| Scenario | Build | JS p50 / p95 / max (ms) | Frame p95 / max | > 25 ms | Draws p50 · tris k | GC pauses n, total ms, worst (ms) | GC inside animation-frame tasks (ms) | GC in the 8 worst frames (ms) | holes |
|---|---|---|---|---|---|---|---|---|---|
| fly | base | 27.7 / 113.5 / 272 · 29.1 / 111.0 / 275 | 133 / 317 · 133 / 283 | 273, 275 | 209, 200 · 471, 472 | 211, 737, 205 · 285, 573, 111 | 551 · 437 | 212 0 0 155 17 0 0 0 · 5 11 4 0 8 0 0 0 | 0 |
| fly | T5 | 28.7 / 96.7 / 256 · 26.6 / 90.3 / 270 | 133 / 300 · 100 / 283 | 272, 272 | 215, 200 · 457, 470 | 221, 649, 111 · 151, 529, 71 | 362 · 328 | 213 9 11 6 10 0 5 6 · 0 5 71 14 0 0 0 0 | 0 |
| builder | base | 32.2 / 83.4 / 260 · 36.1 / 111.7 / 261 | 117 / 500 · 150 / 683 | 268, 252 | 95 · 517, 532 | 357, 439, 61 · 217, 566, 60 | 341 · 418 | 5 5 3 4 0 61 0 0 · 11 240 3 2 0 0 12 0 | 0 |
| builder | T5 | 32.4 / 78.3 / 212 · 31.1 / 86.1 / 284 | 133 / 333 · 133 / 300 | 272, 273 | 95 · 534, 586 | 475, 710, 163 · 277, 383, 19 | 441 · 211 | 9 167 0 50 4 125 40 0 · 0 4 1 2 0 23 0 74 | 0 |
| map | base | 26.4 / 93.6 / 336 · 30.3 / 120 / 527 | 117 / 367 · 150 / 633 | 254, 243 | 2 · 0 | 338, 792, 142 · 350, 410, 31 | 412 · 340 | 7 3 11 8 110 11 0 13 · 5 4 3 4 4 0 0 0 | 0 |
| map | T5 | 29.3 / 99.6 / 370 · 26.3 / 77.8 / 370 | 133 / 383 · 117 / 383 | 243, 257 | 2 · 0 | 640, 440, 37 · 431, 526, 128 | 357 · 445 | 4 4 1 0 44 5 0 0 · 5 5 15 4 5 0 0 0 | 0 |
| zoom | base | 29.6 / 108.1 / 260 · 29.4 / 104.8 / 393 | 117 / 283 · 133 / 517 | 241, 246 | 2 · 0 | 494, 451, 142 · 410, 676, 123 | 359 · 503 | 0 3 154 4 2 2 0 2 · 126 0 4 0 0 0 123 82 | 0 |
| zoom | T5 | 29.2 / 76.7 / 264 · 30.4 / 88.4 / 277 | 117 / 450 · 100 / 417 | 246, 253 | 2 · 0 | 229, 429, 66 · 360, 355, 28 | 315 · 280 | 6 4 5 0 0 0 0 0 · 5 4 0 3 0 3 5 0 | 0 |

- **The stream and tile path's garbage fell by 78–98%**: from 63–287 KB a frame to 5–18 KB. `streamPlan` makes nothing now.
- **The page's total allocation did not measurably change** (−3% to +6% between single runs). The tile path was 3–5% of it.
- **GC pauses did not measurably change.** Pauses of 60–240 ms (major collections, and minor ones stretched by the VM) still land in some worst frames in both builds: 6 runs of 8 before, 4 of 8 after. GC time inside animation frames summed over the 8 runs is 3361 ms before and 2739 ms after. That is −18%, but the pairs overlap (`builder` 341, 418 against 441, 211), so no gain is claimed.
- **JS p95 is lower in 7 of 8 interleaved pairs** (`fly` 113, 111 → 97, 90; `builder` 83, 112 → 78, 86; `map` 94, 120 → 100, 78; `zoom` 108, 105 → 77, 88). The spread between runs of one build is as large as the difference, so no gain is claimed. JS p50 is unchanged (26–36 ms).
- Draw calls, triangles, upload bytes and holes are unchanged: the slice changes no tile, no pool and no draw.
- **What software rendering and the VM inflate:** the absolute frame gaps, and GC pauses of 60–240 ms. A minor collection of 140 ms is far beyond V8's norm, and is most likely the GC's helper threads starved by SwiftShader and the five workers on 8 cores. The allocation bytes and the count of pauses carry over to real hardware.
- Compared with the T0 baseline: the T5 runs are on a less loaded machine (steady JS 26–36 ms, not 45–55), so compare them only with the base runs beside them.

**Look.** Full-size shots at 1280 × 793 with SwiftShader drawing (`shot.mjs` in the scratch folder): close (zoom 4), town (zoom 1.6), land (zoom 0.5) of the home island, base and T5, and a second base set as a noise pair.

| View | Pixels off by more than 15 levels: base 2 → T5 | base 1 → base 2 (noise) | What differs |
|---|---|---|---|
| close (zoom 4) | **0.00%** (0 pixels differ at all) | 94.6% | nothing |
| town (zoom 1.6) | 0.06% | 93.7% | specks: birds, leaves, the fire (mask `diff-town-b2.png`) |
| land (zoom 0.5) | 0.01% | 75.0% | specks (mask `diff-land-b2.png`) |

- The near view is unchanged. The close-up is pixel for pixel the same as the base build's.
- **The first base set is not comparable, and that is the tool's fault, not either build's.** It caught the sky in its pale afternoon light, and the second base set and T5 both caught the warm light before dusk. `shot.mjs` calls `signals.hold('day')`, yet the light still varied. The likely reason, not checked, is that a new Empire's sky runs from its own start (late afternoon, half a minute before dusk; `src/app/main.ts:252`), so which light a shot catches depends on how long the page took under SwiftShader. Comparing two builds needs two shots of the same light. The pair here (base 2 against T5) is, and two shots of the base build in different light differ by 75–95%.

**Checks:**

- `npm run -s typecheck` is clean. ESLint is clean on the changed files.
- `npm test -- src/render/tiles src/render/stream.test.ts src/gen/mesh.test.ts src/render/pool.test.ts src/render/worldmap.test.ts src/render/worldmap-near.test.ts`: 14 files, 123 tests pass. The new tests:
  - `sort.test.ts`: 200 random lists with many ties, the same order as a stable `Array.prototype.sort`.
  - `stream.test.ts`: a plan filled in place equals a new plan over 60 random foci, lifts, focal lengths and full sets, and keeps its arrays. The silhouette and far land built after bigger ones are what they were alone.
  - `mesh.test.ts`: a reset builder, left mid-way with a pushed mirror transform and other state, builds byte for byte what a new one does, and the mesh built before is untouched.
  - T2's worker-equals-main-thread test and the quadtree, cache, image-tile and vector tests still pass.
- Free build unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` gives `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, and `npm test -- tools/free-graph.test.ts` passes (2 tests).

**Raw data** is in the scratch folder `$S/tiles/t5/`:

- `alloc-base{,2,3}.json` and `alloc-t5.json`, with their raw trees `*.alloc-<scenario>-1.json`. The breakdowns come from `cats.cjs` and `under.cjs` there.
- `cmp-t5base-{a,b}.json` and `cmp-t5-{a,b}.json`; the tables come from `row.cjs`.
- The screenshots and masks are in `$S/tiles/shots-t5/`.

`$S` is `/tmp/claude-1000/-home-xiaoyu-dev-littlew-handoff-5YU59hyu-littlew/b66f15fd-da9d-4df5-8b67-52780139904d/scratchpad`.

## Left open

- **The GC pauses in the worst frames are the game's, not the tiles'.** The page makes 5–8 MB a frame. The largest allocators are named above (districts 560–770 MB a window, the life update 300–390, the rules 290–350, the dressing about 290, the arrival builds about 150, fly's solid map about 60). Platform 31 §2 has to take them down before the 25 ms goal can hold. The major collections' atomic pauses (20–205 ms here) grow with the live heap, so that work should also watch the heap's size.
- **The 20–30 MB single-frame uploads are not GC and are still there** (`Upload KB max` 13.8–30.5 MB in every run). In `map` the heaviest frames upload 19–29 MB with only 2 draws and 18 buffer calls. That is a vertex pool sent whole while the map is up: a chunk pool growing during an arrival, or a pool packed tight. A pool that grows could copy its old contents on the GPU (`copyBufferSubData`) and send only what is new. That needs three's buffer handling bypassed, as T4 did for the texture array. It is the next upload spike.
- **The cut's per-tile callbacks** (`TileSource.error`, `rho`) still box a number each, under 10 KB a frame and only when the cut runs.
- **Workers' own garbage** (`unpackStructures` makes arrays per job, earcut and the tracings) was not measured. It does not stop the page, but it slows builds.
- **Reset builders keep their largest arrays** (a few MB per worker for block tiles).
- **The screenshot script does not pin the Empire's light** (see Look). The next slice should pin it (for example `?time=` or `?season=` with the sky's own hold) before comparing pictures.
- `view.stats()` in the tool allocates 37–45 MB a window (twice a second). That is a measuring cost, not the game's, and it is not counted in `js`.

## Status

closed — 26bb2ae
