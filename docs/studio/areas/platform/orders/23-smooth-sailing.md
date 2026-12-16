# Platform 23 Smooth sailing: no hitch over 50 ms      (core)
Branch: `studio/platform/23-smooth`   Worktree: `prague/.context/wt-studio-platform23`   From: lights/main (latest)   Port 5393.
Model: Opus 5.5. No hard turn cap; commit as you go. Beside you: World 10b (the land's generation and colour, the towers'
look) and Fighting 16 (Red Sails pairs). Never touch their worktrees.

## Why
Derek: the game must be playable and smooth ("you gotta do what you gotta do to improve performance"). Platforms 17–22
(read their Results) fixed memory and the crash. What a player still feels: hitches while sailing. Measured left: the
sea lane worked out over the whole chart; `growShapes` / `stepStructure` slices of 30–57 ms; a first-sight stutter when
new ship meshes are made (Fighting 15: 59 frames over 25 ms at first sight of a patrol); 2–4 frames over 25 ms per 300
mid-fleet-fight.

## The goal
Sailing at full speed (`tools/empire-speed.mjs --sail/--fast`) through home → highlands → Grey Court waters, a fleet fight
(`ready=grey-patrol`), and first sight of a patrol: **no frame over 50 ms after the first 3 s**, frames over 25 ms under
1%. Measure before and after each change on built games at ×1 and ×2; profile with `tools/profile-tree.mjs`.
Ideas: sea lane per region, lazily; time-slice `growShapes`/`stepStructure` under a per-frame budget; warm the new ship
kinds' meshes and shaders at an idle moment after the start (patrols, Red Sails brigs, the kraken, towers); find GC
churn per frame (`tools/page-memory.mjs --alloc`).

## Hard requirements
Free build unchanged (`78d81893…`), its speed not worse; the full digest unchanged unless the drawn world is identical
(say why); `tools/free-graph.test.ts` passes. Nothing looks different (before/after pictures in `.context/platform-23/`,
opened). Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution.
Write the Result: numbers before/after per route, what changed, what is left, Asks.
