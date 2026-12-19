# Tiles T4 · Image tiles: the chart as a mip pyramid

Unit 4 of [05-quadtree-tiles.md](../05-quadtree-tiles.md) §5. Branch `perf/littlew-tiles`, on top of T3 (`c04e594`, record `dbc1f2c`).

## Problem

The map (`src/render/worldmap-pass.ts`) was one 4096 × 4096 RGBA picture of the 1024 chart: 64 MB, and 85 MB with its mipmaps.

- **Opening the map before the worker's first painting was finished painted the whole chart on the main thread, in one frame.** `ready()` fell back to `mainBegin(last)` and `while (step(1 << 20))`. In the baseline this was the largest stutter measured: one long task of 18.2–18.8 s in `map` and `zoom` (05 §3, item 1). It was still there after T3: 16–18 s in T3's runs, and 8.3–20.7 s in this slice's T3 runs below.
- **A whole picture went up in 64 bands of 4096 × 64**, one a frame. The last band regenerated the mipmaps of the whole chart. Each change sent a rectangle with `copyTextureToTexture`.
- `map` and `zoom` sent **137–172 MB** of texture data in their 18 s windows (T3, below).

## Design decisions

- **A pyramid of 256 × 256 tiles** (`src/render/tiles/image-tiles.ts:51`, `pyramidOf`). The finest depth is the map's own pixels: 16 × 16 tiles of 64 columns at 4 pixels a column on the 1024 chart, or 32 columns at 8 on the 512 chart. Each depth above has half as many pixels a column. The root is one tile for the whole chart. Keys are `(depth << 20) | (z << 10) | x` (`:58`).
- **The worker paints a tile at a time** (`createImageHost`, `:292`; `src/render/worldmap.worker.ts`).
  - A finest tile is painted by the map's own painter (`chartPainter`, local rectangle), so its pixels are byte for byte the old picture's (`image-tiles.test.ts`, "the finest are the map's own pixels").
  - A coarser tile is made from its four children by 2 × 2 means (`halveInto`, `:244`), which is what the old mipmaps were.
  - Until all its children are painted, a tile that is wanted and has never been painted is painted directly at its own size, one sample a pixel (`paint(k, true)`, `:337`). This is a "quick" stand-in, and it is made again from the children later. `chartPainter` takes a `scale` and a `maxSS` for this (`src/render/worldmap.ts:370`).
  - Order (`pump`, `:439`): the root first, at once. Then the wanted tiles, coarsest first. Then every other finest tile, nearest the view first. Then the coarser tiles, deepest first. One tile per `setTimeout`, so a new list of wanted tiles is read between tiles.
- **Each tile carries its own 9 mips** (`fillMips`, `:231`), 341 KB a tile, and goes to the page in a transferred `ArrayBuffer`. The page sends the buffer back after upload, and at most `IN_FLIGHT = 4` are out at once.
- **A texture array of 128 layers** (`worldmap-pass.ts:294`, `makeArray`; `texStorage3D`, 9 levels, RGBA8). That is 32 MB, or 43 MB with mips, against 85 MB before.
  - It is made through the renderer's own GL context, with three's state cache kept in step (`renderer.state.bindTexture`, `pixelStorei`), and handed to three as an `ExternalTexture`.
  - At most two tiles go up a frame (`UPLOADS_A_FRAME`, `:176`), each as 9 `texSubImage3D` calls.
  - Nothing goes up until the map or the helm's chart first asks (`asked`, `:379`). Making the array clears all of it, which SwiftShader does on the CPU. That took 4.8 ms in one run and 4.2 s in another when it ran in the first seconds of the page.
- **The indirection** (`resolveIndirection`, `image-tiles.ts:136`) is a 16 × 16 RGBA8 `DataTexture` with one texel per finest tile: layer, depth, and alpha 255 when something is held. From the root down, a tile gives way to its children only when all four are held, so the map never shows a hole or a mix of resolutions inside one parent. The test runs 300 random sets of held tiles, and every texel points at a held tile whose ancestors and siblings are all held.
- **The shader** (`chartAt`, `worldmap-pass.ts:58`):
  - It reads the indirection with `texelFetch` and works out the tile's span from its depth.
  - It samples the layer with `textureGrad`, using the gradient of the world position over the span. Where the finest tiles are held, the mip choice and the filtering are the old texture's, because a tile's mips are the old mips cut along the tile's edges.
  - Where nothing is held yet (the first moment), it draws mist (`gHave`).
