# Platform 25 No garbage pauses, no big uploads      (core)
Branch: `studio/platform/25-gc`   Worktree: `prague/.context/wt-studio-platform25`   From: lights/main (latest)   Port 5393.
Model: Opus 5.5. No hard turn cap; commit as you go. Beside you: Sea 26 (the helm's mini-map and S to leave: the helm's
HUD and keys). Never touch its worktree.

## Why
Derek, 2026-12-16: "massive lag spikes … you just need to fix this." Platform 24 (read its Result and 17–23's) took the
view switches under 50 ms at ×1; what is left and now biggest: **garbage-collection pauses of 20–130 ms inside frames**
(once 340 ms under load), the first helm's 18 MB graphics upload (50–100 ms) and the 16–18 MB re-upload coming back from
the map, zooming in elsewhere from the map building what is missing in one frame, and the rules' `see` (10–22 ms).

## The work
1. Find what allocates per frame while sailing, fighting (`ready=grey-patrol`, `red-pair`, `kraken`), at home building,
   and on view switches (`tools/page-memory.mjs --alloc`, allocation sampling profiles); cut the churn at its sources
   (per-frame arrays and objects, closures, Map/Set iteration, string keys, three.js temporaries) so the young generation
   collects rarely and quickly. Goal: no GC pause over 20 ms in a 60 s sail or fight at ×1 and ×2.
2. The whole-buffer uploads: upload only what changed (sub-range uploads), or keep the buffer on the card across the
   map/helm switch.
3. Zooming in from the map onto a place not yet built: spread the building over frames behind the glide.
4. `see` in steps under the shared frame budget (`src/render/frame-work.ts`), if it still shows.
Measure before and after with `tools/switch-speed.mjs`, `tools/empire-speed.mjs`, `tools/profile-frames.mjs`.

## Hard requirements
Free build unchanged (`78d81893…`), its speed and memory not worse; the full digest unchanged (`be24a23f…`) unless the
drawn world is identical (say why); `tools/free-graph.test.ts` passes. Nothing looks different (before/after pictures in
`.context/platform-25/`, opened). Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after
each unit, no attribution. Write the Result: numbers before/after, what changed, what is left, Asks.
