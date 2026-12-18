# Home 17 Trees chopped with an axe on left-click, no stumps; the Almanac hides when zoomed out      (core)
Branch: the Conductor workspace's own branch, reset to `studio/home/17-trees` (from lights/main).
Model: Opus. About 120 turns; commit after each unit, no attribution lines.

## Derek, 2026-12-18 (his words)
1. "Remove tree stumps from the game, no reason for them to be left behind."
2. "The Almanac should get auto-hidden when you zoom out (if opened, the card stays open)."
3. "Trees should show an axe icon when you hover over them; if you click them it chops down the tree with the axe icon
   cutting it down." "And by click I mean left click."

## What the player gets
1. **No stumps**: a felled tree falls, lies a moment, goes in a puff, and leaves bare ground (no stump, no sapling). The
   rules' regrowth (`stumps()` / back) may stay as a rule but draws nothing; or the tree simply does not come back: your call,
   say which (`src/life/lights/work/fell.system.ts`).
2. **Hover a tree she may fell → an axe icon** at the tree (the game's own icon manner, small, over its crown) and the
   pointer an axe cursor. **Left-click it → the axe chops**: the axe icon swings into the trunk two or three times (little
   chips flying), the tree tips and falls, the Block arrives (its card rising as now). Only when nothing is in hand (or the
   Auto tool): with a piece in hand a left-click places the piece as always; right-click still erases. The "Fell a tree"
   mission's hint now says "Hover a tree and click it to chop it down for a Block" in nine languages, and its hand points at
   a tree. (`src/ui/lights/fell.ts`, `src/ui/interface.ts` click routing, the guide.)
3. **The Almanac's button hides when the view zooms out** past a sensible zoom (the town view's far zoom, the map, fly/
   survey high), and comes back when zoomed in; **an open Almanac sheet stays open** while zooming (it is not closed).
   (`src/ui/lights/almanac.ts`, `src/ui/lights/index.ts`.)

## Hard requirements
Free build unchanged (`node tools/digest.mjs | grep -v '^empire\.' | shasum` → `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`),
`tools/free-graph.test.ts` passes. Lines in nine languages. `ready=fell-tree` updated and opening; pictures and a short
frame sequence (hover axe, the chop, the fall, bare ground) from the built game at 1440 × 900 in `.context/home-17/`, judged
full-size beside the Free game's own icons. Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Read
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3 first. Never push, never deploy. Write the Result at the end of this file.
