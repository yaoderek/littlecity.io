# Little City · Startup iterations

One section per round of the measure → profile → fix loop. Times are the `action` field of `tools/startup.mjs` (seed 7, 1280 × 793, `opening=0`) unless marked otherwise, in milliseconds, as medians.

## Round 1 · Wait for the geography worker (19 December 2026)

**Machine.** Linux VM with 8 cores and a VMware SVGA adapter, so no GPU. Headless Chromium 159 renders with `ANGLE (Vulkan, SwiftShader)`. Results here are not comparable with the reference-machine numbers in the [README](README.md). Two things make this machine slow:

- **Software rendering dominates.** A Chrome trace of a cold survey start (loader at about 60 s) shows:
  - about 90 s of CPU in ANGLE worker tasks (SwiftShader compiling shaders);
  - about 13 s of the first frame blocked in `GetProgramiv` (13 programs first used in that frame);
  - about 14–20 s for each frame's `Commit → GLES2::ReadPixels`, because software compositing reads the canvas back every frame.

  The "town" pass alone takes about 10.8 s a frame at the sharpest quality. With a frame taking about 14 s, `action` lands 85–120 s after the loader, and that gap is rendering time. A real GPU does not pay any of these costs (on the reference machine, shaders, mesh and upload take well under 1 s).
- **The VM is slow at page faults.** It takes about 14 µs per page fault. Allocating 2 million small objects takes 1.8 s in Node. This makes allocation-heavy JS such as the near-world worker about 10× slower than on the reference machine (8–9 s against 0.9 s).

**Target.** In the cold trace, a 6.4 s main-thread task ran after the near-world worker returned. Its profile was the chart geography (`geography()`: warp field, noise), computed on the page's main thread. The geography worker (`src/world/big/geography/soon.ts`) had been given 4 s. Here it needs about 6 s, so the page stopped it close to done and redid the whole job on the main thread, on the critical path. Warm starts hit the same timeout. CPU throttling does not slow workers, so at `CPU=4` the page's own redo took about 20 s.

**Change.** The page now waits for the geography worker unless it stalls. The 4 s give-up is now a 20 s stall guard, matching the near-world worker's. The same code runs on the same data, so the result is identical; only where it runs changed. `tools/startup.mjs` also takes `TIMEOUT_MS` (default 30 s), because software-rendered starts exceed 30 s.

**Results.** Before is `f72a319` and after is this commit. RUNS=2 per path, and RUNS=1 at `CPU=4`. At 3–5 min per load the requested RUNS=5 would have taken several hours. Another agent's benchmark shared the machine, so runs were serialised with `flock` on the shared `bench.lock`.

| Path | Action, before → after | Loader, before → after | `lc:world`, before → after |
|---|---|---|---|
| Survey, cold | 144,429 → 149,822 | 59,705 → 56,507 | 16,793 → 12,905 |
| Home, cold | 183,915 → 166,996 | 63,844 → 58,119 | 20,369 → 15,888 |
| Survey, warm | 159,590 → 147,038 | 58,818 → 54,936 | 9,234 → 6,086 |
| Home, warm | 192,111 → 155,202 | 70,642 → 62,640 | 9,322 → 6,126 |
| Survey, cold, `CPU=4` | 240,312 → 235,362 | 118,568 → 110,843 | 28,478 → 17,291 |
| Home, cold, `CPU=4` | 306,171 → 264,666 | 131,239 → 112,091 | 36,432 → 20,984 |
| Survey, warm, `CPU=4` | 205,521 → 210,537 | 112,664 → 104,849 | 22,419 → 10,546 |
| Home, warm, `CPU=4` | 294,729 → 313,842 | 122,331 → 112,945 | 22,834 → 10,750 |

- **What the change does:** after the worker returns, the main thread now spends about 2 s on the world instead of about 6 s (cold, unthrottled), and about 8 s instead of about 21 s at `CPU=4`. Loader dismissal is earlier on every path.
- **Action is noisy:** frames take about 14 s each, so `action` is quantised in steps that size. Cold survey action came out 5.4 s worse, inside one frame. At `CPU=4`, warm survey came out 5.0 s worse and warm home 19.1 s worse (about one frame), from a single run each. The other four paths improved.
- **Requests:** startup JS requests are unchanged (44–46).
- **Goal:** missed by a wide margin on this machine, at about 150 s against 2 s.

**Tried and dropped this round.** Creating the view (GL context and shader compiles, plus the first frames' fly and calm-storm twins) while the near-world worker runs, from `src/app/main.ts`. In-frame compiles disappeared: `lc:upload` fell from about 10 s to 0.2–0.5 s. Overall it was slower here, for three reasons. SwiftShader's compile threads competed with the near-world worker (8 s became 15–21 s). Software compositing's canvas readback blocked the main thread for 5.5 s behind the queued compiles. View creation itself waited behind the GPU process. A cold A/B came out 6–10 s worse, so the change was reverted. On a real GPU with `KHR_parallel_shader_compile` it may still pay off, and it is worth measuring on hardware. The diff is kept in the round's scratch space.

**Next.**
1. Measure on a machine with a GPU, or at least with Chromium's GPU rasterisation. On this VM, more than two-thirds of the time to first action is SwiftShader, and the 2 s goal cannot be reached here. The loader-to-action gap of about 90 s is rendering (frames of about 14 s), not input handling.
2. The remaining CPU cost is real: the near-world worker (8 s here, 0.9 s on the reference machine); `lc:mesh` (3.5–5 s, 14 s at `CPU=4`); and the 2 s left in the world stage after the worker returns. These are allocation-heavy, so cutting allocations would help this VM and phones alike.
3. Run the near-world and geography workers without contention. Both are in the renderer process, and on this VM the near-world worker slows from about 8 s to 15 s when the geography worker runs beside it.
