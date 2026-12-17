# Platform 30 Performance, relentlessly (a standing order: one agent after another)      (core)
Branch: `studio/platform/30-perf-N` (N = 1, 2, …)   Worktree: `prague/.context/wt-studio-platform30`   From: lights/main (latest).
Model: Opus 5.5. About 150 turns each; a fresh agent continues from the last one's Result. Port 5393.

## Derek, 2026-12-17 (his words)
"Dedicate another agent whose sole job is to just keep trying to improve performance, looking for redraw states or
unnecessary rendering or things that are just slowing down performance. What's taking up the most time? Figure that out
and cut it down relentlessly."

## The loop (each agent)
1. Read the Results of every Platform order before you (17–29 and earlier Platform 30 runs): what was cut, what is left.
2. Measure real play on the built game at ×1 (Derek's screen: 1440p at 1x, M5) and ×2: home building with a fleet in the
   bay, sailing at full speed across regions, turning the view at the helm, a fleet fight, the kraken, a storm, the map
   zoomed out, the start. Use `tools/empire-speed.mjs`, `tools/profile-tree.mjs`, `tools/profile-frames.mjs`,
   `tools/profile-systems.mjs`, `tools/page-memory.mjs`, `tools/switch-speed.mjs`, the renderer's info (draw calls,
   programs, textures, uploads). Hunt redraws (things painted or uploaded every frame that did not change), material
   recompiles, needless passes, overdraw, per-frame allocation, systems awake that need not be.
3. Take the single biggest cost, cut it at the root without changing the look, measure again, commit; repeat until your
   turns run out. Keep a running table in the Result: cost, cause, fix, before → after.
4. Leave a Result with what is left, ranked, for the next agent.
Free build unchanged (`78d81893…`) and never slower; `tools/free-graph.test.ts` passes; nothing looks different (before/
after full-size pictures). Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Read
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3 first.
