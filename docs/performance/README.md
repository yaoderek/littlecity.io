# Little City · Local startup and streaming report

> **Rebased onto `empire` (19 Dec 2026).** Empire's Platform 31 already did much of Milestone 1 its own way, so on this branch the startup code is empire's: content in three files (`content-all.ts`), its `startMark` timings, its near-sea worker (`src/app/near-soon.ts`) and its `tools/startup.mjs`. This branch's batching, startup marks, near-sea worker, startup tool and `tools/overnight.sh` were dropped; the records below describe that earlier code and its numbers. Kept from Milestone 1–2: the stream's small-screen detail limit and the 20 s wait for the geography worker. The build's chunk grouping (vite.config.ts) was dropped too: with empire's content-all.ts it ran modules out of order and the Empire failed to start. The far tiles are this branch's quadtree (Tiles 1–5, `src/render/tiles/`), which replaces Platform 31's `src/render/tiles.ts` and its home-first silhouettes (`view.farFirst`); Platform 31's builder view drawn from silhouettes when zoomed out (`drawsFromTiles`) stays.

18 December 2026 · `perf/littlew-startup` · headless Chrome

**The first action was faster, but both cold starts still missed the two-second target.** The request budget passed. The compressed-size budget and cross-device targets remain open.

## Local playtest

