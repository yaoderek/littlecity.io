# Platform 19 The dig tool's lag spike      (core)
Branch: `studio/platform/19-dig`   Worktree: `prague/.context/wt-studio-platform19`   From: lights/main (`54e1a8aa` or later)   Port 5393.

## Derek, 2026-12-16 (his words)
"Using the dig tool causes a MASSIVE lag spike, figure out why. The recomputation thing is huge, and there's probably dead
code that's slowing down performance. Don't make cuts yet, but performance-wise figure that out."

## The work
1. Reproduce in the built Empire game (`?empire=new&seed=7`, and a later town such as `ready=dock-fleet`): the Ground
   drawer's dig (and raise) on her island, one click and a drag. Profile (`tools/empire-speed.mjs --profile`,
   `tools/profile-tree.mjs`) and write down what runs on a terrain edit and how long: the town's re-resolve, layout, the
   districts, the sea lane / sea field / solid map, life's facts, the mist, the map's repaint, anything worked out for the
   whole 1024 chart.
2. Fix the causes so a dig is smooth (no frame over 50 ms for one click; a drag stays near 60 fps), the way Platform 18
   fixed whole-map tables: work only on the edited box, skip what the edit cannot change, spread the rest over frames.
3. **No deleting of dead code in this order** (Derek: "don't make cuts yet"). Where cut mechanics (oil, casks, salvage,
   fit-outs, wishes, workers, lend, apprentices) still run on an edit and cost time, list each with its measured cost and
   file in the Result; you may skip running it on an edit only if it provably has no effect.
4. Check the Free game's own dig is no slower (it shares the terrain code).

## Yours to touch
Whatever the profile shows, with the smallest change; say every file in the Result.

## Every order of this batch
Model: Opus 5.5. About 150 turns, stop at 180. Read `docs/studio/HOW-TO-WORK.md` and `STUDIO.md` §3 first. Browser only
through `tools/turn.sh gpu` (two at a time across agents: wait your turn), one short run at 1440 × 900. Free build
unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`,
and `tools/free-graph.test.ts` passes (no Empire code in the Free game). Every player line through `t()` / `*.lines.ts`
in nine languages, same change. Empire old saves need not be kept (must open without throwing). Targeted tests only;
typecheck via `tools/turn.sh heavy npm run -s typecheck`. Prepared `ready=` scenes for what you change, pictures from the
built game in `.context/<order>/`, opened before saying a thing is in. Commit after each unit, no attribution lines.
Four other agents run beside you (Slice 04d, Sea 24, Sea 25, Look 01, Platform 19, each in `prague/.context/wt-studio-*`);
never touch their worktrees. If you must edit a file the order gives another, keep it small and say so in the Result.
Write the Result at the end of the order: what changed, scenes, pictures, what is not done, tests, Asks.
