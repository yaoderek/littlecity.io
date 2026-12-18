# 2B · Generate uncached near islands in a worker

**Change:** `src/app/lights.ts` passes a worker callback to `generateEmpireWorldSoon`. After a near-cache miss, `src/app/near-soon.ts` starts a single-use worker using the same seed and landing parameters as the synchronous generator. `src/app/near.worker.ts` transfers height and material buffers and returns the other world data by structured clone.

The receiving side checks the returned world structure, seed and grid size, then restores the main thread’s grid size. Worker creation or messaging failure, an invalid result, or a 20-second timeout selects the existing local generator. Each request owns its worker and terminates it after completion; workers do not write directly into the active world. The original four-second timeout terminated slow workers prematurely. `src/app/near-soon.test.ts` checks that five seconds of generation are allowed, an unresponsive worker eventually terminates, and an unavailable worker falls back immediately. A timeout still costs a second generation attempt.

**Failure caught:** The first worker build omitted the realm-local town grower. The generator retried until timeout, then the fallback succeeded. Survey startup reached 6.25 s and the `lc:near-worker` assertion failed. Importing `@/life/lights/towns/grow` in the worker fixed registration. In the next smoke run, cold survey reported an 879 ms worker span and home reported 942 ms. Both fulfilled the test’s valid-world check.

**Verify:** `npm test -- src/world/big/near-keep.test.ts` compares cached and freshly generated worlds. `node tools/startup.mjs` also checks that a real browser worker returned a valid result on each cold start. A successful fallback alone cannot satisfy that assertion.

**Scope:** The existing geography and flat-map painting workers remain separate. The new worker handles one near-world job, not a pool of arbitrary island mesh jobs. A cached visit can skip it. Hardware-specific concurrency needs physical-device measurements.
