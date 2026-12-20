# 4 · Ideas from industry and research

18 December 2026 · `perf/littlew-startup` · literature review only, nothing here was measured on Little City.

**Purpose.** A catalogue of startup and streaming techniques from game studios, browser vendors and papers, mapped onto this code, so optimisation rounds can pick targets. Each entry names a source, a place in the code, an expected effect and a risk. The expected gains are estimates from the stage timings in [PLAN.md](PLAN.md) and [README.md](README.md) (cold survey on an reference machine: modules ~110 ms, world ~1,050 ms with the near worker ~890 ms, shaders ~320 ms, first mesh ~170 ms, loader ~2,400 ms, ~700–850 ms unattributed). **Profiling (Phase 0C) outranks this list.** Where the profile disagrees, follow the profile.

Source notes: "opened" means the page was read for this review. "Search" means only the search result's summary was seen. "Unverified" marks a claim that could not be checked against a primary source.

## Startup: ranked top ten (time to first action)

### 1. Compile shaders and create the GPU context while the near world is generated

- **What.** Ask the driver for every program the first frame needs, then poll for completion without blocking. Issue every `compileShader` and `linkProgram` before querying any status; with `KHR_parallel_shader_compile`, poll `COMPLETION_STATUS_KHR` once a frame. Unreal's PSO precaching takes the same approach: compile in the background as soon as content is known and build the loading screen around those requests.
- **Sources.** Khronos registry, KHR_parallel_shader_compile (opened). MDN, WebGL best practices: "many browsers can compile and link in parallel on background threads" (opened). Epic, PSO precaching for Unreal Engine (search).
- **In Little City.** `src/app/main.ts:176` awaits `L.bootLights(...)` before `createTownView` (`main.ts:246`). The compile itself is in `src/render/index.ts:2185–2192` (`compile(surfaceMaterial, …)`, then the composite in a microtask), and `shadersReady` already polls on the packed path. Change the order: start `bootLights` without awaiting it, create the view and submit the compiles, then await the world. `setTown` needs the world; the shaders do not.
- **Expected effect.** Hides most of the ~320 ms `lc:shaders` plus context creation behind the ~890 ms worker on cold starts. About 250–350 ms off cold time to first action. Less on warm starts, where the world wait is shorter.
- **Note on program binaries.** WebGL exposes no program binary API. Chrome keeps its own GPU program disk cache keyed by the program (Chromium `gpu_persistent_cache.cc`, `memory_program_cache.cc`, search). Keep shader sources and defines byte-identical across loads (no per-session numbers in the defines) so repeat visits hit it. Whether the cache survives restarts on every driver is unverified; a 2020 Chromium graphics-dev thread reports it failing on one Intel driver.
- **Cost and risk.** Moderate. `createTownView` reads `lightsBoot?.fresh` for `closeStart`; that flag would have to come from the URL or from a promise. Firefox lacks the extension, and the main thread still blocks there, so keep the fence path. This is PLAN item 1D. **Phase: startup now.**

### 2. Lay the whole chart in the worker and send it back as transferable buffers

- **What.** Do all of the world's generation off the main thread and return flat typed arrays (zero-copy transfer) rather than structured-cloned object graphs. Minecraft Java runs world generation on a background thread pool, and Sodium gives chunk meshing its own worker threads.
- **Sources.** Chrome Developers, "Transferable objects: lightning fast" (search). Surma, "Is postMessage slow?" (opened): payloads up to about 100 KiB fit a 100 ms budget; transferring an `ArrayBuffer` takes about the same time at any size; deserialisation blocks the receiving thread. Mojang, Caves & Cliffs Part II changelog: "various background tasks including worldgen are executed on a background thread pool" (search). CaffeineMC/sodium release notes on chunk-builder thread counts (search).
- **In Little City.** `src/app/near.worker.ts` returns only the 256² near sea. `onChart` (`src/world/big/empire-world.ts:423`) then runs on the main thread. It allocates two 1024² arrays, copies the geography, runs `stampWonders`, `stampPlaces` and `stampTowers`, and adds every island tree to the `blocks` Map. It is the leading suspect for part of the unattributed 700–850 ms. Move `onChart` into the worker (the worker already has the geography inputs, or can receive them). Return height and material as transfers, and blocks as packed `Int32Array` columns rather than a `Map`.
- **Expected effect.** If 0C confirms that `onChart` and the Map clone cost 150–400 ms on the main thread, that time leaves the critical path or the main thread. Unverified until 0C instruments `onChart`.
- **Cost and risk.** Moderate. The world's `Map` shape is used everywhere, so rebuild the `Map` on the main thread from the packed arrays (one tight loop, cheaper than a structured clone of a Map), or keep it lazily packed. Determinism: the worker must produce the same `nextSeq` numbering; `src/world/big/near-keep.test.ts` already compares cached and fresh worlds and can be extended. **Phase: startup now.**

