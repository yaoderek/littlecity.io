# 2A · Prioritize the first camera view

**Problem:** The survey initially built a close-up of the home island before switching to the overhead view. The work was discarded almost immediately.

**Change:** `src/app/main.ts` requests survey flight before the first render instead of waiting for the first complete dressing. Fresh builder starts use `closeStart` in `src/render/api.ts` and `src/render/index.ts`. Only chunks within one chunk width of the focus are built synchronously on the initial view; the surrounding detail streams in. Saved and prepared scenes keep the existing jump policy.

**Result on seed 7:** The old `stream:snap` counter was 31 in both modes at first action. The new survey counter was 0 and the home counter was 9. The test observes the camera move after W and the world gain a block after clicking the indicated house tile. These counts describe synchronous near-detail builds, not the total number of chunks processed.

**Check:** `node tools/startup.mjs` reads `window.__lc.view.stats().gpu.by['stream:snap']`. It requires zero in survey and one to nine in the home view. The test fixes the viewport at 1280 × 793 because its click position is specific to that layout.

**Remaining cost:** The renderer still generates the far silhouette of the world. Eliminating a redundant close-up does not eliminate that full-map pass.

**Return test:** The revised build also uses the close radius on subsequent fresh-world jumps. The browser test flies forward, reverses, lands, returns home, places the house, checks the next mission text and verifies that synchronous builds stayed within the nine-chunk limit on this route.