- **What is wanted** (`wantedTiles`, `image-tiles.ts:98`). For each view, the depth is the coarsest whose pixels are no larger than a CSS pixel (`depthFor`). The view's tiles at that depth are wanted, plus every tile on the way down with its three siblings. The order is coarsest first, then nearest the view's middle. If that is more than 120 tiles, the view asks one depth coarser.
  - The views are the map's own, from its uniforms after they are set each frame (`ready()`, `src/render/index.ts:3581`), and the helm's chart (`look`, `chart-window.ts:122`).
  - Without a view, what was wanted stays wanted.
- **Eviction** (`TileLayers`, `image-tiles.ts:173`). An LRU over the layers never gives up the root or a wanted tile. A tile let go is reported to the worker, which sends it again if it is wanted again.
- **Edits** (`setWorld`, `:402`). `dirtyRect` between the last world and the new one makes the tiles over it stale, at every depth. A stale tile keeps its pixels and keeps showing until it is painted again (finest) or made again from its children (coarser). Only those tiles go up again. The test "an edit" checks that exactly the finest tile under a 4 × 4 bump and its two ancestors are repainted and sent.
- **Without a Worker**, the same host runs on the page, one tile at a time within `stepFor`'s milliseconds.
- **Stats:** `map:held`, `queued`, `uploads`, `uploadMax`, `firstMs`, `evicted`, `painted`, `quick`, `halved`, `sent`, `paintMs` (`index.ts`). `tools/frame-stutter.mjs` records them as `samples[].mapTiles`.
- `src/app/main.ts` is untouched. In `index.ts` the change is the constructor's argument (`renderer`), `ready()` moved below the uniforms it reads, and the stats.

## Alternatives and trade-offs

