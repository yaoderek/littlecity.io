# Startup round 1 · Wait for the geography worker

Startup loop, round 1 (19 December 2026), branch `perf/littlew-startup`. Written after the round from its commit (`2c80b6e`), the round's notes and the raw results.

## Problem

A Chrome trace of a cold survey start on the Linux VM showed a 6.4 s main-thread task on the critical path, right after the near-world worker returned. Its profile was the chart geography (`geography()`: warp field and noise) running on the page's main thread.

The cause was `src/world/big/geography/soon.ts`. It gave the geography worker 4 s (`WAIT_MS = 4000`). On this VM the worker needs about 6 s, so the page stopped it when it was almost done and redid the whole job on the main thread. Warm starts hit the same timeout. CPU throttling does not slow workers, so at `CPU=4` the main-thread redo took about 20 s.

The same trace profiled the machine as a whole:

- **Software rendering dominates.** About 90 s of CPU goes to ANGLE worker tasks (SwiftShader compiling shaders). About 13 s of the first frame is blocked in `GetProgramiv`, for 13 programs first used in that frame. Each frame spends 14–20 s in `Commit → GLES2::ReadPixels`, because software compositing reads the canvas back every frame. The town pass alone takes about 10.8 s a frame at quality 0. A frame takes about 14 s, so `action` lands 85–120 s after the loader. That gap is rendering time, not input handling.
- **Page faults are slow on this VM.** Each costs about 14 µs, and 2 million small allocations take 1.8 s in Node. As a result the near-world worker runs about 10× slower than on the reference machine (8–9 s against 0.9 s).

## Design decisions

- `src/world/big/geography/soon.ts:12`: `WAIT_MS` goes from 4,000 to 20,000, matching the near-world worker's stall guard. It now only catches a stalled worker. A slow worker is waited for instead of being redone on the main thread (the timer is at `soon.ts:32`). The same code runs on the same data, so the geography is identical. Only the thread it runs on changes.
- `tools/startup.mjs:24-25`: takes `TIMEOUT_MS` (default 30 s), because software-rendered starts take longer than 30 s.

## Alternatives and trade-offs

- **Create the Empire view while the near-world worker runs** (GL context and shader compiles, plus the first frames' fly and calm-storm twins, from `src/app/main.ts`). This was tried and reverted. In-frame compiles went away (`lc:upload` fell from about 10 s to 0.2–0.5 s). Even so, a cold A/B on this VM came out 6–10 s slower, for three reasons:
  - SwiftShader's compile threads slowed the near-world worker from 8 s to 15–21 s.
  - Software compositing's readback blocked the main thread for 5.5 s behind the queued compiles.
  - Creating the view waited on the GPU process.

  The diff is at `/tmp/claude-1000/-home-xiaoyu-dev-littlew-handoff-5YU59hyu-littlew/b66f15fd-da9d-4df5-8b67-52780139904d/scratchpad/early-view.diff`. That is scratch space and may be cleared. It should be retested on a real GPU with `KHR_parallel_shader_compile`.
- **Speed up the geography itself or bake it.** Not done this round. The redo was the waste, not the computation.
- **Cost.** A worker that really stalls now delays startup for up to 20 s before the main-thread fallback runs, instead of 4 s. That is the same trade-off as the near-world worker's guard.

## Benchmark results

- **Command:** `TIMEOUT_MS=… RUNS=2 node tools/startup.mjs` and `CPU=4 RUNS=1 …`. Seed 7, 1280 × 793, `opening=0`.
- **Machine:** Linux VMware VM, 8 cores, no GPU. Chromium 159.0.8154.6.
- **`gpu`:** `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`.
- **Software rendering:** every number below is inflated by it. Software rendering dominates `action` and the loader-to-action gap. `lc:world` is mostly CPU and allocation cost.
- **Runs:** RUNS=2, or RUNS=1 at `CPU=4`. Each load took 3–5 min, so RUNS=5 would have taken several hours.
- **Shared machine:** another agent's frame-stutter benchmark shared the VM. Runs were serialised with `flock` on the shared `bench.lock`.
- **Builds:** before is `f72a319`, after is `2c80b6e`.

All values are in ms; a median of two runs is their mean.

| Path | Action median (worst) | Loader median (worst) | `lc:world` runs |
|---|---|---|---|
| Survey, cold | 144,429 (150,455) → 149,822 (150,728) | 59,705 (60,667) → 56,507 (57,794) | 14,231, 19,355 → 10,366, 15,443 |
| Home, cold | 183,915 (189,929) → 166,996 (168,298) | 63,844 (66,529) → 58,119 (58,426) | 21,840, 18,897 → 15,778, 15,997 |
| Survey, warm | 159,590 (168,267) → 147,038 (147,924) | 58,818 → 54,936 | 9,170, 9,298 → 5,911, 6,260 |
| Home, warm | 192,111 (198,857) → 155,202 (155,259) | 70,642 → 62,640 | 9,367, 9,277 → 6,097, 6,155 |
| Survey, cold, `CPU=4` (1 run) | 240,312 → 235,362 | 118,568 → 110,843 | 28,478 → 17,291 |
| Home, cold, `CPU=4` (1 run) | 306,171 → 264,666 | 131,239 → 112,091 | 36,432 → 20,984 |
| Survey, warm, `CPU=4` (1 run) | 205,521 → 210,537 | 112,664 → 104,849 | 22,419 → 10,546 |
| Home, warm, `CPU=4` (1 run) | 294,729 → 313,842 | 122,331 → 112,945 | 22,834 → 10,750 |

- **Loader gap** (action − loader, worst median): 120,072 → 108,877.
- **Requests:** startup JS requests are unchanged at 44–46.
- **Loader and `lc:world`:** improved on every path.
- **`action`:** quantised in steps of about one 14 s frame.
  - Cold survey came out 5.4 s worse, which is within one frame.
  - At `CPU=4`, warm survey came out 5.0 s worse and warm home 19.1 s worse, each from a single run.
  - The other five paths improved.
- **Not claimed:** no gain on a real GPU. None was measured.
- **Raw results** (copied into the repo):
  - `docs/performance/runs/r1-before.jsonl` and `r1-after.jsonl`.
  - `docs/performance/runs/r1-before-cpu4.jsonl` and `r1-after-cpu4.jsonl`.
- **Partial run:** an aborted RUNS=5 before-run is at `…/scratchpad/r1-before-partial-runs5.jsonl`.
- **Traces:** the Chrome traces (`survey.trace.json`, `warm.trace.json`, `early.trace.json`) are in the same scratchpad.

## Left open

- On this VM, more than two-thirds of the time to first action is SwiftShader. The 2 s goal cannot be reached here, and it must be measured on a machine with a real GPU.
- Some CPU cost is real on any machine, and all of it is allocation-heavy:
  - the near-world worker: 8 s here, 0.9 s on the reference machine;
  - `lc:mesh`: 3.5–5 s, or 14 s at `CPU=4`;
  - about 2 s left in `lc:world` after the worker returns (structured-clone deserialisation plus `onChart`).
- `keep.put` also does a main-thread `structuredClone`. The worker could write to IndexedDB itself.
- The geography and near-world workers contend in the renderer process: the near-world worker slows from about 8 s to 15 s while the geography worker runs. Options are to start the geography worker after the near-world one, or to merge the two.
- `action` is quantised by frame time, because `waitForFunction` polls on rAF. On software rendering, compare `loader` and `lc:world` instead, or poll on a timer.

## Status

Closed with `2c80b6e`. This record was backfilled afterwards.
