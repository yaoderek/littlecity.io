# Tiles T2 · Meshing in a pool of workers

Unit 2 of [05-quadtree-tiles.md](../05-quadtree-tiles.md) §5. Branch `perf/littlew-tiles`, on top of T1 (`00882ce`, record `56bdd0f`).

## Problem

After T1, every far tile was meshed on the page's thread:

- Coarse pages took 7–12 ms each and blocks 24–30 ms each (T1 microbenchmark). They were built in `stepTiles` within a 3 ms `FrameShare`, and the share was checked only after each build, so a single build could overrun it. In T1's profiled `fly`, `buildTile` cost 1.2 ms a frame on average and `coarseTile` 0.9 ms of that. One T1 `fly` run had a 131 ms tile frame.
- At the start, the 16 blocks were built synchronously in `staleTiles`. From the microbenchmark that is about 0.4–0.5 s of main-thread work. The startup tool did not measure it.
- A chunk going back to its silhouette (`sendBack`) built that silhouette synchronously in the same frame.
- The coarse tiles the cut asked for arrived slowly, at about one per frame within the budget. In T1's `fly` window the number of tiles drawn was still falling at the end: from 4066 to 3271, or from 3571 to 2326.

## Design decisions

- **The pure build** (`src/render/tiles/tile-build.ts`):
  - A job (`TileJob`) is either a chunk's silhouette and/or far land, or a coarse page or block. Its structures are packed into a `Float64Array` (id, kind, colour, cell count, edge count) plus an `Int32Array` of cell and edge keys (`packStructures`, `:29`).
  - `buildJob` (`:99`) calls the same `silhouetteOf`, `farTerrain` and `coarseTile` that the main thread calls.
  - `packMeshes` (`:114`) writes the pool's layout into one `ArrayBuffer`, using the pool's own `packRange` (`src/render/pool.ts:515`, now exported). That is 24 bytes a vertex: position 12, normal 4, colour 4, ink 4. The slot (2 bytes, to make the pool's 26) is filled by `VertexPool.putPacked`.
  - `createTileHost` (`:185`) is the worker's state machine, and tests drive it directly:
    - It holds a terrain copy, patched by rectangle.
    - It applies the style snapshot by `setStyle` for modules it has.
    - It keeps up to 8 spare buffers. A job takes the smallest spare that fits and is at most twice the size it needs (`:220`).
- **The worker** (`tile-build.worker.ts`) is 18 lines that forward to the host. If a job throws, the worker answers `failed`, and the view then builds that tile on the main thread.
- **The pool** (`src/render/tiles/workers.ts`):
  - Size: `poolSize` (`:17`) is `clamp(cores − 1 − 3, 1, 4)`, which is 4 on this 8-core VM. The other 3 workers are near, chart and geography.
  - Depth: each worker holds at most 2 jobs (`DEPTH`, `:14`), so it never idles while it waits for the next frame.
  - Placement: a job goes to the least-loaded worker.
  - `syncTerrain` sends the whole chart the first time, transferred, one copy per worker. After that it sends only the rectangle where the new `Terrain` object differs from the last one sent. `changedRect` (`:155`) scans each row from both ends, four columns at a time.
  - `syncStyle` re-sends every style module's values when `styleVersion()` moves.
  - `recycle` transfers a buffer back to the worker that made it.
- **Wiring** (`src/render/index.ts`):
  - Workers start in `startBuilders` (`:1678`) at the first `stepTiles` after the loader is gone (`shownYet`). Before that, nothing is built off-thread. The start's silhouettes stay synchronous, as before.
  - Where there is a `Worker` (`canWork`, `:1038`), nothing at level ≥ 1 is built on the main thread. The start no longer builds the 16 blocks synchronously (`:1583`); they are posted first, once the workers start (`:1854`).
  - `stepBuilders` (`:1787`) runs in this order:
    1. **Upload.** It puts at least one result a frame in place, and more within `FrameShare(1.5 ms)` and 512 KB (`UPLOAD_MS`, `UPLOAD_BYTES`, `:118`).
       - It makes at most one new tile pool a frame (`needsPool`, `:1769`), because making a `PoolMesh` cost about 1.5 ms here.
       - Page pools are packed tight 500 ms after the last result, about 1 ms a frame (`FIT_AFTER_MS`, `:122`). Before this, fitting after every result reallocated a page pool twice per upload.
    2. **Backpressure.** No new jobs are posted while 2 × workers results are waiting (`:1849`).
    3. **Post.** Missing or stale blocks (the root) go first, then the cut's requests by priority (`postTile`, `:1697`).
    4. **Evict**, as in T1.
  - **Cancellation** uses job ids, which work as generation numbers: `jobAt[tile]` holds the job in flight. Three events zero it, so the older result is dropped and its buffer recycled when it arrives:
    - a build on the main thread (`syncFar`, `:1632`);
    - a chunk going whole (`dropFar`, `:1069`);
    - an eviction.
  - **L0 readiness:** an L0 tile is ready only once both its silhouette and land parts are in (`putFine`, `:1723`). A result built from an older hash is uploaded, then marked stale, so a region shows something rather than nothing.
  - **`sendBack`:** `mayLeave` (`:1881`) posts the chunk's silhouette as a "parked" job and keeps the chunk full until the job is in. `sendBack` (`:1921`) then copies it in. At most 64 results are parked.
  - **Still on the main thread, at once:**
    - `ensureFine`, for a page about to show a full chunk;
    - the start's silhouettes;
    - an edit's changed chunks (`staleTiles` with `now`), which keeps the player's own edit immediate.
  - `syncBuilt` counts these builds after the loader has gone: it was 0–1 in every run.
- **Stats:** `tiles:workers/jobs/out/waiting/dropped/uploadMax/uploadKBMax/fitMax/postMax/syncMax/workerMs/parked/syncBuilt`. `tools/frame-stutter.mjs` records them as `stream.workers`, and its profile `all` list now keeps the top 200 functions.

## Alternatives and trade-offs

- **Unit 2b, terrain strips in the pool (`terrainRows`), was not done.**
  - `terrainRows` reads the plan's world near the chunk (`groundOf` squares corners against `w.blocks` and `w.floors`) and a river field cached per `Terrain` object. A worker would need the blocks and floors around each chunk shipped with each job, plus its own river field rebuilt on every terrain change.
  - The strips are the final drawing of an arriving chunk, so any mismatch would show up close.
  - The profile shows `terrainRows` at 0.6–0.8 ms a frame in `builder`, already capped by `STREAM_MS`.
  - The risk to the close-up look outweighed the gain in this unit, so it is left for later (Left open).
- **Coarse result sizes:**
  - 24-byte vertices in the result, not a full 26-byte interleaved layout. The pool is laid out per attribute, and `putPacked` copies per attribute, so interleaving would only add a pass.
  - A packed part's buffer holds whole parts, so one transfer carries a chunk's silhouette and land together.
- **The dirty rectangle is found by diff, not passed down.** The view gets a new `Terrain` object for an edit or a district without a rectangle.
  - The first version recomputed land hashes over the whole chart, which could take 30–50 ms whenever the land-hash cache was for another terrain.
  - The second compared every byte, 17 ms when much of the chart differed.
  - The final one scans rows from both ends a word at a time: 1.4 ms on an unchanged 1024 chart, 2.7 ms for a 200 × 200 change and 1.3 ms when every row differs (vitest in Node).
- **Buffer reuse picks the smallest fitting spare.** The first version reused the largest spare, so every small silhouette crossed to the main thread in a 400–700 KB buffer. In the profiled `fly`, GC on the main thread rose from 1.5 to 2.7 ms a frame, and GC in spike frames from 11.5 to 22.4 ms. With best fit it measured 1.3 ms a frame in one profiled run.
- **No reused `MeshBuilder` per worker.** The builders are the existing pure functions, and each still makes its own builder. Worker-side allocation does not stall the page. Unit 5 can revisit this.
- **No `SharedArrayBuffer` terrain.** It needs cross-origin isolation (COOP/COEP headers), which the game does not serve. The cost is about 2 MB of terrain per worker.
- **What it costs:**
  - Memory: 4 × 2 MB of terrain copies, up to 8 spare buffers per worker, and up to 64 parked silhouettes.
  - Complexity: about 300 lines in `index.ts` and 430 in the tiles folder.
  - Look: none up close (see below).
  - Risk: results arrive asynchronously. Every path that builds on the main thread cancels the older job, and holes stayed at 0 in every run.

## Benchmark results

- **Machine:** Linux VM, 8 cores (i7-12700H), no GPU.
- **GPU string:** `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`.
- **Mode:** `--nodraw`, ×1.
- **Command:** `$S/locked.sh node tools/frame-stutter.mjs --dist $S/dist-<build> --port 5412 --dpr 1 [--scenarios …] --out $S/<name>.json`.
  - `$S` is `.../scratchpad/tiles`.
  - `locked.sh` waits for `tools/startup.mjs` to finish and takes the bench lock.
- **Builds:**
  - T1 is `dist-t1e` (`00882ce`).
  - T2 is `dist-t2g`, the final code apart from the faster `changedRect`, and `dist-t2h`, the final code.
- **Runs, interleaved:**
  - `fly` and `builder`: T1 ×4 (`cmp-t1e-{a,b,c,d}.json`); T2 ×3 (`cmp-t2g-{c,d}.json`, `cmp-t2h-a.json`).
  - `map` and `zoom`: ×1 each (`cmp-t1e-mz.json`, `cmp-t2g-mz.json`).
- Medians are over the runs; ranges are in brackets.

| Scenario ×1 | Build | Frame max (ms) | JS p50 / p95 (ms) | Draws p50 | Tris p50 (k) | Upload KB p95 / max | Tiles built in window | Holes |
|---|---|---|---|---|---|---|---|---|
| fly | T1 | 708 (683–817) | 50.6 (45–62) / 246 (225–293) | 287 (258–338) | 494 (421–581) | 497 / 8435 | 83–110 | 0 |
| fly | T2 | 683 (667–767) | 51.7 (51–52) / 321 (311–321) | 382 (381–390) | 539 (533–554) | 1084 / 8465 | 165–207 | 0 |
| builder | T1 | 925 (783–983) | 51.7 (51–53) / 173 (159–183) | 96 | 419 | 1250 / 16945 | 13–14 | 0 |
| builder | T2 | 1033 (733–1817) | 53.0 (49–56) / 178 (165–193) | 96 | 419 | 1259 / 17068 | 17–24 | 0 |
| map | T1 | 20799 | 49.1 / 169 | 2 | 0 | 1666 / 20475 | 0 | 0 |
| map | T2 | 20499 | 45.6 / 176 | 2 | 0 | 2393 / 21748 | 3 | 0 |
| zoom | T1 | 19516 | 51.1 / 203 | 2 | 0 | 2337 / 19762 | 23 | 0 |
| zoom | T2 | 20083 | 51.5 / 202 | 2 | 0 | 1736 / 20407 | 26 | 0 |

**Main-thread attribution** comes from unminified builds with `--profile`, `fly`, one run each (`prof-t1.json`, `prof-t2g.json`). The units are ms per frame averaged over all frames.

| | T1 | T2 |
|---|---|---|
| `stepTiles` (all far-tile work) | 1.2 | 1.3 |
| `coarseTile` on the main thread | 0.9 | 0 (not in the top 200) |
| `applyResult` (`putPacked` 0.5) | — | 0.5 |
| `postTile` | — | 0.3 |
| GC | 1.5 | 1.3 (2.7 before best-fit buffers, `prof-t2f.json`) |
| `WebGLRenderer.render` | 11.8 | 11.2 |
| `createSolidMap` (fly's solid map, not tiles) | 1.4 | 10.5 |

`silhouetteOf`, `farTerrain` and `syncFar` are in neither profile. `fly` streams no chunks, so they do not run. In `builder`, the 17–19 chunks sent back per run got their silhouettes from parked worker results: `parkedMax` was 1 and `syncBuilt` was 0.

**Per-frame tile work** is the view's own `tiles:buildMax`, sampled every 0.5 s (p50 / p90 / max of the samples):

- `fly`, T1: 5.2–6.0 / 8.8–11.2 / 15–131 ms.
- `fly`, T2: 2.1–4.9 / 10.8–16.7 / 64–261 ms.
- Within T2 `fly` (`cmp-t2h-a.json`), the upload is 1.3 / 6.6 ms and posting is 1.1 / 15.5 ms (p50 / p90).
- The worker threads spent 4.1–5.6 s building during the 16 s `fly` window.

**How to read this:**

- **Gains measured:**
  - Coarse meshing is gone from the main thread.
  - In the same `fly` window, the cut gets about twice the tiles it asks for: 165–207 against 83–110. It reaches its target, about 1600 tiles drawn, about 12 s in. T1 was still converging at the end of the window.
  - Chunks sent back no longer build their silhouette on the main thread.
- **No frame-time gain is claimed.**
  - Average main-thread tile work is unchanged at about 1.2–1.3 ms a frame. It is now uploads and posting instead of building.
  - The p50 tile time per window fell, but the p90 rose. The p90 and maxima of these timed spans include stalls: `select`, which allocates nothing, shows the same 15–139 ms maxima in T1. The profiler puts posting at 0.3 ms a frame. So the spikes cannot be pinned on posting. They are most likely GC or preemption landing inside the span, and that has not been proven.
- **Possible regressions:**
  - `fly` JS p95 went from 246 ms (T1 range 225–293) to 321 ms (T2 range 311–321). The T0 baseline's own base runs spanned 206–307.
  - The profiled runs show why this is hard to judge. The difference between them is mostly fly's solid map (`createSolidMap`): 1.4 ms a frame in T1's run against 10.5 in T2's. T0 measured 7.8. That cost depends on how many districts resolve during the window, not on tiles. It may be indirect, though: the tiles now take less of the shared frame budget, so the background district work may run more.
  - Not settled; flagged for the next slice.
  - `fly` draw calls p50 rose from 287 to 382 while tiles drawn fell. Upload KB p95 doubled, because twice the tiles arrived. Why the draws rose is not understood (Left open).
- **Software-rendering artefacts:** absolute frame gaps and maxima, and the long tasks. The counts of draws, triangles, uploads and tiles are hardware-independent. The CPU contention between 4 workers and SwiftShader's own threads is specific to this VM.

**Look:** SwiftShader full-size screenshots (`$S/shots-t2/`) of the home close-up, town and land views.

- T1 here (`t1-*.png`) against T2 (`t2-*.png`), drawn from `dist-t2`: T2 apart from the block order, buffer fit and `changedRect` changes, none of which touches the near view.
- The noise pair is two T1 runs: `shots-sw/t1-*.png` against `shots-t2/t1-*.png`.

| View | T1 vs T2 (> 15 levels) | T1 vs T1, noise (> 15 levels) |
|---|---|---|
| close | 0.60% | 1.67% |
| town | 2.06% | 2.68% |
| land | 0.04% | 0.14% |

Every T1-against-T2 difference is below the T1-against-T1 noise. The close-up mask (`diff-close.png`) holds only wave marks, foam, swaying trees and a butterfly. The T2 screenshot first timed out at 300 s, with SwiftShader and 4 workers sharing 8 cores, and was taken again with a 1200 s timeout (`shot-long.mjs`).

**Free build:** `node tools/digest.mjs | grep -v '^empire\.' | shasum` gives `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged (`digest-t2.txt`). `tools/free-graph.test.ts` passes. Free never streams, so the workers never start there.

**Checks:**

- `npm run -s typecheck` is clean.
- `npx vitest run src/render/tiles src/render/stream.test.ts src/render/pool.test.ts` gives 54 tests passing.
- The new `tile-build.test.ts` checks that worker output is byte for byte what the main thread packs for `silhouetteOf` and `farTerrain` on every chunk of a rough land. `stream.test.ts` holds `farTerrain` against the old drawing column by column, so the worker's land matches it too.
- It also covers coarse pages and blocks with their error, patches, the style snapshot, buffer reuse and best fit, `changedRect` and `poolSize`.
- ESLint is clean on the changed files.

**Raw data** in `$S`:

- Comparison runs: `cmp-t1e-*.json`, `cmp-t2-*.json`, `cmp-t2f-*.json`, `cmp-t2g-*.json`, `cmp-t2h-a.json`. `t2`, `t2f` and `t2g` are intermediate versions; their changes are described above.
- Profiles: `prof-t1.json`, `prof-t2.json`, `prof-t2f.json`, `prof-t2g.json`.
- Screenshots: `shots-t2/`.
- Free digest: `digest-t2.txt`.
- Builds: `dist-t1e`, `dist-t1-diag`, `dist-t2*`.

## Left open

- **Fly JS p95 and draws** are higher than T1 in every T2 run, and the cause is not proven. The next slice should check:
  - draws by pass (main, shadow, reflection) for coarse page pools against fine page pools;
  - whether the solid map's rebuild rate is driven by districts resolving faster when the tile budget frees up.
- **Unit 2b, `terrainRows` in the pool:** not done, for the reasons above. It needs the world's blocks and floors near the chunk in each job, and a river field per worker.
- **Start:** the start's 4096 silhouettes are still built synchronously before the loader goes, as in base. Moving them to the pool means starting workers before the loader, which is a coordination point with `perf/littlew-startup`.
  - The 16 blocks no longer run at the start. From the microbenchmark that saves about 0.4–0.5 s of main thread, but the startup tool did not measure it.
- **Per-frame spikes in the timed spans:** the p90 of post and upload time is 6–16 ms, while the profiler's averages are under 1 ms. Unit 5's GC trace should show whether these are GC. If they are, `packStructures` arrays per job and result message objects are the next allocation sources to pool.
- **Worker side:** no `MeshBuilder` is reused and each build allocates. That is harmless to the page, but unit 5 could address it.
- **Eviction:** silhouettes can now be rebuilt off-thread, so the cache could evict silhouettes under coarse pages to save the 1.09 M resident vertices. Not done.
- **Unit 3 (RDP)** can post its builds through `postTile`, as one more `TileJob` kind.

## Status

closed — closing commit named in the follow-up commit.
