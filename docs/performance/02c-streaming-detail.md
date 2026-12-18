# 2C · Scale flight detail with projected size

**Change:** `src/render/index.ts` estimates the camera focal length in CSS pixels from the viewport height and vertical field of view. `streamPlan` in `src/render/stream.ts` uses that estimate to reduce the full-detail radius when a column would occupy fewer than about six pixels. The radius stays between 40 and 72 columns. The exit radius is one third larger so camera jitter does not repeatedly rebuild the same chunk.

The existing nearest-first queue, lift correction for high flight and silhouette replacement are reused. The builder and scripted transitions retain their original radius. A chunk keeps its silhouette while the full mesh is being assembled.

**Test result:** The new small-screen test initially selected chunks 0, 3 and 4 for full detail. With the change it selects only 0, retains an already detailed chunk 3 in the transition band, and releases 4. With a longer focal length it selects all three again. The focused run across streaming, near-cache and two registry suites passed 112 tests in four files.

**Reproduce:** `npm test -- src/render/stream.test.ts`. The test uses a synthetic focal length to test the thresholds. It does not measure phone FPS. The current renderer still uses its existing silhouette representation at the horizon, rather than four separately authored asset sets.
