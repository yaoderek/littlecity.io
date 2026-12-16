# Platform 21 The big land, fast again      (core)
Branch: `studio/platform/21-big-land`   Worktree: `prague/.context/wt-studio-platform21`   From: lights/main (latest)   Port 5393.
Model: Opus 5.5. No hard turn cap; commit as you go. Beside you: Fighting 14 (kraken), Slice 04e (bread). Never touch
their worktrees.

## Why
World 10 (read its Result: `docs/studio/areas/world/orders/10-a-real-world.md`) gave the Empire a real world: 2.7× the land
columns beyond the near sea, 3.3× the cliff faces, mountain ranges to level 16. Derek wants that world AND speed ("the
game crashed my laptop", "high quality bar"). The cost, measured by World 10 on built games, base → after:
first frame home/open-sea/colossus 2.33/3.90/3.97 → 2.51/4.24/4.19 s; sailing frames over 25 ms 30–57 → 86–87, over
50 ms 4–6 → 12–13; live heap at ×2 206 → 247 MB; graphics at ×2 577 → 630 MB.

## The work
Take back at least the whole cost, without thinning the land (the world's look must not change: before/after pictures
of the chart, the survey, and the helm in three regions must match):
1. Profile sailing past the new highlands and the Grey Court (`tools/empire-speed.mjs --sail/--fast --profile-sail`,
   `tools/profile-tree.mjs`) and the start; find what grew with the land (World 10 suspects: terrain built per chunk with
   more faces, the district split and castle-finding on large landmasses, far silhouettes of tall land).
2. Stream terrain by distance: far land as a cheaper silhouette (fewer faces: merge cliff faces of a column run, drop
   faces hidden behind higher land), near land in full; the survey/high-eye path (`liftOf` in `src/render/stream.ts`)
   kept.
3. Memory at ×2 back to at most 577 MB graphics and 206 MB live heap (`tools/page-memory.mjs`), and no crash at a 256 MB
   heap cap (`tools/low-memory.mjs`).

## Hard requirements
Free build unchanged (`78d81893…`), its speed and memory not worse; `tools/free-graph.test.ts` passes; the full digest's
Empire lines may change only if the drawn world is identical (say why). Pictures in `.context/platform-21/`, opened.
Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the
Result: numbers before/after, what changed, what is left, Asks.