### 3. Start the near-world worker at the first line of the page, not after the content batches

- **What.** Start the slowest independent job as early as possible, and fetch its code alongside the page. Figma's file loading sends a hint as soon as a page load begins so the server starts decoding before the WebSocket connects, which saved 300–500 ms at p75.
- **Sources.** Figma, "Speeding up file load times, one page at a time" (opened). web.dev, "Preload modules" (`rel=modulepreload` fetches, parses and compiles a module ahead of use; search).
- **In Little City.** `bootLights` (`src/app/lights.ts:141`) starts `geographySoon()` early but awaits `loadContentRules/Shows/Lines` before it calls `made(...)`, which spawns the near worker via `nearInWorker` (`src/app/near-soon.ts`). The worker also waits for the dynamic `import('./lights-main')` in `main.ts:171`. The seed is known from the URL (or from `Date.now()`), so the worker can be spawned from the top of `main.ts`, or from a tiny inline module in `index.html`, before `lights-main` loads. The `offload` callback of `generateEmpireWorldSoon` can then return that already-running promise. Add a `modulepreload` (or Vite's worker preload) for the worker chunk.
- **Expected effect.** Overlaps `lc:modules` (~110 ms) and the content-batch fetch and evaluation with generation. About 100–250 ms off cold time to first action. Nothing on a near-cache hit.
- **Cost and risk.** Low to moderate. Do not spawn it when `seed` is absent and a saved empire exists (check the shelf first, or let the worker be cancelled). Respect the `?ready=` path, which skips it. **Phase: startup now.**

### 4. Key the generated-world caches on the generator, not the build, and bake data that is the same for every seed

- **What.** Cook seed-independent data offline and ship it, and keep generated data in a cache that survives unrelated releases. Large streamed worlds rely on precomputed tile hierarchies (Cesium 3D Tiles) and a local rolling cache (Flight Simulator 2024 keeps streamed content "in a rolling cache on the hardware").
- **Sources.** CesiumGS 3d-tiles specification (search). PC Gamer interview on Microsoft Flight Simulator 2024 cloud streaming (search, secondary). V8, "Code caching for JavaScript developers", on why stable URLs matter (opened).
- **In Little City.** `src/app/near-keep.ts:buildName` keys the near cache by the hashed entry script, so **every deploy throws away every player's cached near world** and the next visit pays the full cold ~890 ms worker. Key it on a hash of the generator's own modules instead: a Vite plugin or `import.meta.glob` of `src/world/big/**` and `src/life/lights/towns/grow*`, hashed at build time. The geography (`src/world/big/geography/soon.ts`: "the same on every seed", 180 ms in a worker each load) can be generated at build time and shipped as a compressed static asset (`Uint8Array`s plus a tree list), or cached in IndexedDB under the same generator key.
- **Expected effect.** Turns the post-deploy visits of returning players from cold (~2.4–2.75 s) to warm (~1.86–2.06 s) for the world stage: up to ~500 ms for those visits. Baking geography saves a worker start and 180 ms of CPU on every load. It is on the critical path only when it finishes after the near world (it is awaited at `empire-world.ts:338`).
- **Cost and risk.** Low. A wrong generator hash would serve a stale world; keep the `keptNear` shape check and add a generator-version field. A baked asset adds a download: measure its compressed size against the 1 MB budget. **Phase: startup now.**

### 5. Draw the first frame's far world from one cheap layer, then refine near-first

- **What.** Hierarchical LOD with replacement refinement. Draw a coarse parent first and replace it with children only where screen-space error demands, nearest first. Ulrich's chunked LOD refines precomputed chunks of a quadtree rather than individual triangles. 3D Tiles selects tiles by geometric error projected to screen-space error.
- **Sources.** Ulrich, "Rendering Massive Terrains using Chunked Level of Detail Control", SIGGRAPH 2002 course notes (search). 3D Tiles specification, geometric error and REPLACE/ADD refinement (search). Figma's dynamic page loading (load the page in view and its dependencies; defer the rest), with 33% faster loads for the slowest files (opened).
- **In Little City.** The far world is built per chunk by `syncFar` (`src/render/index.ts:1476`), which calls `silhouetteOf` and `farTerrain` (`src/render/stream.ts:126`, `:203`) for up to 4,096 chunks on the 1024 chart. Slice 2A notes that "the renderer still generates the far silhouette of the world". If 0C shows the first `setTown` (or the frames before the loader) building many far chunks synchronously, give it a budget. Build the silhouettes in the camera frustum within one chunk ring first and let the rest arrive through `farDue` in the frame's spare time (the mechanism exists). Meanwhile the flat chart texture (`worldmap.ts`, already painted in a worker) stands in at the horizon.
- **Expected effect.** Unknown until 0C. If far silhouettes account for most of the unattributed time, roughly 100–400 ms. If they are already deferred, nothing.
- **Cost and risk.** Moderate. Visible pop-in at the horizon during the first second. The survey view looks at the whole chart, so "near-first" there means "inside the frustum, coarse first". **Phase: startup now (only if 0C attributes time here); the general design belongs to the tiles work.**

### 6. Break up the 500–600 ms task with deadline-based yields

- **What.** Inside long loops, check a deadline (about 50 ms, less for input-critical phases) and `await scheduler.yield()`. Its continuation runs ahead of other queued tasks, unlike `setTimeout`. Fall back to `setTimeout`/`MessageChannel` where it is missing (Safari).
- **Sources.** web.dev, "Optimize long tasks" (search). Chrome for Developers, "Use scheduler.yield() to break up long tasks" (search): Chrome/Edge 129+, Firefox 142+, Safari not supported.
- **In Little City.** `src/startup.ts:yieldStartup` and the two yields in `main.ts` (lines 178 and 836) split the boot only at stage boundaries, and `yieldStartup` is a `setTimeout(0)`, which queues behind other tasks; use `scheduler.yield()` where present. The remaining 500–600 ms task has to be found by 0C (candidates: `onChart`, first `setTown` packing in `src/render/packed.ts`, far silhouette fill). Make whichever loop it is resumable and yield on a deadline.
- **Expected effect.** Little change to total time to first action (a yield costs about a frame). It removes the 500–600 ms freeze, keeps the loader animating, and lets input queue in time. It is a prerequisite for item 7.
- **Cost and risk.** Low to moderate. Code that assumes one synchronous pass, for example sequence numbers or a half-built `byChunk`, must not be observed mid-way. **Phase: startup now (PLAN 1E).**

### 7. Dismiss the loader when input works, not when the frame is submitted

- **What.** Gate "ready" on the systems that answer the first action, and make the loading screen wait for real work, not for a timer or a proxy. Unreal's documentation recommends "setting up your initial loading screen with PSO Precache requests in mind".
- **Sources.** Epic, PSO precaching (search). web.dev, long tasks (why a ready-looking page ignores input during a long task; search).
- **In Little City.** `main.ts:1413–1418` dismisses the loader when `loaderDue && view.started?.() !== false`. The first action lands 200–470 ms later (cold home: loader 2,493 ms, action 2,968 ms). Either delay `dismissLoader` until the input path (`src/ui/fly.ts`, the build tool) has run one frame after `startup('mesh')`, or make those handlers live before the first `setTown` and queue the action.
- **Expected effect.** No real time saved. The perceived gap closes to under 100 ms (PLAN 1F), and the click no longer appears to be ignored.
- **Cost and risk.** Low. Do not count it as a startup win in the benchmark: it can only make `loader` later. **Phase: startup now.**

### 8. Split the bundle by what the first view needs, and split stable code from code that changes

- **What.** Ship only what the first action needs and load the rest after it. Keep rarely changing libraries in their own long-lived chunk so a deploy does not invalidate their compiled code. V8: "changes to any part of the script invalidate the cache for the entire script". Chunks under 1 KiB of source are never code-cached.
- **Sources.** V8, "Code caching for JavaScript developers" (opened). Figma, dynamic page loading (opened). web.dev, "Preload modules" (search).
- **In Little City.** `vite.config.ts` `rollupOptions` already groups small shared modules (slice 1B). Next steps: a size report by module (PLAN 1G); `three` and other vendor code in a separate named chunk; systems the first frame does not touch (music, opening film, Empire scenarios, debug panel, helm chart `chart-window.ts`) behind dynamic imports after `startup('input')`. The 1.86 MB gzip is mostly game logic needed to construct an Empire (slice 1B), so expect modest cuts.
- **Expected effect.** Cold on the reference machine: maybe 50–150 ms less download, parse and compile. On phones and at `CPU=4` it is larger, roughly in proportion to the bytes removed. After a deploy, returning players keep the vendor code cache.
- **Cost and risk.** Low to moderate. Too many small chunks undoes slice 1B's request budget (≤ 50). **Phase: startup now (PLAN 1G).**

### 9. Let V8 cache compiled code: service-worker precache and compile hints for the entry chunk

- **What.** Chrome produces a code cache on the second load and uses it on the third. Scripts a service worker caches during its `install` event get a full, eagerly compiled code cache straight away. Chrome 136+ also honours a `//# allFunctionsCalledOnLoad` comment that compiles a whole file eagerly, off the main thread while it streams. V8 advises using it sparingly. V8 reports a 20–40% cut in parse and compile time from caching after top-level execution.
- **Sources.** V8, "Code caching for JavaScript developers" (opened). V8, "Improved code caching" (search). V8, "Explicit compile hints" and the blink-dev intent to ship (search).
- **In Little City.** No service worker today (none found in `index.html`). A minimal service worker that precaches the hashed startup chunks at `install`, plus the magic comment on the entry chunk and the Empire batch (a small Vite plugin prepends it), would cut compile time on every visit after the first.
- **Expected effect.** Warm and hot visits: perhaps 50–150 ms on the reference machine (the share of `lc:modules` and the batch evaluation spent compiling is unmeasured). Nothing on the very first visit, which the cold benchmark measures.
- **Cost and risk.** Moderate. A service worker brings update and staleness bugs and has to be tested on hosting. Compile hints on too much code cost memory and main-thread time. Measure with `chrome://tracing` `v8.compile` events as V8 describes. **Phase: startup, after 1–5.**

### 10. Store the cached near world as compressed flat buffers

- **What.** Store generated data in a compact binary form that deserialises in one pass, compressed with the browser's built-in `CompressionStream` (gzip, deflate-raw; Baseline since 2023).
- **Sources.** MDN, Compression Streams API (search). Surma, "Is postMessage slow?" (structured-clone cost grows with object-graph size; opened).
- **In Little City.** `near-keep.ts` stores the `EmpireWorld` (about 170 KB) through IndexedDB's structured clone, Maps included, and `keptNear` checks the shape. Pack it as one `ArrayBuffer` (height, material and packed blocks), optionally deflated. A worker could also inflate it off the main thread.
- **Expected effect.** Small: perhaps 10–60 ms on warm starts from a faster IDB read and deserialise. Compression saves disk, not time, at this size. Worth doing only together with item 2's packed format.
- **Cost and risk.** Low, but a new format version, and `near-keep.test.ts` must cover it. **Phase: startup, low priority.**

### Considered and dropped for startup

- **WebGL program binaries / PSO caches as in DirectX or Vulkan.** Not exposed in WebGL2. The only lever is stable shader source so Chrome's internal cache hits (item 1).
- **DirectStorage, GPU decompression, Xbox quick resume.** No browser equivalent.
- **Rendering in a worker with OffscreenCanvas.** web.dev shows that it keeps a canvas animating while the main thread is busy (search). Here the renderer (`three`, 3,457 lines of `src/render/index.ts`), the UI and input all share the main thread, so a port is very large. It moves work rather than removing it, and the startup cost is a critical-path chain, not jank. Its WebGL2 support in every target browser was not verified. Revisit only for the stutter work, if the frame census shows main-thread contention from UI.
- **SharedArrayBuffer between workers.** Needs COOP/COEP cross-origin isolation on the host (web.dev guide, search), which can break embeds and third-party resources. Transferables (item 2) give one-shot handoff at zero copy, which is all startup needs.
- **Porting generation to WebAssembly.** Figma's 3× was a C++ engine moving from asm.js to wasm (opened, search), not JS to wasm. The generator here is JIT-compiled JavaScript. A port is a rewrite with uncertain gain and adds a wasm download. Revisit only if a worker-side profile shows the generator CPU-bound in a tight numeric kernel.
- **Fibre job systems (Naughty Dog GDC 2015, Frostbite SIGGRAPH 2009 job graphs; search).** The browser has no fibres or shared-memory job threads without cross-origin isolation. The applicable idea (independent jobs with explicit inputs and outputs, started early) is items 1–3.
- **Greedy meshing (Lysenko, 0fps, search).** Already done. `farTerrain` merges tops into rectangles and sides into runs (`stream.ts:196–203` comment), and `silhouetteOf` merges a structure's column into one box.

## Stutter and tiles (Phase 2, later)

Ranked by fit to Phase 2F (quadtree vector and image tiles with RDP) and 2E (the minimum). None of these change startup.

1. **Screen-space-error quadtree (HLOD) for the zoomed-out view.** Store a geometric error per tile and refine while the projected error exceeds about a pixel. Use replacement refinement and keep the parent drawn until all its children are ready. Sources: 3D Tiles specification (search); Ulrich chunked LOD (search). Mapping: generalise `streamPlan` (`src/render/stream.ts:80`), which already uses `focalPixels` and enter/exit hysteresis, from two levels (full vs silhouette) to a quadtree over the 1024 chart. 2C's projected-size rule is the leaf case. Effect: bounded draw calls and triangles at any zoom, the core of the 25 ms frame target. Cost: high (new tile store, pool layout in `src/render/pool.ts`).
2. **RDP per level for coast and shelf outlines, with a tolerance tied to the tile's pixel size.** Tippecanoe applies Douglas–Peucker "to the resolution of the tile" at every zoom. Mapshaper suggests DP with a resolution parameter to remove the most vertices without visible change, and Visvalingam's effective-area method for nicer coastlines. Watch for invalid polygons after simplification (Mapbox vector tile spec). Sources: tippecanoe README, Mapbox Vector Tile spec, mapshaper simplification guide, Visvalingam & Whyatt (all search). Mapping: coastlines from `terrain.height` on the chart (`src/render/worldmap.ts:coverOf`, `chartWater`). Tolerance about 0.5 px at the level's deepest zoom. Precompute per level in a worker, once per chart (the shelf "never changes in a play", `render/index.ts:1009`). Cost: moderate.
3. **Image tiles and a clipmap-style pyramid at the farthest levels.** Geometry clipmaps keep nested regular grids centred on the viewer and refill them incrementally as it moves, which keeps frame rates steady because tessellation does not depend on terrain roughness. Sources: Losasso & Hoppe, SIGGRAPH 2004 (search); Asirvatham & Hoppe, GPU Gems 2 ch. 2 (search). Mapping: `worldmap-pass.ts` already paints the 4096 chart texture in a worker. Split it into a mip pyramid of tiles updated by rows (`CHART` painting budget, `render/index.ts:110`) instead of a whole repaint. Full virtual texturing (Barrett, SVT GDC 2008; id MegaTexture; search) needs an indirection texture and feedback pass. It is feasible in WebGL2 without sparse textures, but it is overkill for a 1024 chart, so keep it in reserve. Cost: moderate.
4. **Silhouette and terrain meshing in a worker pool, uploads budgeted on the main thread.** Minecraft and Sodium both mesh chunks on worker threads and keep the render thread to uploads (Sodium: thread count option, "always defer chunk updates for improved frame times"; search). Mapping: `silhouetteOf` and `farTerrain` (`stream.ts:126`, `:203`) are pure functions of structures and terrain, so they can run in 1–2 workers returning `MeshData` buffers as transfers. `syncFar` then only does `pool.put` within the `STREAM_MS = 4` budget. Cost: moderate; terrain must be shared or sent once per change.
5. **No synchronous GPU queries or readbacks in the frame.** MDN lists `getError`, `getParameter`, `checkFramebufferStatus`, `readPixels` to the CPU and `getBufferSubData` as stalls. It also recommends `texStorage` with `texSubImage`, and uploads before drawing or between pipelines (opened). Mapping: audit `src/render/` (the helm chart already reads back behind a fence, `chart-window.ts`, `render/index.ts:2674`). Part of 2E. Cost: low.
6. **Allocation discipline in streaming.** Unity's incremental GC spreads collection across 3 ms slices, but its Web platform does not support incremental GC (search). Browsers do not let the page control GC either. The applicable lesson is to allocate less per frame: reuse `MeshBuilder` buffers and typed arrays in `syncFar` and `pool.put` rather than creating new ones per chunk. Measure with the frame census (2D) for GC pauses before acting. Cost: low to moderate.
7. **GPU placement for far trees and decoration (Guerrilla).** Horizon Zero Dawn places 100,000+ objects with density maps evaluated on the GPU, at about 250 µs average GPU time (Guerrilla GDC 2017 slides; search). Mapping: island trees are currently `blocks` Map entries (`onChart`). Far ones could become an instanced draw driven by a density or mask texture, removing them from silhouettes and from the startup Map. Cost: high, and it interacts with save data. A later idea, not for 2F.
8. **Progressive meshes and geomorphs (Hoppe 1996) for popping between levels.** Mentioned for completeness. Continuous LOD per mesh is heavier than tile replacement. If pops show at level changes, a short cross-fade between parent and children tiles is cheaper. Cost: moderate. Low priority.

## Sources

Opened and read for this review:

- Khronos, KHR_parallel_shader_compile: https://registry.khronos.org/webgl/extensions/KHR_parallel_shader_compile
- MDN, WebGL best practices: https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices
- V8, Code caching for JavaScript developers: https://v8.dev/blog/code-caching-for-devs
- Figma, Speeding up file load times, one page at a time: https://www.figma.com/blog/speeding-up-file-load-times-one-page-at-a-time/
- Surma, Is postMessage slow?: https://surma.dev/things/is-postmessage-slow/

Seen through search results only (the title and summary appeared clearly; the full text was not read):

- MDN, KHR_parallel_shader_compile: https://developer.mozilla.org/docs/Web/API/KHR_parallel_shader_compile
- Epic, PSO precaching for Unreal Engine: https://dev.epicgames.com/documentation/en-us/unreal-engine/pso-precaching-for-unreal-engine
- V8, Improved code caching: https://v8.dev/blog/improved-code-caching
- V8, Explicit compile hints: https://v8.dev/blog/explicit-compile-hints · blink-dev intent to ship: https://groups.google.com/a/chromium.org/g/blink-dev/c/uNUWZ14SYJI
- web.dev, Optimize long tasks: https://web.dev/articles/optimize-long-tasks
- Chrome for Developers, Use scheduler.yield(): https://developer.chrome.com/blog/use-scheduler-yield
- web.dev, Preload modules: https://web.dev/articles/modulepreload
- web.dev, OffscreenCanvas: https://web.dev/articles/offscreen-canvas
- web.dev, Cross-origin isolation guide: https://web.dev/articles/cross-origin-isolation-guide
- Chrome for Developers, Transferable objects: https://developer.chrome.com/blog/transferable-objects-lightning-fast
- MDN, Compression Streams API: https://developer.mozilla.org/en-US/docs/Web/API/Compression_Streams_API
- Chromium source, GPU persistent cache: https://chromium.googlesource.com/chromium/src/+/main/gpu/command_buffer/service/gpu_persistent_cache.cc · graphics-dev thread on shader caching: https://groups.google.com/a/chromium.org/g/graphics-dev/c/a-dIhkhKwl0
- Figma, WebAssembly cut Figma's load time by 3x: https://www.figma.com/blog/webassembly-cut-figmas-load-time-by-3x/
- Mojang, Caves & Cliffs Part II (background thread pool for worldgen): https://minecraft.net/article/caves---cliffs--part-ii-out-today-java
- CaffeineMC, Sodium: https://github.com/CaffeineMC/sodium (thread-count and deferred-update notes from release notes in search results)
- Lysenko, Meshing in a Minecraft game: https://0fps.net/2012/06/30/meshing-in-a-minecraft-game/
- Guerrilla, GPU-based procedural placement in Horizon Zero Dawn (GDC 2017): https://www.guerrilla-games.com/read/gpu-based-procedural-placement-in-horizon-zero-dawn · slides: https://www.guerrilla-games.com/media/News/Files/GDC2017_VanMuijden_GPUBasedProceduralPlacementInHorizonZeroDawn.pdf
- Naughty Dog, Parallelizing the Naughty Dog engine using fibers (GDC 2015): https://gdcvault.com/play/1022186/
- DICE, Parallel graphics in Frostbite (SIGGRAPH 2009): https://www.slideshare.net/slideshow/parallel-graphics-in-frostbite-current-future-siggraph-2009-1860503/1860503 · FrameGraph: https://www.slideshare.net/DICEStudio/framegraph-extensible-rendering-architecture-in-frostbite
- Ulrich, Rendering massive terrains using chunked LOD (SIGGRAPH 2002 course notes; copy): https://masters.donntu.ru/2011/fknt/liseenko/library/article1.htm
- Losasso & Hoppe, Geometry clipmaps: https://hhoppe.com/proj/geomclipmap/ · Asirvatham & Hoppe, GPU Gems 2 ch. 2: https://developer.nvidia.com/gpugems/gpugems2/part-i-geometric-complexity/chapter-2-terrain-rendering-using-gpu-based-geometry
- Hoppe, Progressive meshes: https://www.hhoppe.com/proj/pm/
- CesiumGS, 3D Tiles specification: https://github.com/CesiumGS/3d-tiles/blob/main/specification/README.adoc
- Mapbox, tippecanoe: https://github.com/mapbox/tippecanoe/ · Vector tile specification: https://docs.mapbox.com/vector-tiles/specification/
- Mapshaper, simplification guide: https://mapshaper.org/docs/guides/simplification.html.md · Visvalingam & Whyatt: https://hull-repository.worktribe.com/OutputFile/376364
- Barrett, Sparse virtual textures: https://silverspaceship.com/src/svt · van Waveren et al., Virtual texturing in software and hardware (SIGGRAPH 2012): https://history.siggraph.org/?p=57871
- Unity, Incremental garbage collection: https://docs.unity.com/en-us/engine/current/manual/analysis/performance-memory/managed-memory/incremental-garbage-collection
- PC Gamer, Flight Simulator 2024 cloud streaming (secondary, interview): https://www.pcgamer.com/hardware/we-have-2500000-gb-of-aerial-data-so-we-stream-thatwhy-the-cloud-is-the-future-of-microsoft-flight-simulator-and-likely-many-more-games-to-come/
- Blizzard, Overwatch gameplay architecture and netcode (GDC 2017): https://www.gdcvault.com/play/1024001/ (ECS; not mapped, no startup or streaming content relevant here)

Not found or not verified (do not cite as evidence): a primary Mojang or Bedrock source on chunk-meshing threads; Insomniac's Spider-Man streaming details (only the GDC 2019 session listing, https://gdcvault.com/play/1026496); Asobo or Microsoft primary engineering material on Flight Simulator's tile format; EA SEED, Ubisoft, Diablo IV and WoW loading talks; Google Earth's WebGL tile streaming internals (only the web.dev case study title, https://web.dev/case-studies/earth-webassembly); Firefox support status for `KHR_parallel_shader_compile` today; OffscreenCanvas WebGL2 support in Safari.
