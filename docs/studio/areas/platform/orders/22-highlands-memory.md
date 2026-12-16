# Platform 22 The highlands' memory, and the start's whole-map work      (core)
Branch: `studio/platform/22-highlands`   Worktree: `prague/.context/wt-studio-platform22`   From: lights/main (latest)   Port 5393.
Model: Opus 5.5. No hard turn cap; commit as you go. Beside you: World 11 (towers), Fighting 15 (navy). Never touch their
worktrees.

## Why
Derek's laptop crashed on the Empire (2026-12-15); "the speed and performance pass is pretty critical". Platform 21 (read
its Result, `21-the-big-land-fast.md`) brought open-sea memory under the pre–World 10 level, but: the highlands at ×2 still
take 684 MB graphics, and a 256 MB-heap-capped run that starts in the highlands and sails through the mountains still
crashes (at 36 s). And the start still works out the river field (64–84 ms) and the sea lane (~135 ms) over the whole map.

## The work
1. **What grows sailing in the highlands** (21's findings: joined shape maps 36 MB, walking graphs' node maps 16 MB, two
   joined dressings alive at once: find what holds the second; `tools/heap-paths.mjs` choked on the snapshot: make it
   cope, e.g. stream the snapshot or sample retainers). Goal: the capped highlands run (`tools/low-memory.mjs --url`
   `ready=highlands`) does not crash at 256 MB.
2. **Near land's vertex cost**: smaller vertex formats (packed normals/colours, 16-bit positions per chunk), or no
   page-side copy of each pool once uploaded; and the rock/grass top splitting: merge where it cannot be seen (21 says the
   splitting is the look: keep the look, judge by before/after pictures at the helm in the highlands and from above).
   Goal: highlands graphics at ×2 under 600 MB.
3. **The start's whole-map work**: river field and sea lane worked out only where needed at the start (near home), the
   rest lazily as she sails; the one-time `warmIsland` and `growShapes`/`stepStructure` slices over 30 ms spread.
4. No deleting of cut mechanics (not yet allowed).

## Hard requirements
Free build unchanged (`78d81893…`) and the full digest unchanged (`be24a23f…`) unless the drawn world is identical (say
why); Free speed and memory not worse; `tools/free-graph.test.ts` passes. Pictures before/after (helm in the highlands,
Grey Court, warm banks; the survey) in `.context/platform-22/`, opened. Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the Result: numbers, what
changed, what is left, Asks.
