# Tiles T0 · Design, stutter tool and baseline

Backfilled on 19 December 2026 from commit `e9fce73`, [05-quadtree-tiles.md](../05-quadtree-tiles.md) and the raw results in the scratch folder. This step started before the one-file-per-slice rule existed.

## Problem

Platform 31 §3 asks that zooming and panning the global view (the builder's view zoomed out, fly mode high, the map) never stutter: no frame over 25 ms after the first 3 s, and under 6 ms of JS a frame. Nobody had measured where the stutter came from. There was no tool that scripted those views.

## Design decisions

- `tools/frame-stutter.mjs` (new) runs the built game under `vite preview` on its own port and plays four scenarios: `fly`, `builder`, `map` and `zoom`. Each frame records the frame gap, the animation-frame JS (trace CPU and wall), the draw calls and triangles, and the buffer and texture uploads (it wraps `WebGL2RenderingContext.prototype`). Each scenario records long tasks, per-thread CPU and the view's stream counters. `--profile` attributes the JS by function.
- `--nodraw` is the default. Draw calls are counted and then skipped, because this VM has no GPU. With SwiftShader, one frame of the home view took 1.5 to 6 s.
- The design is a quadtree of tiles (05 §4): integer keys `(L<<20)|(y<<10)|x`, screen-space error (`ε·f/d` perspective, `ε·H·zoom/48` orthographic, τ = 1.5 CSS px with 1.33 hysteresis), a parent drawn until all its visible children are ready, an LRU cache with a budget, invalidation by content hash and dirty rectangle, a build queue, a worker pool for meshing, RDP vector tiles and an image-tile pyramid for the map.

## Alternatives and trade-offs

- SwiftShader and Mesa llvmpipe were both tried for real drawing, at 1.5 to 6 s and about 2.5 s a frame. Both were rejected for measuring. The cost of `--nodraw` is that absolute frame times include no rasterising, and GPU-process waits still leak into the gaps.
- Lowering the quality level does not help on this VM, because pixel work is not the bottleneck under `--nodraw`.
- Other design options are weighed in [04-research.md](../04-research.md) ("Stutter and tiles") and in 05 §4: clipmaps alone, continuous LOD and per-chunk silhouettes kept as they are. The quadtree with REPLACE refinement was chosen because it generalises the one swap the stream already has (`held` / `dropFar`).

## Benchmark results

- **Machine:** Linux VM with 8 cores (i7-12700H) and no GPU. Headless Chromium uses SwiftShader (ANGLE on Vulkan, `SwiftShader Device (Subzero)`), with `--nodraw`.
- **Build and command:** commit `8cad3f6`, `flock $LOCK node tools/frame-stutter.mjs --dist $S/tiles/dist-base --out $S/tiles/baseline.json`.
- **Runs:** one run per scenario and dpr. `fly` was re-run once, because the first version of the scenario dived into the near world.

| Scenario ×1 | Frame p50 / p95 / max (ms) | JS p50 / p95 / max (ms) | Draws p50 / max | Triangles (k) p50 / max | Upload KB max a frame | Long task max (ms) | Far verts (k) |
|---|---|---|---|---|---|---|---|
| fly | 50 / 233 / 633 | 46.7 / 206 / 620 | 227 / 519 | 477 / 962 | 8343 | 639 | 1275 |
| builder | 67 / 233 / 767 | 50.8 / 166 / 509 | 96 / 116 | 440 / 557 | 16871 | 612 | 1107 |
| map | 50 / 250 / 18733 | 46.7 / 173 / 18093 | 2 / 120 | 0 / 641 | 29591 | 18718 | 1092 |
| zoom | 50 / 267 / 18449 | 48.7 / 242 / 18029 | 2 / 120 | 0 / 689 | 21847 | 18453 | 1125 |

×2 is in 05 §2 and is nearly the same.

**Software-rendering artefacts:**

- Absolute frame gaps, and the long gaps that have little JS in them, come from software rendering.
- Texture uploads and mip generation run on the CPU in the GPU process.
- The counts (draws, triangles, upload bytes, stream builds) match what real hardware would show.
- The JS figures come from this VM's CPU, which is slower than the reference machine used earlier.

**Raw data** (in `/tmp/claude-1000/-home-xiaoyu-dev-littlew-handoff-5YU59hyu-littlew/b66f15fd-da9d-4df5-8b67-52780139904d/scratchpad/tiles/`):

- `baseline.json` and `baseline-fly.json`, with logs `baseline.log` and `baseline-fly.log`.
- Attribution: `diag-profile.json` and `diag-profile2.json`.

The stutter sources are ranked in 05 §3:

1. The map's first painting is done on the main thread: 18 to 20 s.
2. Single frames send 5 to 20 MB of vertex uploads.
3. The map's 4096² texture moves 134 to 160 MB.
4. Far silhouettes are redrawn as districts are worked out.
5. three's render for 227 to 519 draws.
6. Steady JS that tiles do not touch (districts, life, the fly solid map, rules).

## Left open

- No source under `src` changed, so there is no game change and the Free digest is unaffected. The digest run was stopped after 5 minutes, before it finished.
- Every scenario misses the 25 ms and 6 ms goals on this VM, because of the steady JS (05 §3 item 6). That work belongs to Platform 31 §2.
- The unattributed 500 to 630 ms gaps in `fly` need a trace of timers and GC.

## Status

Closed in `e9fce73`.
