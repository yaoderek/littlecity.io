# Little City · Performance plan (revised 18 December 2026)

Review of the six startup slices on `perf/littlew-startup` (1A–1C, 2A–2C, see [README](README.md)) and the plan from here.

## Where we are

Three commits on top of `d44bc8e`. All six slices target **time to first action** (W moves the flight camera, or the first house raises the block count) with `opening=0`.

| Path (median, headless Chrome) | Before | After | 2 s goal |
|---|---|---|---|
| Survey, cold | 3,778 ms | 2,449 ms | missed |
| Survey, warm | 2,680 ms | 1,862 ms | met |
| Home, cold | 3,914 ms | 2,751 ms | missed |
| Home, warm | 2,926 ms | 2,059 ms | missed (just over) |

- **What landed:** startup JS requests 591 → 46; the longest blocking task about 1.3 s → 0.5–0.6 s; synchronous chunk builds 31 → 0 in survey; near-island generation in a worker; flight detail scaled by projected size.
- **What's open:** compressed JS is 1.86 MB against a 1 MB goal, and decoded JS grew; cold starts miss 2 s; no phone or slow-laptop measurements.
- **Uncommitted:** `tools/startup.mjs` (Chromium on Linux, `GOAL_MS` gate, GPU and browser logging) and `tools/overnight.sh` (build, benchmark, tests).

## Feedback

1. **This branch does not address Derek's two complaints.** Platform 31 (top priority) is stutter during play: a frame census, the common-sense minimum, and tiled LOD for the zoomed-out view. Home 16 is the opening crashing and being slow. This branch speeds up loading with the opening turned off. The work is worth keeping, but it should ship as its own piece, not as an answer to either order.
2. **The worker doesn't save time yet.** `src/app/main.ts:176` waits for `bootLights` to finish before anything else starts; shaders and the first mesh come after it. The worker's ~890 ms keeps the main thread free but stays on the critical path. The cold−warm gap in `lc:world` (~1,050 vs ~520 ms) is almost exactly the generation cost. The real win is compiling shaders and creating the GPU context *while* the worker runs.
3. **About 700–850 ms is unaccounted for.** Cold survey: modules (~110) + world (~1,050) + shaders (~320) + mesh (~170) ≈ 1,650 ms, but the loader dismisses at ~2,400 ms. Profile this before any further optimisation.
4. **The benchmark evidence is weak.** Runs overlapped the unit suite on the same machine. `after.jsonl` predates the timing fixes, so its stage numbers don't mean what 1A now says. A fast machine with a real GPU is the best case. On Linux, headless Chromium will probably render on the CPU (SwiftShader), which inflates the shader and upload numbers. Check the logged `gpu` field before trusting overnight numbers.
5. **The test suite's starting state is unknown.** The full unit run reported Empire scenario, combat and translation failures, and nobody knows whether they predate this branch. This blocks merging.
6. **The home loader goes away 200–470 ms before a click lands** (cold home: loader 2,493, action 2,968). The player sees a ready screen that doesn't respond yet.
7. **Smaller points:** a broken worker can cost 20 s plus a second generation; the `stages` export keeps only the last entry for repeated names; `overnight.sh` writes results to `$HOME` by default.

## Revised plan

### Phase 0 · Trust the numbers (merge gate)

- **0A · Clean baseline.** Run the full unit suite on `d44bc8e` (the base) and on this branch with nothing else running, and diff the failures. Fix every new failure or explain it in writing.
- **0B · Clean benchmark.** Commit the `startup.mjs` and `overnight.sh` changes. Rerun before and after with the corrected timers on a quiet machine, plus a `CPU=4` run. Record the GPU string and flag software rendering. Replace `before.jsonl` and `after.jsonl` and update the README numbers.
- **0C · Close the gap.** Add `lc:` marks to the rest of the boot (chart, silhouette or far world, preparation for the first `setTown`, the period between yields) until the stages explain the time to loader dismissal within about 50 ms. Record the breakdown in `docs/performance/00c-startup-breakdown.md`.

