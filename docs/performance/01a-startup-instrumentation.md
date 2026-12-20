# 1A · Measure startup and the first action

**Question:** When can the player actually steer or place a house? The loading screen can disappear earlier.

`src/startup.ts` records one mark and measure per stage per page. `src/app/main.ts`, `src/render/index.ts` and `src/ui/fly.ts` report different parts of startup. In Chrome DevTools, look for `lc:` in the Timings track.

- `lc:modules`: navigation through loading the main Empire module. The content batches load later inside `lc:world`.
- `lc:world`: boot, including content, storage and generation. `lc:near-worker` is a subset of this span on a successful cold worker path.
- `lc:mesh`: first `setTown` call, including packing and layout.
- `lc:shaders` and `lc:composite-shader`: CPU time for each group of compile submissions. The two calls are measured separately so the delay before the microtask is excluded.
- `lc:upload`: first ground and scene pass submissions on the CPU, including drawing and buffer uploads. GPU completion is not measured.
- `lc:terrain`: navigation to first terrain composite submission; `lc:loader`: navigation to loader dismissal. Neither timestamps pixels presented on the display.
- `lc:input`: navigation to the first landed edit or directional flight command. `tools/startup.mjs` separately waits until the eye actually changes or the block count grows.
- `lc:long-task`: individual browser long tasks where supported, observed for 15 seconds. Use the raw `worst` array for the three largest startup tasks. The exported `stages` object retains only the last entry for a repeated name.

**Result:** Both flight and placement produced all nine required measurements in the revised Chrome smoke run. Cold survey submitted its first composite at 2,099 ms and dismissed the loader at 2,488 ms. The worker marker also exposed a four-second fallback that would have looked like a successful load if only the final action had been checked. [Worker details](02b-generation-worker.md).

The archived five-run series predates the timing correction: in `after.jsonl`, `lc:terrain` was loader dismissal, the shader timer included the microtask delay, and the upload timer excluded the ground pass. Use the independent `loader` and `action` columns for before/after comparisons.

**Reproduce:** Build with `npm run build`, then run `node tools/startup.mjs`. The measurements overlap; do not sum them. Use the [benchmark protocol](README.md) for comparisons.