[Survey](http://127.0.0.1:4187/?empire=new&seed=7&opening=0&survey=1) · [Home](http://127.0.0.1:4187/?empire=new&seed=7&opening=0) · [With the opening](http://127.0.0.1:4187/?empire=new&seed=7)

From `~/dev/littlew`, build with `npm run build`. To restart the local preview, run `node_modules/.bin/vite preview --host 127.0.0.1 --port 4187 --strictPort`. Fly with WASD, press Escape to land and H for home. Try placing the first house as soon as the hint appears.

## Milestone 1 · Shorten startup

- [1A: Measure startup and input](01a-startup-instrumentation.md). The benchmark verifies the first change to camera position or block count. Independent stage timings identify work still blocking the first frame.
- [1B: Batch modules](01b-module-loading.md). Cold survey went from 591 to 46 JavaScript resource entries; home went from 589 to 45. The experimental budget is under 50. Gzipping local survey JS files individually gave about 1.94 MB before and 1.86 MB after, above the 1 MB goal. Decoded cold home JS actually grew from 5.30 MB to 5.44 MB. The worker moves work off the main thread but adds a download.
- [1C: Schedule startup work](01c-scheduling.md). The median longest cold task dropped from 1,330 to 520 ms in survey and 1,320 to 627 ms at home. Significant stalls remain. The 4 ms budget governs incremental streaming only.

## Milestone 2 · Stream the archipelago

- [2A: Prioritize the first view](02a-first-view.md). Synchronous detail builds changed from 31 to 0 in survey and 31 to 9 at home. Flight, reversal, landing, home and house placement passed the local check.
- [2B: Move generation off the main thread](02b-generation-worker.md). All ten cold runs used the worker, with median worker spans of 893 ms for survey and 897 ms for home. The repeat runs reused the near-world cache.
- [2C: Scale detail by projected size](02c-streaming-detail.md). Flight adjusts the existing two-level chunk stream using screen size and separate enter/exit distances. Adaptive multi-worker scheduling and independently generated horizon tiles remain open. Physical phones, full save compatibility, thermal behavior and sustained FPS require further testing.

## Five-run results

Times below are navigation to the first observed action, in milliseconds, median followed by slowest. The action is W moving the flight camera or the first house increasing the block count.

- **Survey, cold:** 3,778 → 2,449 (35% faster); slowest 4,094 → 2,551. Median loader dismissal 3,704 → 2,400.
- **Survey, warm:** 2,680 → 1,862 (31% faster); slowest 2,750 → 1,965. Median loader dismissal 2,627 → 1,821.
- **Home, cold:** 3,914 → 2,751 (30% faster); slowest 4,341 → 2,968. Median loader dismissal 3,680 → 2,493.
- **Home, warm:** 2,926 → 2,059 (30% faster); slowest 3,087 → 2,138. Median loader dismissal 2,728 → 1,881.

Only warm survey met the two-second interaction goal. Next priority: profile chart assembly and initial silhouette generation, then split the remaining long tasks before tuning graphics quality.

## Results table (19 December 2026)

The table covers time to first action (`action`), seed 7, 1280 × 793, `opening=0`. It gives medians in ms with the worst run in brackets. There are two machines, and their numbers must not be compared with each other.

- **Base, reference machine:** `d44bc8e`, from [before.jsonl](before.jsonl). Five runs per path on headless Chrome with a real GPU. `CPU=4` was not run.
- **Loop start and now, Linux VM:** `f72a319` and `2c80b6e`, from [runs/](runs/). This is an 8-core VM with no GPU. `gpu` = `ANGLE (… SwiftShader Device (Subzero) …)`, so it renders in software. Two runs per path, or one at `CPU=4`. Every VM figure is inflated by software rendering. The loader-to-action gap there is mostly frames of about 14 s each, not input handling.

| Path | Base, reference machine (`d44bc8e`) | Loop start, VM (`f72a319`) | Now, VM (`2c80b6e`) | Goal |
|---|---|---|---|---|
| Survey, cold | 3,778 (4,094) | 144,429 (150,455) | 149,822 (150,728) | ≤ 2,000 |
| Home, cold | 3,914 (4,341) | 183,915 (189,929) | 166,996 (168,298) | ≤ 2,000 |
| Survey, cold, `CPU=4` | not run | 240,312 | 235,362 | ≤ 3,500 |
| Home, cold, `CPU=4` | not run | 306,171 | 264,666 | ≤ 3,500 |
| Loader → action gap, worst path median | 213 (home cold) | 120,072 (home cold) | 108,877 (home cold) | < 100 |
| Loader → action gap, worst path median, `CPU=4` | not run | 174,932 | 152,575 | < 100 |
| Startup JS requests | 591 | 46 | 46 | < 50 |

- **Requests:** this goal is met.
- **Time goals:** none is met on either machine.
- **Time to first action on the VM:** rendering cost dominates it. That cost is shader JIT, rasterising at about 14 s a frame, and canvas readback. A real GPU does not have it, so the 2 s goal has to be re-checked on the reference machine.
- **Round by round:** see [03-iterations.md](03-iterations.md) for the loop index, and [slices/](slices/) for each round's record.

## Benchmark protocol and evidence

[Baseline JSONL](before.jsonl) · [Candidate JSONL](after.jsonl). Local Vite production builds at `d44bc8e` and `df152c1`; the baseline game code matched preview `25a52f0`. Seed 7, 1280 × 793, `opening=0` to isolate gameplay startup. Five new browser contexts per mode, each followed by a repeat visit in the same context. Forty navigations total. The broader unit suite ran concurrently; these are indicative measurements under load. No internet download delay or opening cinematic is included. Each line is a separate observation. The `worst` field lists the three largest startup long tasks.

Run `RUNS=5 node tools/startup.mjs` for the current build. For an earlier build already compiled to another directory use `BASELINE=1 RUNS=5 node tools/startup.mjs <build-directory>`. Use `CPU=4` for a separate synthetic stress run. It is not a substitute for testing phones.

After review the cold worker watchdog was extended, jump radius reduced, shader and loader timing separated, and the browser check expanded. A separate run on this revised build took 2,551 ms cold and 1,755 ms warm for survey, and 2,766 ms cold and 2,107 ms warm for home. The next frame check reached 2,665 and 2,823 ms on the two cold paths. The largest observed post-loader task before the frame check on cold home was 87 ms. A callback after a render opportunity is not a pixel comparison.

## Verification and limits

Production build, TypeScript, changed-file lint and six focused suites (119 tests) passed. Reproduce the focused tests with `npm test -- src/render/stream.test.ts src/world/big/near-keep.test.ts src/i18n/content.test.ts src/empire/lights/shared/content.test.ts src/app/near-soon.test.ts tests/discovery.test.ts`.

The wider unit run started before the edits and overlapped them. It reported failures including Empire scenarios, combat and translation checks. It cannot establish a clean baseline or show which failures are regressions. The discovery test initially counted 25 systems against 49 files before loading Empire. It now loads the Empire batch and still verifies that base systems are present. Its five tests passed. See the local run log at `.superpowers/sdd/littlew/base-unit.log` for individual failure names.