### Phase 1 · Finish startup (ship this branch)

- **1D · Overlap boot work.** Create the GPU context, start shader compilation (with `KHR_parallel_shader_compile` where available) and load the remaining imports while the near-world worker runs; wait only where the data is needed. Target: hide most of the ~320 ms shader time.
- **1E · Split the biggest stall.** Split, defer or move to a worker whatever 0C finds behind the largest pre-loader task. Target: no task over 200 ms before the loader goes.
- **1F · Honest loader.** Dismiss the loader only once input actually lands, or make input work as soon as it goes. Target: the gap between `loader` and `action` under 100 ms on both paths.
- **1G · Bundle size.** Produce a size report by module and cut toward 1 MB gzip (unused code, duplicated dependencies, lazily loaded systems the first view doesn't need).
- **Exit:** median cold time to first action under 2 s on the reference machine and under about 3.5 s at `CPU=4`; test suite no worse than the base; Free build digest unchanged (`node tools/digest.mjs | grep -v '^empire\.' | shasum` → `78d81893…`); `tools/free-graph.test.ts` passes; no visible change at first frame. Then merge.

### Phase 2 · Platform 31, steady-state stutter (Derek's top priority)

- **2D · Frame census.** `tools/frame-census.mjs` covering idle at home, building at home, sailing, the zoomed-out map and fly mode. Measure only.
- **2E · The minimum.** One slice per category: systems off screen sleep, DOM and canvas updated only on change, invisible passes skipped, timers cleared. Rerun the census after each slice.
- **2F · Tiled LOD for the global view.** A quadtree tile cache with RDP-simplified vector tiles per level and image tiles at the farthest levels, building on 2C's stream plan. Target: no frame over 25 ms while zooming or panning.

### Phase 3 · Home 16, the opening

- **3A** · Measure the film at ×1 and ×2: GPU time per frame, peak memory, a 256 MB heap cap.
- **3B** · Defer world building the film doesn't show, reusing the Phase 1 ordering work.
- **3C** · Drop to cheaper rain, foam and resolution after a second of frames over 33 ms.

## Status (18 December 2026, evening)

- **Startup** runs as a recursive loop on `perf/littlew-startup`, not shrunk to 1D and 1F: each round profiles, fixes the biggest cost before first action, re-measures, and keeps the change only if it helps. It continues until the startup goal is met, two rounds in a row gain under 3%, or the remaining gap is shown to be software-rendering cost. The full test-suite baseline (0A) was dropped on this VM (Empire scene tests take 20–80 min each); checks are typecheck, nearby tests, the `tools/startup.mjs` browser check and the Free digest.
- **Phase 2F, quadtree tiles,** runs in parallel on `perf/littlew-tiles` (worktree `wt-tiles`): design and baseline (`tools/frame-stutter.mjs`), then T1 quadtree core, T2 worker-pool meshing, T3 RDP vector tiles, T4 image tiles, T5 GC audit. It will be rebased onto `perf/littlew-startup`.
- **Phase 2D/2E outside the renderer** (census and sleeping systems, HUD and timers) can run in parallel later; the render-pass half waits for the tiles.
- Every slice records its decisions, trade-offs and benchmarks in its own file under `docs/performance/slices/` before the next slice starts.

## Status (19 December 2026)

**The startup goal is not met.** The loop stopped after one round, because the remaining gap on this VM is software-rendering cost. Results are in the [README results table](README.md#results-table-19-december-2026) and the round index is [03-iterations.md](03-iterations.md).

- **What round 1 fixed** ([record](slices/startup-r1-geography-wait.md), `2c80b6e`): the page waits for the chart-geography worker instead of giving up after 4 s and redoing about 6 s of geography on the main thread.
  - On the VM, `lc:world` fell by 4–5 s cold and about 3 s warm. At `CPU=4` it fell by 11–15 s.
  - Loader dismissal is earlier on every path.
  - `action` improved on five of eight paths. The other three came out 5–19 s worse, which is about one 14 s frame, from one or two runs each.
  - This bug also triggers on any device whose geography worker needs more than 4 s, such as slow phones. On the reference machine the worker finishes inside 4 s, so no gain is claimed there.
- **Why the goal is out of reach on this VM.** Headless Chromium renders with SwiftShader, so more than two-thirds of the time to first action is software rendering:
  - shader JIT: about 90 s of CPU, plus about 13 s blocked in `GetProgramiv` in the first frame;
  - about 14 s per frame, including about 10.8 s for the town pass;
  - canvas readback in each commit.

  As a result the loader-to-action gap is about 90–150 s of frames, not input handling. The VM is also about 10× slower than the reference machine at allocation-heavy JS, because page faults are slow.
- **Goal status:**
  - Requests: met (46).
  - Cold survey and home ≤ 2 s: missed, about 150–167 s on the VM against 3.8–3.9 s for the reference base.
  - `CPU=4` ≤ 3.5 s: missed.
  - Loader gap < 100 ms: missed. On the VM the gap is render-bound. On the reference base, home's gap was 213 ms.
- **The 2 s figure must be re-checked on a machine with a real GPU.** Run `RUNS=5 node tools/startup.mjs` and `CPU=4 RUNS=5 node tools/startup.mjs` on the reference machine at `2c80b6e`. The last reference-machine numbers (2,449 survey cold, 2,751 home cold) predate round 1.
- **What's left, in order:**
  1. Measure on the reference machine. If the goal is still missed, retest the early-view and shader-overlap idea there with `KHR_parallel_shader_compile` (1D). The diff is described in the round 1 record. It was slower on SwiftShader because compile threads competed with the worker.
  2. Cut allocations in the near-world worker, `lc:mesh` and the roughly 2 s of world deserialisation plus `onChart` after the worker returns. Let the worker write the near cache to IndexedDB itself instead of a main-thread `structuredClone`.
  3. Stop the geography and near-world workers contending with each other: start the geography worker after the near-world one, or merge them.
  4. Fix the honest loader (1F) and bundle size (1G, 1.86 MB gzip against 1 MB). Both are still open.
  5. On software rendering, the benchmark should compare `loader` and `lc:world`, or poll on a timer, because `action` is quantised by frame time.

## Ideas from industry and research

Ranked startup leads from [04-research.md](04-research.md). The gains are estimates, not measurements.

- **Compile shaders while the world is made (1D).** Create the view and submit compiles before awaiting `bootLights` (`src/app/main.ts:176`, `src/render/index.ts:2185`); poll `KHR_parallel_shader_compile`. About 250–350 ms cold.
- **Lay the whole chart in the worker.** Move `onChart` (`src/world/big/empire-world.ts:423`) into `src/app/near.worker.ts` and return packed buffers as transfers, not cloned Maps. The suspect for the unattributed time; 0C must confirm.
- **Start the near worker at page start.** Spawn it before `import('./lights-main')` and the content batches (`src/app/lights.ts:141`), and preload its chunk. About 100–250 ms cold.
- **Key the near cache on the generator, not the build; bake the geography.** `src/app/near-keep.ts:buildName` drops every cached world on each deploy; `src/world/big/geography/soon.ts` makes seed-independent data on every load.
- **Far silhouettes near-first, under a budget.** `syncFar` (`src/render/index.ts:1476`), only if 0C finds them in the first `setTown`.
- **Deadline yields (1E) and an honest loader (1F).** Use `scheduler.yield()` in place of `setTimeout(0)` (`src/startup.ts:23`); dismiss the loader when input works (`main.ts:1413`).
- **Bundle split and code cache (1G).** Separate the vendor chunk, defer systems the first view does not need, and consider a service-worker precache and compile hints for repeat visits.

**Optimisation rounds: read [04-research.md](04-research.md) before choosing a target, and prefer its ranked leads when the profile agrees.**
