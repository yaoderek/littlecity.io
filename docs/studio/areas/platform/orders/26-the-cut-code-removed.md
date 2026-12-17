# Platform 26 The cut code removed      (core)
Branch: `studio/platform/26-cleanup`   Worktree: `prague/.context/wt-studio-platform26`   From: lights/main (latest)   Port 5393.
Model: Opus 5.5.

## Derek, 2026-12-16 (his words)
"I think you can do the cleanup of leftover code." (After the studio's early layers of mechanics, many cut, still run and
cost time: Platform 19 measured workers/staffing ~2 ms an edit, wants ~1.6 ms ×2, lend every frame.)

## The work
Delete, for real (code, tests, lines in all languages, scenes, save fields read with tolerance for old saves), every
mechanic `docs/studio/FIRST-PRINCIPLES.md` lists as cut, plus what later orders retired, wherever it still lives in the
Empire (`src/empire`, `src/life/lights`, `src/ui/lights`, `src/app/lights*`, `src/app/ready`): casks and carrying blocks up
a lighthouse; oil and the Dry Lamp (the mend now includes it); the salvage boat and the tow; fit-outs (spyglass, grapnel);
squads, landing with E and the garrison; tide keepsakes; the storyteller, the lamplighter and the fire circle as
mechanics; wishes, chains, the Empire Flag and the old almanac remnants (keep Slice 04b's new Almanac); take-on, give, the
alongside-pier rules; chapter cards and the mood; workers, hands, staffing, lend, apprentices (Empire: no workers since
2026-12-13); the old E-cast net (retired by Sea 29); the Axe tool remnants (Slice 04f); first-person felling and fishing
(third person everything). For each: grep for it, confirm nothing live uses it (the start's guide, the missions, scenes,
fights), delete, run the targeted tests of what touched it.
**Never touch the Free build's own features** (its Flag piece, almanac, chains in the Free town, its fishing, people):
only Empire code; the Free digest and free-graph prove it. Old Empire saves need not be kept but must open without
throwing (ignore removed fields).

## Report
A table in the Result: each mechanic, files and lines removed, tests removed/updated, and the measured gain (an edit's cost
with `tools/edit-cost.mjs` / `npm run perf:edit`, a frame's life cost while sailing and at home, bundle size, JS heap)
before and after. The codebase's Empire line count before and after.

## Every order of this batch
No hard turn cap; high quality bar; commit after each unit, no attribution lines. Read `docs/studio/HOW-TO-WORK.md`,
`STUDIO.md` §3, `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu`, 1440 × 900. Free build unchanged:
`node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`;
`tools/free-graph.test.ts` passes. Player lines in nine languages. Visual changes judged by full-size frames beside the
Free game's own (`little-city-quality-bar-visuals`). Targeted tests; typecheck via `tools/turn.sh heavy npm run -s
typecheck`. Other agents beside you in `prague/.context/wt-studio-*`: never touch their worktrees; small edits to shared
files said in the Result. Write the Result at the end of the order: what changed, numbers, scenes, pictures, not done, Asks.
