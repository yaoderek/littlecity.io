# World 14 Mountains with sharp ridges      (core)
Branch: `studio/world/14-ridges`   Worktree: `prague/.context/wt-studio-world14`   From: lights/main (latest)   Port 5396.
Model: Opus 5.5.

## Derek, 2026-12-17: "add mountains and sharp ridges". (World 10b: mountains are broad stepped domes, not ridges.)

## What the player gets
The ranges of World 10 shaped like real mountains: **sharp ridgelines** (a knife-edge crest running along the range),
**peaks** that rise to points along it, **spurs** running down from the crest to the coast with valleys between, steep
faces on one side and gentler slopes on the other, cliffs and screes, still in the game's terraces (one level a step) but
narrow at the top, not plateaus. Snow on the crests (World 10b). From above the chart reads as ranges with spines and
branching ridges (like real relief maps); at the helm a range has a jagged skyline. Keep every place, wonder, tower and
the near sea as they are; every place reachable and every tower hittable (their tests). Raise the geography version.
Pictures before/after: the chart, three ranges at the helm, one from the survey.

## Every order of this batch
No turn cap; the highest quality bar; commit after each unit, no attribution lines. Read `docs/studio/HOW-TO-WORK.md`,
`STUDIO.md` §3, `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu` (keep runs short: Platform 28 is
measuring speed beside you). Free build unchanged (`node tools/digest.mjs | grep -v '^empire\.' | shasum` →
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`), `tools/free-graph.test.ts` passes. Player lines in nine languages. The early
game's progression carries through (Missions, hints, the hand, unlocks, gold and Blocks). **Visuals are judged by full-size
frames and real-speed sequences beside the Free game's own art; Derek's bar: smooth, alive, never stiff or janky**
(`little-city-quality-bar-visuals`). No per-frame allocation, cheap to draw, far things sleep; frames and memory at ×2 no
worse. Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Other agents beside you in
`prague/.context/wt-studio-*`: never touch their worktrees. Write the Result: what changed, scenes, pictures and sequences,
not done, Asks.
