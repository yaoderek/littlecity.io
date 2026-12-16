# Fighting 14 The kraken      (core)
Branch: `studio/fighting/14-kraken`   Worktree: `prague/.context/wt-studio-fighting14`   From: lights/main (latest)   Port 5398.
Model: Opus 5.5. No hard turn cap: take what a high-quality result needs; commit as you go; if context runs low, write
the Result with what is done and left. Beside you: World 10 (`wt-studio-world10`, the outer sea's land and water colour),
Platform 19b (the dig), Platform 20 (red tests). Never touch their worktrees.

## Derek, 2026-12-16 (his words)
"After you get guns, sometimes there'll be sea monsters: 'Sea monster attack!' It's a little fight you have to do, where
an octopus comes out of the water, or a kraken, and you have to shoot it to kill it, and it'll go away. That would be a
fun little thing to add to the ocean exploration to make it a bit more fun." And for everything in exploration: "the
same progression mechanics we spent so long refining in the early game" (Missions, hints, the hand, unlocks, gold and
blocks), and "you should always be on edge, fighting and exploring … always having fun."

## What the player gets
1. **A kraken attack**, once she has a ship with guns, now and then out at sea away from home (never in the first sail
   out, never twice within a few minutes; your tuning): the water darkens and bubbles round her, a line "Kraken!", and
   four to six great tentacles rise round her ship (and the kraken's eye/head breaks the surface), swaying, one slamming
   down near her or wrapping her rail and shaking the ship (hits, as the guns' hits: her Hull upgrade matters).
2. **The fight is the game's own**: she aims and fires as in every sea fight (the click-aimed crosshair, her fleet fires
   with her). Each tentacle takes a few hits and sinks back with a splash; the last hits drive the head under; the water
   clears. Fleeing far enough also ends it. Beaten (her ship sunk), the rules of 12 apply.
3. **Rewards and progression**: it leaves floating wreckage/treasure to sail through (gold and Blocks, the pickup); the
   first kraken driven off is an unlock moment (your choice of reward that matters for the fleet, e.g. a new upgrade level
   or the pathfinder unlocked, told as "New: …"). A Mission row "Drive off the kraken" with its tuckable hint while it is
   up, the tutorial hand on the nearest tentacle the first time.
4. **Looks like it belongs**: the game's hand-drawn manner (ink outlines, flat warm colours, Sky's warmth), big and
   readable from the helm and the builder's view; animated (rise, sway, slam, sink); splashes and foam with the existing
   water effects. Judge by frames from the built game.

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, `docs/studio/FIRST-PRINCIPLES.md` (one blast, the pickup, plain mechanics),
the Results of Fighting 11 to 13 and Slice 04d; how a sea event comes (`src/life/lights/sea/met/squall/` as a pattern), the
fight and guns (`src/life/lights/fighting/`, `src/empire/lights/fighting/`), the Missions (`src/ui/lights/guide/todo.ts`).

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Every line in nine languages. Prepared scenes:
`ready=kraken` (her armed ship at sea, the kraken rising) and `ready=kraken-won` (the last tentacle going under, the
wreckage). Pictures from the built game at 1440 × 900 in `.context/fighting-14/`: the rise, mid-fight from the helm and
from above, a tentacle hit, the win; open each. Memory at ×2 no worse (`tools/page-memory.mjs`). Targeted tests; typecheck
via `tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the Result: what it does,
tuning, scenes, pictures, what is not done, Asks.
