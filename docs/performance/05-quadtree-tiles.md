# 5 · The global view as a quadtree of tiles

18 December 2026 · `perf/littlew-tiles` · design, measurement tool and baseline. No game behaviour changed in this step.

**Purpose.** Platform 31 §3 and its addendum ask that zooming and panning the global view (the builder's view zoomed out, the survey or fly mode high, the map) never stutter: no frame over 25 ms after the first 3 s and under 6 ms of JS a frame. The near area must keep full 3D and look identical up close. This document measures where the stutter comes from today and designs the replacement. The core is a **quadtree of tiles**: a coarse tile stays drawn until all its visible finer children are ready, so zooming and panning never leave a hole or a pop. The second piece is **meshing in a pool of workers**: the main thread only uploads, within a budget per frame. Sources are in [04-research.md](04-research.md) ("Stutter and tiles"); the order is `docs/studio/areas/platform/orders/31-only-what-is-seen-runs.md`.

## Slices

- T0 · design, stutter tool and baseline: [slices/tiles-T0-design.md](slices/tiles-T0-design.md)
- T1 · quadtree core (`00882ce`; levels 0, 2, 4 on the main thread; 0 holes): [slices/tiles-T1-quadtree-core.md](slices/tiles-T1-quadtree-core.md)
- T2 · meshing in a pool of 4 workers (`efbc34d`; coarse tiles, silhouettes and blocks off the main thread; twice the tiles in the same window; 0 holes; no frame-time gain claimed): [slices/tiles-T2-worker-pool.md](slices/tiles-T2-worker-pool.md)
- T3 · RDP vector tiles at levels 3 and 4, built in the workers (fly: 29% fewer draw calls, 16% fewer triangles; 0 holes; no frame-time gain claimed): [slices/tiles-T3-rdp-vector-tiles.md](slices/tiles-T3-rdp-vector-tiles.md)
- T4 · image tiles (`8e511d4`): the map as a 256² mip pyramid painted in the worker, a texture array and a 16 × 16 indirection (map and zoom: worst frame 8–21 s → 0.4–0.5 s, texture traffic 134–168 → 50–78 MB; near view unchanged): [slices/tiles-T4-image-tiles.md](slices/tiles-T4-image-tiles.md)
- T5 · allocation and GC audit (`26bb2ae`; `frame-stutter --gc --alloc`; the stream and tile path's garbage 63–287 → 5–18 KB a frame; the page's 6–8 MB a frame and its GC pauses unchanged, so no frame-time gain claimed): [slices/tiles-T5-gc-audit.md](slices/tiles-T5-gc-audit.md)

| Slice | fly JS p50 / p95 (ms) | fly tris p50 (k) | fly draws p50 | holes |
|---|---|---|---|---|
| base (rerun2) | 53.4 / 307 | 582 | 263 | — |
| T1 | 44.5 / 199 | 420 | 260 | 0 |
| T1 (×4, T2's runs) | 50.6 / 246 | 494 | 287 | 0 |
| T2 (×3) | 51.7 / 321 | 539 | 382 | 0 |
| T2 (×5, T3's runs) | 52.8 / 246 | 548 | 388 | 0 |
| T3 (×3) | 52.7 / 307 | 460 | 277 | 0 |
| T3 (×2, T4's runs) | 30.9, 30.6 / 109, 112 | 460, 466 | 213 | 0 |
| T4 (×2) | 32.8, 34.0 / 115, 70 | 471 | 208, 220 | 0 |
| T4 (×2, T5's runs) | 27.7, 29.1 / 114, 111 | 471, 472 | 209, 200 | 0 |
| T5 (×2) | 28.7, 26.6 / 97, 90 | 457, 470 | 215, 200 | 0 |

| Slice | map worst frame (ms) | zoom worst frame (ms) | map / zoom texture MB |
|---|---|---|---|
| base | 18,733 | 18,449 | 134 / 160 |
| T3 (×2, T4's runs) | 20,666, 8,316 | 17,716, 8,366 | 134, 144 / 166, 168 |
| T4 (×2) | 517, 450 | 417, 467 | 53, 50 / 78, 77 |

`--nodraw` on the 8-core VM; base runs vary widely (see T1 record). T4's runs were on a less loaded machine (steady JS 30–35 ms), so compare them only with the T3 runs beside them. The T1, T2 and T3 rows from T2's runs on are medians of interleaved runs (T2 and T3 records); T2's own five runs in T3's series spread from 224 to 441 ms of JS p95.

**Where T1 changed the design (§4), and why.** Content levels are 0, 2 and 4, not 0–2: there is no merged L1, because per-chunk silhouettes in one page pool are one draw either way. The root is the 16 L4 blocks, not an L6 mesh, which needs the image tiles. The cut has no frustum test, because the pools are culled three times already and the height pass draws the whole chart. The start and edits still build silhouettes synchronously until unit 2. The cut runs only when its inputs change. Details are in the T1 record.

**Where T2 changed the design (§4.8), and why.**

- The pool is `clamp(cores − 1 − 3, 1, 4)`, read as cores less the page and the three other workers. Each worker holds 2 jobs.
- A result packs 24 bytes a vertex; the pool adds the slot.
- Edits are patched by a rectangle found by diffing the old and new `Terrain` arrays, because the view gets no dirty rectangle.
- Buffers are reused best fit, because the largest-first version doubled main-thread GC.
- A chunk going back keeps full 3D until its silhouette is built ahead in a worker.
- The start's silhouettes, an edit's chunks and `ensureFine` stay synchronous.
- Unit 2b (`terrainRows` in the pool) is not done, because it needs the world's blocks and a river field per worker, and up close it must match exactly.

**Where T3 changed the design (§4.1, §4.9), and why.**

- L4, the root, is a vector tile too (tolerance 4, pieces on a 4-column grid), not the 8-column grid of T1.
- Every piece is kept, binned on a 2-column (L3) or 4-column (L4) grid, not only BIG ones: dropping houses would make towns vanish at the swap, and their height would be a larger error than the land's.
- Plates are stacked (each level's plate is all land at least that high), so two levels' simplified outlines never have to agree; walls run down to the sea floor, so they leave no gap where those outlines differ.
- The square is clipped and its border corners fixed, with the border's cliffs drawn column by column, instead of a one-column apron.
- "The coastline once per chart" is a tracing kept per tile in the worker that made it, checked against the tile's land hash and the style values; vector jobs go back to that worker. A tile rebuilt for its pieces is not traced again, and an edit retraces only the tiles over it.
- Triangulation is three.js's `Earcut` (holes, near-linear), not `MeshBuilder.triangulate` (O(n³), no holes).

**Where T4 changed the design (§4.7), and why.**

- Each tile carries its own 9 mips and is sampled with `textureGrad`, rather than each pyramid level being one mip. Sampling is then the old texture's wherever the finest tiles are held, at the cost of a third more upload a tile.
- A coarse tile is painted directly at its own size ("quick") until all its children are painted, then made again from them. Otherwise the root would wait for the whole chart.
- The depth is chosen by CSS pixels, and the array has 128 layers (43 MB with mips), not 32 MB.
- Nothing goes up before the map or the helm's chart first asks, because the array's first clear costs seconds under SwiftShader.
- Levels 5–6 are not drawn in the 3D view: the far root stays T3's vector blocks, and past the widest 3D zoom the view is the map. Details are in the T4 record.

**Where T5 changed the design (§5, unit 5), and why.** The design expected the GC audit to clear the worst frames of GC pauses. The measurement says the stream and tile path made only 3–5% of the page's garbage, and now makes about 0.3%. The pauses that remain in the worst frames (20–240 ms on this VM) come from the other 95%: districts, life, the rules, the dressing and fly's solid map. That is Platform 31 §2's work, and the allocators are listed in the T5 record. `frame-stutter` now measures both (`--gc`: pauses and the GC inside each worst frame; `--alloc`: bytes by function).

## 1 · The measuring tool

`tools/frame-stutter.mjs` runs the **built** game under `vite preview` on its own port (default 5401). It uses seed 7, `opening=0` and a 1280 × 793 viewport, at device pixel ratio 1 and 2. Each scenario runs on a fresh page and waits for the loader and then 8 s before measuring.

| Scenario | What it does |
|---|---|
| `fly` | `survey=1` (fly mode high over the chart, no mist). Climb 3 s, look up to about 10° down, then fly forward for 10 s, turning every frame (a circle) and rising every other half second |
| `builder` | The builder's view: wheel out a notch (240 px) at a time to the widest zoom before the map (`flatStart`), then pan a square with the arrow keys, 2.5 s a side |
| `map` | M, wheel out 10 notches, pan a square (1.5 s a side), wheel in 6 and out 6 |
| `zoom` | From the home close-up, 28 fast notches out (one every 40 ms) to the whole archipelago, which ends in the map; hold 1.5 s; 28 back in; hold 3 s |

What it records:

- **Per frame.** The `requestAnimationFrame` gap. JS time inside the animation-frame callbacks, both as the main thread's own CPU time (Chrome trace, `FireAnimationFrame` grouped by the task round them: `js`) and as wall time (`jsWall`). WebGL draw calls and triangles. Uploads: `bufferData` and `bufferSubData` calls and bytes, plus texture uploads by region size (`texBy`). `readPixels` and synchronous queries. The calls are counted by wrapping `WebGL2RenderingContext.prototype` before the game loads.
- **Per scenario.** Long tasks (`PerformanceObserver`). Each thread's own CPU time per second (trace). The view's stream counters from `window.__lc.view.stats()`, sampled twice a second: chunks brought in, sent back and snapped; far and chunk pool vertices; zoom; map state. The sample's own cost is recorded and is not counted in `js`. The worst frames by gap, and the frames that sent the most bytes to the card, are listed with their uploads and the stream activity around them.
- **`--profile`.** A sampled CPU profile: the frames' JS by function overall, over frames above 6 ms, and over spike frames (JS above three times the median). It needs an unminified build (`--minify false`).
- **`--gc`, `--alloc`, `--alloc-raw 1`** (T5). Every GC pause on the main thread (`tools/lib/gc-trace.mjs`) and how much of each worst frame was a pause. A sampled allocation profile by function, and its whole tree beside `--out`. Names need an unminified build.

**This VM has no GPU, so read the numbers carefully.** Headless Chromium draws WebGL with SwiftShader (ANGLE on Vulkan, `SwiftShader Device (Subzero)`). Measured here before the tool was finished: one frame of the home view took **1.5 to 6 s**, whatever the quality level. The `ground` pass took 1.76 s and the `town` pass 1.48 s (the view's own `profileLive`). Mesa's llvmpipe (`--use-angle=vulkan` with lavapipe) was no better at about 2.5 s a frame. So by default the tool runs with **`--nodraw`**: every draw call is counted (draws, triangles) and then not made. Every upload, program, state change and line of the game's JS still runs, so the frame gaps are the CPU's own. `--draw` draws normally, for a machine with a card. The quality level is pinned to the roughest (`quality=5` at ×1, `4` at ×2), because the governor is off under automation. That affects pixel work only: the stream is driven by CSS pixels.

What still counts as a software-rendering artefact even with `--nodraw`:

1. Texture uploads and mipmap generation happen in the GPU process on the CPU. A wait on them blocks the main thread at its next synchronous call. Frame gaps also include ANGLE's and SwiftShader's command handling. The large gaps with little JS in them (§3) may be partly this.
2. The main thread is 95% busy in every scenario (`CrRendererMain`: 900–960 ms of its own CPU time a second), so any extra work shows as a long frame.
3. This VM's CPU is slower than the reference machine the earlier slices were measured on. The game's JS at rest is 45–55 ms a frame here. **Compare runs on this machine with each other, never with the 25 ms or 6 ms goals directly.** The counts (draws, triangles, uploads, bytes, stream builds) are the same as on real hardware.

Reproduce (wait until no `node tools/startup.mjs` runs, and take the shared lock):

```sh
npx vite build --outDir "$S/tiles/dist-base"
flock "$LOCK" node tools/frame-stutter.mjs --dist "$S/tiles/dist-base" --out "$S/tiles/baseline.json"
# attribution:
npx vite build --minify false --outDir "$S/tiles/dist-diag"
flock "$LOCK" node tools/frame-stutter.mjs --dist "$S/tiles/dist-diag" --dpr 1 --profile --out "$S/tiles/diag-profile.json"
```

## 2 · Baseline (commit `8cad3f6`, 18 December 2026, this VM, `--nodraw`)

| Scenario | ×dpr | Frames | Frame p50 / p95 / max (ms) | > 25 ms | JS p50 / p95 / max (ms) | Long tasks (n, max ms) | Draws p50 / max | Triangles p50 / max (k) | Buffer uploads p50 / max a frame | Upload KB p95 / max a frame, total MB | Texture MB total | Stream in / back / snap | Far verts (k) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| fly | 1 | 197 | 50 / 233.3 / 633.4 | 191 | 46.7 / 206.3 / 619.6 | 97, 639 | 227 / 519 | 477 / 962 | 0 / 44 | 1693 / 8343, 55 | 13 | 0 / 0 / 0 | 1275 |
| builder | 1 | 194 | 66.6 / 233.3 / 766.6 | 194 | 50.8 / 165.5 / 508.8 | 127, 612 | 96 / 116 | 440 / 557 | 8 / 40 | 1628 / 16871, 69 | 64 | 9 / 18 / 0 | 1107 |
| map | 1 | 244 | 50.1 / 250 / 18732.6 | 242 | 46.7 / 172.7 / 18093.4 | 121, 18718 | 2 / 120 | 0 / 641 | 8 / 35 | 1935 / 29591, 147 | 134 | 0 / 0 / 0 | 1092 |
| zoom | 1 | 253 | 50.1 / 266.6 / 18449.3 | 253 | 48.7 / 242 / 18028.9 | 146, 18453 | 2 / 120 | 0 / 689 | 8 / 192 | 2015 / 21847, 140 | 160 | 14 / 11 / 4 | 1125 |
| fly | 2 | 191 | 50 / 233.3 / 616.7 | 189 | 46.6 / 226.8 / 598.4 | 95, 617 | 260 / 519 | 530 / 974 | 0 / 44 | 2068 / 9982, 68 | 17 | 0 / 0 / 0 | 1276 |
| builder | 2 | 202 | 66.7 / 233.3 / 2583.3 | 202 | 54.6 / 193.1 / 650 | 152, 801 | 94 / 120 | 491 / 752 | 9 / 133 | 1459 / 19393, 108 | 75 | 9 / 19 / 0 | 1108 |
| map | 2 | 229 | 50 / 216.6 / 18799.2 | 229 | 45.6 / 173.8 / 18357.4 | 109, 18801 | 2 / 120 | 0 / 659 | 8 / 42 | 2252 / 19783, 138 | 134 | 0 / 0 / 0 | 1087 |
| zoom | 2 | 246 | 66.6 / 233.3 / 18232.6 | 239 | 47.9 / 210 / 17795.6 | 141, 18232 | 2 / 120 | 0 / 715 | 8 / 189 | 1192 / 26075, 140 | 160 | 12 / 11 / 2 | 1116 |

Notes on the numbers:

- **Every scenario misses both goals on this machine.** The median frame's JS is 45–55 ms, and nearly every frame is over 25 ms. That is the VM's CPU running the whole game: life, rules, districts and drawing (§3). It is not something the tiles alone can bring under 6 ms. The numbers to move are the spikes (p95, max, long tasks), the upload bytes and the draw and triangle counts, measured against this table.
- ×1 and ×2 are alike. The stream sizes by CSS pixels, and with `--nodraw` the extra pixels cost nothing here. The ×2 run will matter on a machine that draws.
- `Far verts` is the far silhouettes' vertices held in the 256 far pools. They are drawn in every pass (the view, the ground picture) unless the mist veils them (builder view only).
- `map` and `zoom` show `Draws p50 = 2`: once the map covers the screen the 3D world is not drawn (Platform 25), so the cost there is the map's painting and uploads.
- Raw data: `baseline.json` in the scratch folder (`fly` re-run once after the first version of the scenario dived into the near world instead of staying high; it now ends at an eye height of 535–550). `diag-profile.json` and `diag-profile2.json` hold the attribution from an unminified build.

## 3 · Where the stutter comes from today

The attribution comes from the profiled runs (unminified build, `--profile`, ×1). The ms are the main thread's average per frame, inclusive, inflated by the profiler. "Spike" frames are those whose JS was over three times the median frame's.

1. **Opening the map before its first painting is done paints the whole chart on the main thread, in one frame: 18–20 s here.** `map` and `zoom` both show it: one long task of 18.2–18.8 s, which is CPU time in the animation frame (`js` max 17.8–18.4 s), not a GPU wait. The profile puts it in `WorldMapPass.ready()` (`worldmap-pass.ts:348`): `step` → `shade` → `chartWater`. When the worker has not answered yet, `ready()` falls back to `mainBegin(last)` and `while (step(1 << 20))`. On this VM the worker's first painting of the 1024 chart was not done 10 s after the loader went. On an reference machine the window is shorter, but anyone who presses M early hits it, and it scales with the chart. **This is the single largest stutter measured.** Image tiles (§4.7) remove it: a coarse level is always there, and nothing waits for the whole picture.
2. **Whole-pool uploads of 5–20 MB in one frame.** Every scenario has frames that send 5–20 MB of vertex data in one go: 8.3 MB at `fly` 8 s, 17 MB at `builder` 2 s while zooming out, 19.8 MB in `map` 26 s with only the map drawn. These are whole `VertexPool` buffers sent again with `bufferData` after a pool grows (by halves) or is packed (`fit`, `fitStill`, `fitFar`). This was inferred from the counts (9–29 calls carrying the MB), not from a named stack. Under the tile design each tile is one fixed range in an arena that is never resized in a frame, and uploads are capped per frame (§4.6).
3. **The map's 4096² texture.** 64 band uploads of 4096 × 64 (1 MB each, one a frame), the 4096² allocation (64 MB), and a whole-chart mip regeneration on the last band: 134–160 MB of texture traffic in `map` and `zoom`. The tile pyramid replaces it with 256 KB tiles and no regeneration.
4. **Far silhouettes redrawn as districts are worked out.** During `fly`, `Far verts` grows by 1.5–31 k vertices between samples, while no chunk streams (in 0, back 0). That is `syncFar`/`stepFar` redrawing silhouettes after a spread `setTown`. On its own it is cheap: `syncFar`, `silhouetteOf` and `farTerrain` are not among the top 40 functions in either profile. It shows up as upload bytes instead (item 2). The worker pool (§4.8) takes the meshing off the main thread anyway, and the budgeted upload bounds it.
5. **Drawing itself.** In `render` (`TownView.render`), three's `WebGLRenderer.render` is 7.5 ms a frame in `fly` and 13 ms in `builder`, and 18–48 ms in spike frames. It is scene traversal and submission for 227–519 draw calls and 0.5–1.0 M triangles per frame across the passes (the ground picture redraws the whole scene). This is what the quadtree bounds: one draw per arena page per level, and triangles proportional to the screen at τ, not to the chart.
6. **Not tiles, but most of the steady JS (Platform 31 §2, "the minimum").** These were measured, but the tile design does not address them:
   - **Background district resolving.** `game.poll` → `districts.poll` (`src/resolve/districts.ts`, `growShapes`) → `partSteps` and `dressingStageSteps` (`src/resolve/engine/run.ts`) → `withScanBox` (`src/core/grid.ts`). It costs 10–15 ms a frame on average and **74 ms in the builder's spike frames**.
   - **Life systems.** `update` (`src/life/runtime.ts`) costs 10–16 ms a frame and 41–58 ms in spikes.
   - **Fly mode's solid map.** `solid()` → `createSolidMap` (`src/ui/fly.ts:2187`, `SOLID_EVERY = 2500`) averages 7.8 ms a frame and **81 ms in fly's spike frames**: the collision map rebuilt whole every 2.5 s while districts change under the eye.
   - **The rules' tick.** `guarded`, `tick` and `contentTick` (`src/app/lights.ts`) cost 5–7 ms.

   Until these sleep when the view is zoomed out (or move off the frame), no tile design reaches 6 ms of JS. They belong to Platform 31 §1–2 (the census and the minimum) and should be handed to that work.
7. **Unattributed long gaps.** Several 500–630 ms gaps in `fly` have only 30–110 ms of animation-frame JS. The main thread was busy outside the animation frame (worker messages, timers, GC) or blocked on the GPU process. The current tool cannot split these. A trace of `TimerFire`, `FunctionCall` and `MajorGC` around those frames is the next step if they persist after units 1–2.

In short, **the tiles fix items 1–5**: the map-entry freeze, the upload spikes, the map texture traffic, the far meshing on the main thread and the unbounded draw and triangle counts. **Item 6 is the larger share of the steady JS.** It needs Platform 31 §2's "only what is seen runs" for the zoomed-out view.

## 4 · Design

### 4.1 The tile key and the levels

A tile is `(level, x, y)` over the chart, with level 0 the finest. A tile of level `L` covers `16 · 2^L` columns a side, so **level 0 is exactly one chunk** (`CHUNK = 16`, `src/core/grid.ts`) and its `(x, y)` is the chunk's `(cx, cz)`. On the 1024 chart, level 6 is the root: one tile over the whole chart. Level 2 (64 columns) is today's `FAR_TILE` pool (`src/render/index.ts:100`, 4 × 4 chunks), so the present far pools become the level-2 tiles. Level 4 (256 columns) is one `BLOCK` of the chart (`src/world/big/chart.ts`): the near sea, or one region.

Keys are integers, not strings: `key = (L << 20) | (y << 10) | x`, which fits 1024-column levels in 32 bits. The per-frame selection then builds no strings. (`streamPlan` already had to cache its 4,096 chunk-key strings to keep the frame lean: Platform 16.)

| Level | Side (cols) | On the 1024 chart | Content | Geometric error ε |
|---|---|---|---|---|
| 0 | 16 | 64 × 64 | **Full 3D**: today's chunk pools (`bringIn` / `stepArrival`: structures, layers, terrain in strips). Unchanged. | 0 |
| 1 | 32 | 32 × 32 | **Silhouette**: today's `silhouetteOf` + `farTerrain` (`src/render/stream.ts`), its 2 × 2 chunks merged into one buffer | measured at build, about 0.5 col (boxes for detail; the land's tops are exact) |
| 2 | 64 | 16 × 16 | **Decimated mesh**: land tops on a 2-column grid (height = the cell's highest top, ground by majority), cliffs rebuilt from that; each structure as one box per 2 × 2 run | ≈ 2 col, measured |
| 3 | 128 | 8 × 8 | **Vector tile**: coastline and terrace contours traced from `terrain.height`, simplified with RDP to the level's tolerance, extruded as flat plates; only BIG structures (≥ 150 cells: wonders, forts) as boxes | ≈ 4 col |
| 4 | 256 | 4 × 4 | Vector tile, as level 3 at the coarser tolerance | ≈ 8 col |
| 5 | 512 | 2 × 2 | **Image tile**: a 512² quad at sea level, textured from the chart pyramid (§4.7) | ≈ 16 col |
| 6 | 1024 | 1 | Image tile (the root, always resident) | ≈ 32 col |

The ε column follows Ulrich's chunked LOD: each level's error is about twice the level below. Every built tile records the error it actually measured (the largest vertical or horizontal deviation of its surface from the full one), as 3D Tiles stores `geometricError`. The table's values are only the starting guesses.

### 4.2 Screen-space error and the selection

The projected error of a tile with error ε, seen from distance `d`, is:

- perspective (fly, the helm, the glide): `ρ = ε · f / d`, with `f = H / (2 tan(fov / 2))` in CSS pixels. This is the `focalPixels` that 2C already computes in `streamStep`, and `d` is measured from the eye to the tile's 3D bounding box (height included). That replaces the `liftOf` approximation: a high eye is simply far from everything.
- orthographic (the builder's view, the map): `ρ = ε · H · zoom / 48`, which is the same for every tile on screen (`camera.ts`: zoom 1 fits 48 columns in the view's height).

A tile **refines** when `ρ > τ` and **coarsens** when `ρ < τ / 1.33`. The 1.33 is the same hysteresis as `NEAR`/`FAR` (72/96) today. Set τ = 1.5 CSS pixels: the order asks for ~1–2 px, and the research note asks for "about a pixel". CSS pixels rather than device pixels keep ×2 screens from doubling the triangle count, and the order allows "the far view may soften slightly".

**Level 0 keeps today's rule.** Whether a chunk is full 3D stays `streamPlan`'s decision: within `NEAR` (clamped 40–72 columns by 2C's projected-size rule), out at `FAR`, `SNAP` for jumps. That keeps the near area exactly as it is now, so up close it looks identical. Only the choice among levels 1–6 uses screen-space error. `streamPlan` becomes the leaf test inside the traversal, `wantFull(chunk)`. Its sorting and nearest-first order move into the build queue (§4.5).

Selection runs each frame, from the root, depth first:

```
select(tile):
  if not visible(tile): return                       // frustum AABB, and the mist veil (seenChunks) at levels 0–2
  if tile.level == 0 or ρ(tile) <= τ (with hysteresis): draw(tile); return
  kids = visible children
  if every kid is ready (or is itself fully covered by ready descendants):
      for kid in kids: select(kid)
  else:
      draw(tile)                                     // the parent stays until ALL visible children are ready
      for kid in kids not ready: request(kid, priority)
```

- **The parent stays drawn until all its visible children are ready.** Children replace it in one frame. A culled child does not hold the swap back. This is 3D Tiles' REPLACE refinement, and it is already how level 0 works today: a chunk coming in is `held` out of sight and its silhouette stays until `stepArrival` finds it whole, then `dropFar` (`index.ts:1580–1600`). The design generalises that one swap to every level.
- **Coarsening is the mirror image.** Children stay drawn until the parent is ready (it usually is: cached, see §4.4).
- **The root is always resident.** Something is always there to draw, so a fast zoom shows a coarse world, never a hole, and never waits on a build.
- **Cross-fade (optional).** A swap at levels ≥ 1 can dither over 150 ms. The incoming tiles fade in with a screen-door `discard` driven by a per-pool uniform, and the outgoing tile draws until the fade ends. Level 0 swaps are never faded (they are not faded today either). Add the fade only if the swaps visibly pop in the pictures. Each fade costs one frame of double drawing for that area.

Selection must cost less than about 0.3 ms. It visits a few hundred nodes at most, allocates nothing (a reused output array of tile indices) and reads per-node state from typed arrays indexed by tile key.

### 4.3 Drawing

Each tile's content is **one buffer**, in the existing 26-byte packed vertex (`src/render/pool.ts`), drawn with the existing surface material. The look's shading, ink, mist and veil all apply unchanged. Tiles of one level share **arena pools** (one `VertexPool` per level and region page), so a level is a handful of draw calls, not one per tile. A tile not selected this frame has its range skipped. Use `WEBGL_multi_draw` (Chrome, Edge, Firefox) to draw a page's selected ranges in one call. Where it is missing, draw contiguous runs.

The aim is to bound draw calls and triangles whatever the zoom. At τ = 1.5 px the screen holds roughly `(W/τ)·(H/τ)/(cells per tile)` worth of detail, a few hundred thousand triangles at most. Today the far pools hold 1.1–1.3 M vertices (256 pools) whatever the view. `fly` makes 227–519 draw calls and 0.5–1.0 M triangles a frame across its passes, and the zoomed-out `builder` makes 94–120 calls and 0.4–0.75 M triangles (§2).

Image tiles (levels 5–6, and the map) are quads textured from the chart pyramid, at sea level. The map pass (`worldmap-pass.ts`) keeps its shader. It reads the pyramid's tiles through a small indirection (§4.7) instead of one 4096² texture.

### 4.4 The cache

`src/render/tiles/tile-cache.ts`. It is one record per tile key, in typed arrays: state (`absent | queued | building | ready | stale`), content hash, arena page and range, bytes, last frame used, and measured ε.

- **LRU with a memory budget.** About 48 MB of vertex buffers (≈ 1.9 M vertices of 26 bytes) and 32 MB of image tiles, by default. When the budget is exceeded, the least recently drawn tiles are evicted first. Never evict a tile drawn this frame, the ancestor that would stand in for a drawn region, or the root. An evicted range is retired in its arena pool, and the pool's existing compaction (`fitSteps`, `fitStill`) reclaims it within its share of the frame.
- **Prefetch.** When the frame has spare share, request the parent of every drawn tile, and the children of tiles whose ρ is within 20% of τ. A zoom then usually finds the next level ready.
- Level-0 chunks keep their own pools and `kept` rule. The cache only tracks them, so the budget counts them.

### 4.5 Invalidation

Each tile's content hash folds in:

- `styleVersion()`;
- the hash of its land, from per-chunk land hashes. `farLandHash` already exists and is cached per chunk in `landHashOf`; a tile's land hash combines its chunks';
- its structures' hashes (as `farHash`).

A world edit gives a dirty rectangle, as `worldmap.ts:dirtyRect` already computes for the chart. Only the tiles at each level whose rectangle meets it are marked `stale`. A stale tile **keeps drawing its old content** until the rebuild is ready and then swaps, just as `farDue` and `stepFar` redraw silhouettes now (Platform 23). An edit at home re-marks one tile per level, 7 in all, not the whole chart.

**Lights and the mist invalidate nothing.** The mist, the lamplight and the clearings are drawn by the shaders from the mist texture over whatever geometry is drawn (the composite and `MIST_GLSL`), so no geometry or image tile bakes them in. They change only **visibility**: the veil (`seenChunks`) hides tiles at levels 0–2 wholly under cloud, as it hides pools today. A new `mistVersion` re-runs the veil (at most twice a second, as now) and touches no tile content.

Style changes (`styleVersion`) mark everything stale. Tiles are then rebuilt lazily, nearest and most visible first, and the old content shows until each one is done.

### 4.6 The build queue and the per-frame budget

`src/render/tiles/build-queue.ts`. Requests are keyed by tile, and a later request replaces an earlier one. Priority, highest first:

1. ancestors before descendants (a level-1 tile is never requested before its level-2 parent exists, so a region always has something to show);
2. visible before prefetch;
3. larger ρ / τ first (the most wrong on screen);
4. nearer first (today's nearest-first order, `streamPlan`'s sort).

The main thread does only the following each frame, within its `FrameShare` (`frame-work.ts`):

- **upload** finished tiles until about 1.5 ms is spent or 512 KB have gone up, whichever comes first. A tile's buffer arrives packed, so an upload is one `bufferSubData` into its arena range;
- **swap** the parents whose children all arrived;
- **post** new requests to the worker pool.

Level-0 full chunks still build on the main thread, as today (`stepArrival`, `STREAM_MS`). Their structures come from the generator registries, which live on the main thread. Moving them is a later unit (§5, unit 2b) once the levels 1–6 path is proven.

### 4.7 Image tiles from a mip pyramid of the chart

Today the map is one 4096² RGBA texture (64 MB) with mipmaps. It is painted in a worker (`worldmap.worker.ts`), sent up in 64 bands of 4096 × 64, and the last band regenerates the whole mip chain (`worldmap-pass.ts:240–260`).

Replace it with a **pyramid of 256² tiles**. Level `m` of the pyramid has `16 / 2^m` tiles a side over the chart at `4 / 2^m` pixels a column. The worker paints and downsamples each tile and returns it as a transferred `ImageBitmap` or `Uint8Array`. The main thread puts tiles into a **texture array** (`TEXTURE_2D_ARRAY`, 256² layers, a fixed number of slots): one `texSubImage3D` of 256 KB per tile, at most two a frame. There is no whole-chart mip regeneration, because each pyramid level is its own mip. A small **indirection texture** (16 × 16 texels, `RGBA8`: slot and level) tells the shader which slot holds the finest ready tile for each region of the chart. The parent-until-children rule applies here too: the indirection points at the parent until all four children are uploaded.

The map pass and the level 5–6 image tiles in the 3D view sample the same array. An edit repaints only the tiles under `dirtyRect`, at every pyramid level, coarsest last. This is a small clipmap or virtual texture (Losasso and Hoppe; Barrett's SVT) without the feedback pass. The 1024 chart is small enough that the indirection can simply cover it all.

### 4.8 The worker pool (meshing in a pool of workers)

`src/render/tiles/workers.ts` and `src/render/tiles/tile-build.worker.ts`, in the manner of Sodium's and Minecraft's chunk-builder threads.

- **Size.** `clamp(navigator.hardwareConcurrency − 1, 1, 4)`, less the workers already running: near generation (`near.worker.ts`), the chart painter (`worldmap.worker.ts`) and geography. Spawn them after the loader, so they don't compete with startup (the other branch's work). Each takes one job at a time, so a few big tiles cannot starve the rest; the queue hands out the highest priority to whichever worker frees first.
- **What a worker holds.** A copy of `terrain.height` and `terrain.material` (two 1 MB `Uint8Array`s on the 1024 chart), sent once per chart and patched by dirty rectangle on edits. A snapshot of the style values (`src/core/style.ts` registry, re-sent when `styleVersion()` changes), so `rampColor`, `terraceGrass` and `PALETTE` give the same colours as on the main thread. Ink ids are hashes (`MeshBuilder.inkOf`), so they come out the same in a worker without any table.
- **A job.** A tile key, its level and the structures in its rectangle, packed (`kind`, colour index, id, cells as `Int32Array` keys, edges as `Int32Array`). This is a structured clone of typed arrays, about the size of the tile, not of the `Structure` objects.
- **A result.** The tile's vertices **already packed** in the pool's 26-byte layout: one `ArrayBuffer`, **transferred**, not copied. Also its vertex count, measured ε and bounding box. Packing moves from `VertexPool.put` on the main thread to the worker (a pure function in `pool.ts`, shared).
- **Buffer reuse.** After uploading, the main thread **transfers the `ArrayBuffer` back** to a worker's free list (ping-pong). Workers reuse the largest free buffer that fits, so steady streaming allocates nothing on either side. Each worker keeps one `MeshBuilder` and resets it between jobs rather than making a new one.
- **Cancellation.** Each request carries a generation number. A result for a tile that was re-requested, invalidated or is no longer wanted is dropped on arrival, and its buffer is recycled.
- **Determinism.** `silhouetteOf` and `farTerrain` are pure functions of structures and terrain, and stay so. `stream.test.ts`'s column-by-column comparison of the old and new far land runs against the worker's output too.
- **Fallback.** With no `Worker`, or in tests, the same build functions run on the main thread within the `FrameShare`, as `stepFar` does now.

### 4.9 RDP vector tiles (levels 3–4)

`src/render/tiles/rdp.ts` and `src/render/tiles/contours.ts`.

- Trace the coast (`height > 0`) and each terrace level's outline from `terrain.height` with marching squares, per tile, plus a one-column apron so neighbouring tiles' outlines meet.
- Simplify each ring with Ramer–Douglas–Peucker at tolerance `ε_L / 2`, about half a pixel at the level's deepest use, as tippecanoe does per zoom. Keep the tile's border vertices fixed so neighbours stay crack-free. Check that rings remain simple (no self-intersection) after simplification, as the Mapbox vector-tile specification warns, and fall back to a smaller tolerance for any ring that breaks.
- Triangulate the rings (ear clipping; the rings are small) into flat plates at their level's height, with walls between levels. Colour them by the majority ground under them (`MAT`), in the same palette and patterns as `farTerrain`.
- **Merge** the whole tile into one buffer: land plates, walls, the sea sheet and the BIG structures' boxes. The coastline is precomputed once per chart (the shelf "never changes in a play", `index.ts:1009`), so only tiles under an edit's dirty rectangle are retraced.

### 4.10 What replaces what

| Today | Becomes |
|---|---|
| `streamPlan` (`stream.ts:80`): two levels, chunk full vs silhouette, by ground distance plus `liftOf` | Level 0's leaf test (`wantFull`) inside `quadtree.select`. The radii, hysteresis and `SNAP` jump stay as they are; the nearest-first sort moves into the build queue |
| `syncFar` (`index.ts:1476`): per-chunk silhouette and land, synchronous, into 256 `FAR_TILE` pools | Level-1 tile builds (2 × 2 chunks, the same functions) in the worker pool. The hash checks (`farHash`, `farLandHash`) become the tile's content hash |
| `farDue` + `stepFar`: silhouettes redrawn a few a frame | The build queue's `stale` tiles |
| `dropFar`, `held`, `stepArrival`: the one swap that exists | The general parent-until-children swap |
| `seenChunks` / `veil()`: whole pools hidden under the mist | A visibility test in `select`, per tile |
| `worldmap-pass.ts`: one 4096² texture, 64 band uploads, full mip regeneration | The 256² pyramid in a texture array with an indirection texture (§4.7) |
| `FrameShare(3)` for far work, `STREAM_MS` for chunks | One `FrameShare` for tile uploads and swaps; `STREAM_MS` stays for level 0 |

New files: `src/render/tiles/quadtree.ts` (keys, bounds, ρ, `select`: pure and unit-tested), `tile-cache.ts`, `build-queue.ts`, `workers.ts`, `tile-build.worker.ts`, `rdp.ts`, `contours.ts`, `image-tiles.ts`. `src/render/index.ts` loses `syncFar`, `farPools`, `farDue` and `stepFar` for a single `tiles.frame(view)` call. `src/app/main.ts` does not change, which keeps the rebase onto `perf/littlew-startup` easy.

## 5 · Build units, in order

Each unit ends with `npm run -s typecheck`, the unit tests next to what changed, `tools/frame-stutter.mjs` against this baseline on this machine, before/after full-size screenshots of the home close-up (identical) and of the global views, and the Free digest (`node tools/digest.mjs | grep -v '^empire\.' | shasum` → `78d81893…`; `tools/free-graph.test.ts`). The Free island is never streamed, so it must not change.

1. **Quadtree core.** `quadtree.ts` (integer keys, bounds, ρ for both projections, `select` with parent-until-all-visible-children-ready, hysteresis) and `tile-cache.ts` (states, LRU, budget). Wire them into `index.ts` with levels 0–2. Level 0 is today's chunks; levels 1 and 2 are today's silhouettes, merged per tile, still built on the main thread within a `FrameShare`. Then add a decimated level 2 and keep the root resident (a level-6 coarse mesh until image tiles exist). Tests: selection over synthetic cameras (no holes: every visible point covered by exactly one drawn tile, or by both during a fade; a parent never dropped while a visible child is missing), hysteresis, LRU eviction never removing a drawn tile or its stand-in. Expect fewer far draw calls and triangles in `fly` and `builder`, and no change up close.
2. **Meshing in a pool of workers.** `workers.ts` and `tile-build.worker.ts`: `silhouetteOf`, `farTerrain` and the level-2 decimation off the main thread, packed vertices transferred and recycled, uploads within the budget. Then 2b: the level-0 terrain layer in strips (`terrainRows`, a pure function of terrain) in the same pool. Structure generators stay on the main thread unless the profile says otherwise. Expect `syncFar`, `silhouetteOf` and `farTerrain` gone from the main thread's profile, and the upload KB per frame capped.
3. **RDP vector tiles.** `rdp.ts` and `contours.ts` for levels 3–4, one merged buffer per tile. Expect far triangles to fall with distance, and the far view to soften only where ρ ≤ τ.
4. **Image tiles.** The chart pyramid, texture array and indirection for levels 5–6 and the map. This removes the 4096² texture, its 64 band uploads and the whole-chart mip regeneration.
5. **GC audit.** `tools/lib/gc-trace.mjs` over the four scenarios. Remove the allocation sources per frame: strings in selection, arrays in `streamPlan`, `MeshBuilder`s per build, the `DataTexture`s made per band. Expect no GC pause in the worst frames.

The largest spike measured, the map's first painting done on the main thread (§3, item 1), is fixed only in unit 4 in this order. If it should go sooner, a stop-gap of a few lines can go in at any point: `WorldMapPass.ready()` shows the map with whatever picture exists, or a plain sea, instead of painting the whole chart at once. That is a behaviour change, so it is not part of this step.
