# 1C · Give the browser time between initialization stages

**Change:** `src/app/main.ts` yields to the browser after Empire boot and again before the first camera setup. These are separate tasks, so input processing and painting can run between them. `src/render/stream.ts` sets the ordinary streaming allowance to 4 ms. `src/render/index.ts` passes the remaining allowance into each arrival step instead of handing it the full maximum when less time remains.

**Result:** The original cached survey had three main-thread tasks totaling 1.41 s on the earlier deployed playtest. The [local benchmark](README.md) reports the longest observed task per startup for the two local revisions. Those timings include all slices together. There was no isolated experiment attributing a particular time saving to the two yields.

**Boundary:** The allowance controls ordinary incremental arrivals. A single indivisible operation can run longer. Initial close-up detail, a jump to another location and map landings have separate policies. The world generator and early renderer can still create tasks much longer than 50 ms.

**Check:** Run `RUNS=5 node tools/startup.mjs`, inspect `worst`, and verify that input still moves the eye or increases the block count. A shorter loader time alone is not sufficient.
