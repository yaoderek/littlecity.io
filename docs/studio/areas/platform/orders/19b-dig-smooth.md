# Platform 19b The dig smooth      (core)
Branch: `studio/platform/19b-dig`   Worktree: `prague/.context/wt-studio-platform19b`   From: lights/main (latest)   Port 5393.
Model: Opus 5.5. About 150 turns, stop at 180. Beside you: Sea 25 (`wt-studio-sea25`) and World 10 (`wt-studio-world10`:
the outer sea's geography; it may change `src/world/big/geography/*`). Never touch their worktrees.

## Why
Derek, 2026-12-16: "using the dig tool causes a MASSIVE lag spike". Platform 19 (read its Result, `19-the-dig-spike.md`)
took a dab from about 1 s to 70–275 ms. The target stands: **no frame over 50 ms for one click, a drag near 60 fps**, in
`?empire=new&seed=7` and `ready=dock-fleet`, measured with `tools/dig-speed.mjs` on built games before and after.

## The work (19's Asks, in its order of value; measure each)
1. An exact local update of the island's ground types and the river field when water changes (today they are worked out
   whole: 170–275 ms a dab that reaches water).
2. The first click's one-time costs (about 580 ms) warmed at an idle moment after the start.
3. One district joined into the existing whole-world plan, not the plan rebuilt from all 179.
4. The re-dressing of the dug district (30–100 ms, mostly the sea-traffic rules): cached when no water changed, or
   spread over frames without her trees standing on old ground (e.g. trees and props follow the ground at once, the
   rules' facts after).
5. No deleting of cut mechanics yet (Derek: "don't make cuts yet").

## Hard requirements
Free build unchanged (`78d81893…`) and the full digest unchanged (`be24a23f…`: every world made as before);
`tools/free-graph.test.ts` passes; byte-equal tests for every fast path (fail it on purpose once). Free game's dig no
slower. Targeted tests only; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no
attribution. Write the Result: numbers before and after, what changed, what is left, tests, Asks.
