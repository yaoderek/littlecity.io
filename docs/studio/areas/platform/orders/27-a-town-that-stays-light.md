# Platform 27 A town that stays light: people, and real play's lag      (core)
Branch: `studio/platform/27-town`   Worktree: `prague/.context/wt-studio-platform27`   From: lights/main (latest)   Port 5397.
Model: Opus 5.5.

## Derek, 2026-12-16 (his words)
"Still massive performance improvements to be had … There's a ton of random people that spawned in my city, and I think
it's a kind of lag in my game."

## The work
1. **The people**: find why a grown Empire town fills with people (settlers' skiff landings, homes counted, the crowd's cap
   on the big chart, people of other towns or scenes, the mend's hands, raid survivors…): count people over 20 minutes of
   play from `?empire=new&seed=7` through the guided start to a fleet (a script driving the start, or scenes `harbour-full`,
   `dock-fleet`, `bread-sold`), and their cost per frame. Bring the crowd to a sensible number for the town's homes (the
   Free game's own cap and density are the reference) and make far or hidden people sleep; no one appears out of nowhere.
2. **Real play's lag**: profile the play Derek does (building at home with a fleet in the bay, sailing out, a fight, coming
   home) on the built game at ×1 and ×2 with `tools/empire-speed.mjs`, `tools/profile-frames.mjs`, `tools/page-memory.mjs`;
   fix the top costs (Platform 23–25's leftovers: `see`, generator steps, GC; plus whatever the new content added: towers,
   patrols, sea life, storms, the Iron City). Goal: home building and sailing hold 60 fps with no frame over 50 ms after the
   start; numbers before/after per route.
Platform 26 is deleting cut mechanics at the same time (it will also save time); keep your edits off the code it removes.

## Every order of this batch
No hard turn cap; high quality bar; commit after each unit, no attribution lines. Read `docs/studio/HOW-TO-WORK.md`,
`STUDIO.md` §3, `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu`, 1440 × 900. Free build unchanged:
`node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`;
`tools/free-graph.test.ts` passes. Player lines in nine languages. Visual changes judged by full-size frames beside the
Free game's own (`little-city-quality-bar-visuals`). Targeted tests; typecheck via `tools/turn.sh heavy npm run -s
typecheck`. Other agents beside you in `prague/.context/wt-studio-*`: never touch their worktrees; small edits to shared
files said in the Result. Write the Result at the end of the order: what changed, numbers, scenes, pictures, not done, Asks.