- **"Each pyramid level is its own mip"** (the design) would mean one texel lookup per pyramid level with no filtering between them. Instead each tile carries its own mips, and the pyramid levels are only which tile is held. This costs a third more upload per tile (341 KB, not 256 KB), but the sampling is the old texture's wherever the finest tiles are held, and a coarse tile can stand in for any zoom. Across a tile edge the mips do not blend into the neighbour, so at the coarsest mips a tile's edge can show as a seam a texel wide. This was not seen in the pictures.
- **Quick stand-ins against waiting for the children.** A coarse tile made only from its children needs every finest tile under it painted: the whole chart for the root, about 15 s of worker time on this VM. The quick paint is one sample a pixel (about 180 ms for the root in Node), so trees and roofs alias until it is made again from its children. Stale tiles are never quick-painted (they keep their old pixels), so an edit never makes the map coarser for a moment.
- **CSS pixels, not device pixels,** choose the depth. On a 2× screen the whole-chart view asks for depth 3 (2 pixels a column), not 4, so it is a little softer than the old 4096 picture. This keeps the wanted set at 85 tiles, within 128 layers. At the map's nearest zoom (about 9 CSS pixels a column) the finest tiles are used, as before.
- **128 layers** (43 MB with mips) against the design's 32 MB image budget: `map` held up to 96 tiles. A view that wants more than 120 asks one depth coarser.
- **Image tiles in the 3D view (levels 5–6) were not built.** The far 3D view's root stays T3's 16 vector blocks (L4). `fly` and `builder` never ask for anything coarser, and past the widest 3D zoom the view becomes the map, which is now the pyramid. A quad textured from the same array can be added if a coarser 3D level is ever needed.
- **`ImageBitmap` transfer** (the design's other option) was not used. A typed array goes straight into `texSubImage3D` with no decode, and its buffer is recycled.
- **The worker still paints the whole chart in the background**, as the old one did in one go: about 15 s of one core's CPU on this VM after the loader. The wanted tiles go first, so the map no longer waits for it.

## Benchmark results

`tools/frame-stutter.mjs --dpr 1 --nodraw` on the 8-core VM with no GPU. The GPU string is `SwiftShader Device (Subzero)`. Runs were interleaved under the bench lock, with no `tools/startup.mjs` running.

- Before: T3, `dist-t3b` (the T3 code, `c04e594`).
- After: `dist-t4c` (this commit) for `map` and `zoom`, 2 runs each. `dist-t4b` (this commit less the deferred first upload, which only changes the map path) for `fly` and `builder`, and for 2 more `map`/`zoom` runs.

The machine was less loaded than in T3's runs (steady JS about 30–35 ms, not 45–55), so compare within this table only.

| Scenario | Build (runs) | Worst frame (ms) | Frame p95 | JS p50 / p95 / max (ms) | Longest task (ms) | > 25 ms | Texture MB in window |
|---|---|---|---|---|---|---|---|
| map | T3 (2) | **20,666 / 8,316** | 333 / 100 | 46.1 / 191 / 20,192 · 31.1 / 89.5 / 8,116 | 20,664 / 8,307 | 214/216 · 278/348 | 134 / 144 |
| map | T4c (2) | **517 / 450** | 133 / 133 | 29.7 / 112 / 379 · 33.5 / 123 / 422 | 503 / 436 | 265/354 · 272/328 | 53 / 50 |
| map | T4b (2) | 367 / 300 | 133 / 117 | 29.3 / 97 / 346 · 30.0 / 116 / 272 | 368 / 286 | 267/349 · 263/348 | 48 / 53 |
| zoom | T3 (2) | **17,716 / 8,366** | 133 / 133 | 35.3 / 121 / 17,331 · 34.1 / 109 / 8,147 | 17,712 / 8,358 | 251/298 · 254/299 | 166 / 168 |
| zoom | T4c (2) | **417 / 467** | 133 / 133 | 34.1 / 94 / 374 · 37.3 / 100 / 428 | 417 / 442 | 249/291 · 258/285 | 78 / 77 |
| zoom | T4b (2) | 767 / 483 | 117 / 150 | 33.9 / 90 / 638 · 35.5 / 119 / 425 | 771 / 464 | 258/298 · 251/292 | 75 / 76 |
| fly | T3 (2) | 283 / 300 | 133 / 117 | 30.9 / 109 / 279 · 30.6 / 112 / 282 | 279 / 297 | 271/323 · 277/332 | 28 / 32 |
| fly | T4b (2) | 367 / 283 | 133 / 83 | 32.8 / 115 / 350 · 34.0 / 70 / 268 | 351 / 275 | 284/320 · 284/321 | 29 / 32 |
| builder | T3 (2) | 350 / 467 | 117 / 133 | 34.6 / 97 / 204 · 40.4 / 105 / 180 | 350 / 455 | 262/294 · 248/260 | 137 / 128 |
| builder | T4b (2) | 633 / 350 | 150 / 117 | 38.7 / 113 / 422 · 34.0 / 88 / 241 | 458 / 357 | 249/256 · 267/289 | 60 / 72 |

- **The map's freeze is gone.** The worst frame in `map` and `zoom` falls from 8–21 s to 0.3–0.8 s. Those remaining frames are the same size as the worst frames of `fly` and `builder`, which do not touch the map. They are this VM's steady stutter: district resolving, life and the rules (05 §3, item 6), software rendering and the 20–29 MB vertex-pool uploads, which are still there (`Upload KB max` about 29 MB in every run, unchanged).
- **Texture traffic in `map` and `zoom` falls from 134–168 MB to 48–78 MB.** That is 128–142 tiles of 341 KB in `map`. There is no whole-chart mip regeneration.
- **Map tile counters** (T4c, end of window): 93–95 tiles held of 128, 0 evicted, 128–142 uploads.
  - Longest frame of uploads: 2.7–35.5 ms (two tiles).
  - Making the array and the first upload: 2.3–17.3 ms.
  - Worker: 262–291 finest tiles painted (256 plus repaints after edits), 29–36 quick, 91–96 halved, 14.6–16.3 s of painting since the page opened.
- **`fly` and `builder` are unchanged within noise.** Draw calls are 208–220 against 213, and triangles 471 k against 460–466 k. The JS p95 moves both ways between runs (70–115 against 109–112).
  - `builder`'s texture traffic falls (128–137 → 60–72 MB) because the old map's first picture went up in bands inside its window. With T4c nothing goes up until the map is asked for, so the fall should be larger still; T4c was not run on `builder`.
- **Frames over 25 ms are about the same share** (75–83% after, 80–99% before). On this VM nearly every frame is over 25 ms (05 §2), so this measure cannot show the map's gain.
- **What is inflated by software rendering:** absolute frame gaps, the long tasks of 0.3–0.8 s, and the array's first clear (4.2 s in one `dist-t4b` run where it fell in the page's first seconds; it is a GPU-memory clear on a real card). Draw and triangle counts, upload bytes and the worker's tile counts carry over to real hardware.

**Look.** Full-size shots at 1280 × 793 with SwiftShader drawing (`shot-long.mjs` and `shot-map.mjs` in the scratch folder):

