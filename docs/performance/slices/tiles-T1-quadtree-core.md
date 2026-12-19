# Tiles T1 · Quadtree core

Unit 1 of [05-quadtree-tiles.md](../05-quadtree-tiles.md) §5. Branch `perf/littlew-tiles`, on top of T0 (`e9fce73`, record `1439a1d`).

## Problem

The far view drew from 256 fixed `FAR_TILE` pools that held every chunk's silhouette, about 1.1 M vertices, whatever the view. `farDue` and `stepFar` rebuilt the silhouettes a few each frame. The only level-of-detail swap was the one between a full chunk and its silhouette. There was no coarser level, and no rule that kept something drawn while a finer level was still being built. The T0 baseline (05 §2) measured `fly` at 227–519 draw calls and 0.48–0.96 M triangles a frame, with JS p95 206 ms on this VM.

## Design decisions

- **Quadtree** (`src/render/tiles/quadtree.ts`):
  - Integer keys `(L<<20)|(y<<10)|x` (`:15`).
  - ρ for perspective (`ε·focal/d`, with `d` to the tile's box from y = SEA_Y−1 to SEA_Y+24) and orthographic (`ε·pxPerCol`) views (`:28–33`). τ = 1.5 CSS px, hysteresis 1.33 (`:23–25`).
  - `Quadtree.select` (`:219`) does REPLACE refinement. A tile is drawn until every visible child can show, and children are drawn until their parent is ready.
  - Skip-LOD: a missing tile asks for itself and is stood in for by its nearest ready ancestor (`need`, `:328`).
  - Only the parent of a drawn tile within 2τ is prefetched (`draw`, `:351`; `PREFETCH`, `:76`).
  - Requests are ranked: missing, then stale, then prefetch; within that by level, error and nearness (`ask`, `:372`; `takeBest`, `:390`).
  - All per-node state is in typed arrays, de-duplicated by frame stamps (`memo2`, `askedAt`). `select` allocates nothing.
- **Cache** (`src/render/tiles/tile-cache.ts`):
  - States absent/queued/building/ready/stale (`:7`). Bytes, content hash, measured error and last use are kept per tile.
  - `evict` (`:109`) is an LRU over a 48 MB budget. It never removes a tile drawn or pinned this frame (the stand-in ancestors are pinned) or one that `keep` holds: blocks, and silhouettes whose chunk is not full.
- **Levels actually built** (`src/render/index.ts:108–114`): content levels are 0, 2 and 4.
  - L0 is a chunk: full 3D (`streamPlan`, unchanged) or its silhouette, which now lives in its page's "fine" pool.
  - L2 is a page of 64 columns: a coarse mesh on a 2-column grid (`src/render/tiles/coarse.ts:36`).
  - L4 is a block of 256 columns on an 8-column grid. All 16 blocks are always built and kept; together they are the root.
- **Coarse mesh** (`coarse.ts`):
  - Land tops are merged into rectangles at the cell's highest top, using the majority material. Cliff sides are emitted as runs. Each cell's highest non-floor structure piece becomes a box, merged along x, with the structure's far ink.
  - The sea is a sheet.
  - The measured error is 0 when every cell is uniform, else (step−1)·√2. The floor is 0.5.
- **Wiring** (`src/render/index.ts`):
  - `farPools`, `farDue`, `stepFar` and the per-pool veil loop are gone.
  - Pools per page and per block are made by `tilePool` (`:994`). `PoolMesh.off` (`src/render/poolmesh.ts:97`, `:185–186`) hides a pool that the cut does not draw.
  - `staleTiles` (`:1533`) runs on every shape sync. At the start and after an edit, silhouettes are still built synchronously, as before. Spread syncs and coarse tiles are marked stale and rebuilt through the queue in `stepTiles` (`:1612`), within the existing 3 ms `farShare`. Coarse tiles are not rebuilt when their hash matches.
  - `selectTiles` (`:3554`, called at `:3130`) runs the cut only when something it reads has changed: the cache version, a chunk going full or back, the veil hash, the eye (by 2 columns), the focal length or the zoom (by 1%).
  - Per tile, the cut uses the mist veil (`seenChunks`) as the visibility test.
  - A page that holds any full chunk must refine (`countFull`, `:1005`).
  - A swap redraws the grounding (height) picture.
- **Measuring:** `tools/frame-stutter.mjs` now also records the coarse and block vertices, the tiles drawn, swaps, cuts, holes, tiles built, the select time and the build time.

## Alternatives and trade-offs

Where reality forced a change from 05 §4:

- **No L1 2×2 merge.** The per-chunk silhouettes stay as entries in the page's fine pool. That is one draw per page either way. Merging them would need multi-draw to leave out a chunk that is full 3D, which is unit 2/3 material.
- **The root is 16 L4 blocks, not one L6 mesh.** An L6 mesh needs the image tiles (unit 4). The blocks cost about 152 k vertices, always resident.
- **No frustum culling in `select`.** Each pool already has three frustum culls (main, shadow, reflection), and the height pass draws the whole chart, so a visibility test in the cut would hide tiles that pass still needs.
- **Silhouettes are still built synchronously at the start and on edits.** This keeps the "never a hole" guarantee without blocks having to stand in at the start. Moving these builds off the main thread is unit 2.
- **The error is a Hausdorff bound per cell** (0 or (step−1)·√2, floor 0.5), not the per-vertex deviation. It is cheap and conservative, so tiles refine early rather than late.
- **Prefetch only within 2τ.** Prefetching every parent built every coarse page in the builder view and wasted about 14 MB.
- **The cut is gated.** Running `select` every frame cost p50 2.8 ms and up to 23 ms in `fly`.
- **What it costs:**
  - Memory: coarse pages and blocks add about 190–340 k + 152 k vertices (about 12 MB) next to the about 1.09 M silhouette vertices, which are all still resident.
  - Build time: a coarse page takes 7–12 ms to build on this VM, and a block 24–30 ms. These run on the main thread.
  - With τ = 1.5 px and ε ≈ 1.41, coarse pages take over only beyond about 530–800 columns, so the triangle saving is modest at these views.

## Benchmark results

- **Machine:** Linux VM, 8 cores (i7-12700H), no GPU.
- **GPU string:** `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`.
- **Draw mode:** `--nodraw`. Draw calls are counted and skipped, so frame times include no rasterising, but GPU-process waits still leak into the gaps.
- **Command:** `$S/locked.sh node tools/frame-stutter.mjs --dist $S/dist-<build> --port 5411 --dpr 1 --out $S/<name>.json`. `$S` is the session's scratch folder `.../scratchpad/tiles`, and `locked.sh` waits for `tools/startup.mjs` to finish and takes the bench lock.
- **Runs:** one run per scenario, base and T1 back to back (`base-rerun2.json`, `t1e.json`).
- **Run-to-run variance is large.** The two earlier base runs gave `fly` draws p50 of 121 and 227, against 263 here, and a JS p95 of 206–307. Read every difference below against that.

| Scenario ×1 | Build | Frame p50 / p95 / max (ms) | Frames > 25 ms | JS p50 / p95 / max (ms) | Draws p50 / max | Tris (k) p50 / max | Upload KB p95 / max |
|---|---|---|---|---|---|---|---|
| fly | base | 66.7 / 350 / 1817 | 146 / 149 | 53.4 / 307 / 555 | 263 / 519 | 582 / 857 | 2068 / 6544 |
| fly | T1 | 50 / 200 / 633 | 201 / 206 | 44.5 / 199 / 561 | 260 / 519 | 420 / 808 | 346 / 8498 |
| builder | base | 66.6 / 267 / 783 | — | 48.7 / 179 / 348 | 96 / 116 | 425 / 556 | — |
| builder | T1 | 66.7 / 217 / 867 | — | 53.6 / 153 / 370 | 95 / 116 | 404 / 551 | 1040 / 16896 |
| map | base | 50.1 / 250 / 21016 | — | max 20388 | | | |
| map | T1 | 50 / 250 / 19999 | — | max 19026 | | | |
| zoom | base | 66.6 / 233 / 20149 | — | | | | |
| zoom | T1 | 66.6 / 233 / 19499 | — | | | | |

The T1 counters:

- `fly`: coarse 338 k vertices, blocks 152 k, 1831 tiles drawn, 254 swaps, 174 cuts, **0 holes**. Select p50 1.3 ms, max 21.9 ms. Build max 124 ms.
- `builder`: 36 cuts, select max 57 ms, 0 holes.
- `zoom`: select max 98 ms.

The select maxima are single frames, most likely GC landing inside the timed span: the p50 is 1.3 ms. The close-up shows 0 coarse tiles and 0 holes.

How to read this:

- Every metric of T1 is inside, or better than, the base's run-to-run range.
- The `fly` triangles p50 fell from 582 k to 420 k. The draws did not change, as expected: there is one pool per page either way.
- `map` and `zoom` are dominated by the first painting of the chart on the main thread, which unit 4 fixes. They did not change.
- **No gain is claimed beyond the triangle count.** One run each, with variance this large, cannot show a frame-time gain.
- Frame times and maxima are inflated by SwiftShader and the VM. Compare the JS ms, the counts and the long tasks.

**Coarse builder microbenchmark** (vitest in Node, this VM, 20 iterations after 5 warm-ups):

| Tile | Time |
|---|---|
| Page 64/2, 400 structures | 12.4 ms (24 ms before caching each structure's colour and ink) |
| Page 64/2, no structures | 7.3 ms |
| Block 256/8 | 24–30 ms |

**Look:** full-size SwiftShader screenshots of the home close-up, town and land, base against T1 (`$S/shots-sw/`):

| View | Pixels differing by > 15 levels |
|---|---|
| close | 1.29% (4.75% differ at all) |
| town | 0.91% |
| land | 0.13% |

The diff mask (`diff-close.png`) holds only time-animated features: wave marks, foam, swaying trees and critters. Land and structures are pixel-identical. No base-against-base noise pair was taken.

**Free build:** `node tools/digest.mjs | grep -v '^empire\.' | shasum` gives `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged. `tools/free-graph.test.ts` passes (2 tests). The Free island is never streamed.

**Checks:** `npm run -s typecheck` is clean. The unit tests pass: `src/render/tiles` (quadtree, tile-cache, coarse), `poolmesh`, `pool` and `stream`. ESLint is clean on the changed files.

**Raw data** in `$S`: `baseline.json`, `base-rerun.json` (possibly disturbed by a concurrent `tsc`), `base-rerun2.json`, `t1.json` (before the select fixes, ×1 and ×2), `t1c.json`, `t1e.json`, `poses-base.json`, `poses-t1d.json`, `timing.txt`, `timing2.txt`, `shots-sw/`. The builds are `dist-base` and `dist-t1*`.

## Left open

- **Main-thread builds:**
  - Coarse pages (7–12 ms), blocks (24–30 ms) and the synchronous silhouettes at the start and on edits all run on the main thread. One `stepTiles` frame reached 124 ms.
  - Unit 2, meshing in a pool of workers, is the fix. `coarseTile` is a pure function of terrain and structures, so it can move as it is.
- **Select spikes:** select max is 22–98 ms on single frames, while its p50 is 1.3 ms. Check this in unit 5's GC audit. The cut allocates nothing itself, so the spikes are probably GC from elsewhere.
- **Memory:** all silhouettes are still resident (about 1.09 M vertices), plus about 12 MB of coarse tiles and blocks. Evicting silhouettes under coarse pages is only safe once they can be rebuilt off the main thread (unit 2).
- **Map and zoom spikes** (about 20 s, from the chart's first painting): unit 4.
- **Coarse pages engage late** at τ = 1.5. The triangle saving grows only with unit 3's coarser levels.
- **Look:** no fade on swaps. The far swaps were not screenshotted mid-flight, because SwiftShader takes about 5 min per pose set.

## Status

closed — commit recorded in the T1 line of [05-quadtree-tiles.md](../05-quadtree-tiles.md).