| View | Pixels off by more than 15 levels, T3 → T4 | T2 → T3 (noise, T3's record) | What differs |
|---|---|---|---|
| close (zoom 4) | 1.43% | 0.66% | waves, foam, swaying trees, flowers and petals (mask `diff-close.png`) |
| town (zoom 1.6) | 0.71% | 0.11% | waves, trees, a walker (mask `diff-town.png`) |
| land (zoom 0.5) | 4.25% | 0.07% | the build bar and the "Place a house" tip were up in T4's shot and not in T3's, plus moving specks (mask `diff-land.png`) |
| map, zoomed in on the home island | 0.03% | — | the bobbing marker and a few tree dots (mask `diff-mapnear.png`) |

- The 3D views do not draw the map pass, and their masks hold only animated things and the UI's timing. The near view is unchanged. The difference is larger than T3's noise pair because these shots were taken at different moments of the waves, not because of the map.
- The map zoomed in on the home island (`t3b-mapnear.png` against `t4-mapnear.png`) is the same picture. Under the mist, the finest tiles are the old texture's pixels.
- **The whole-map view could not be compared.** `t4-map.png` and `t4c-map.png` both caught the map still turning in, while `t3b-map.png` caught it flat. The switch is timed by frames, and with SwiftShader drawing there are only a handful of frames in 30 s. A frame-timing script (`frames-map2.mjs`, one run per build) found:
  - T3: 7 frames in the 40 s after M, then one gap of 169 s.
  - T4c: 8 frames in the 40 s, then 4 frames in the next 60 s, with gaps of 13–30 s.
  - At the end the map was half (T3) and two thirds (T4c) turned in.
  So which state a shot catches is luck. Nothing here says the new shader draws worse or better; that needs a GPU. In the first T4 build the array's first clear also fell at map open (`uploadMax` 8 s in that drawn run). That is why the final build makes the array only when the map is first asked for, and why the clear is listed under Left open.

**Checks:**

- `npm run -s typecheck` is clean.
- ESLint is clean on the changed files.
- `npx vitest run --project unit src/render/tiles/image-tiles.test.ts src/render/worldmap.test.ts src/render/worldmap-near.test.ts`: 26 tests pass, 12 of them new. They cover the pyramid, the depth choice, the wanted set and its budget, the indirection with parent-until-four-children and 300 random no-hole trials, the LRU layers, mips and halving, and the host: root first, finest tiles byte for byte the map's, in-flight cap, edits repaint only their tiles, a dropped tile is sent again.
- Free build unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` gives `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, and `npm test -- tools/free-graph.test.ts` passes (2 tests).

**Raw data** in the scratch folder `$S/tiles/t4/`: `cmp-t3b-mz-{a,b}.json`, `cmp-t4b-mz-{a,b}.json`, `cmp-t4c-mz-{a,b}.json`, `cmp-t3b-{a,b}.json`, `cmp-t4b-{a,b}.json`, `smoke-mz.json` (the first T4 build). Screenshots and masks are in `$S/tiles/shots-t4/`. `$S` is `/tmp/claude-1000/-home-xiaoyu-dev-littlew-handoff-5YU59hyu-littlew/b66f15fd-da9d-4df5-8b67-52780139904d/scratchpad`.

## Left open

- **The worker paints the whole chart once after the loader** (about 15 s of one core here), as before, and repaints after edits. This competes with the 4 tile workers on an 8-core machine. If startup or fly needs that core, background painting can wait until the map is first asked for. The wanted tiles would then show quick stand-ins for longer.
- **The array's first clear.** On SwiftShader it takes 2 ms to 8 s, depending on what else the GPU process is doing (`--nodraw`: 2–17 ms in the final runs, 4.2 s once; drawn: 8 s once). It now happens at the first map or helm chart, not at the page's start. On a real card it should be negligible; check it on the reference machine, along with the new shader's cost (`textureGrad` on an array with anisotropy 4), which `--nodraw` cannot measure.
- **Quick stand-ins alias** (one sample a pixel) until their children are painted. This is visible as sparkly trees on coarse tiles in the first seconds after the map opens far out.
- **2× screens get depth 3 at the whole-chart zoom** (2 pixels a column, not 4): slightly softer than before at that zoom only.
- **Image tiles in the 3D view (levels 5–6) are not built** (see Alternatives). The far 3D view's root is still the 16 vector blocks.
- **The vertex-pool uploads of 20–29 MB in one frame** are still in every scenario (05 §3, item 2). That is the next upload spike, for unit 5's audit or the arena work.
- **The fly-view grey hole from T3 is not addressed here.**
- **Map seams at tile edges:** each tile's mips clamp at its own edge. At heavy minification (finest tiles held, view zoomed far out) an edge could show as a faint line. None was seen; not looked for specifically.
- **No base-against-base pair of the 3D shots was taken under the same load.** The masks show only animated things and the UI.

## Status

closed — commit hash in the index line (this file is committed in the closing commit).
