# World 12 A harbour home: a wide flat landing round a C-shaped bay      (core)
Branch: `studio/world/12-harbour`   Worktree: `prague/.context/wt-studio-world12`   From: lights/main (latest)   Port 5396.
Model: Opus 5.5. No hard turn cap; high quality bar; commit as you go. Beside you: Sea 28 (the shipyard, made to work on
any shore), Home 13 (the storm film: it lands her boat on today's strand; coordinate through the landing plan's own
fields, `landing.wreck` / `cove`, so the film follows wherever you put the beach), Fighting 18/19. Never touch their
worktrees.

## Derek, 2026-12-16 (his words)
"Can we make the [home] town actually have a big harbour? Right now it's still a very jagged, narrow [coast]. Make the
default area pretty flat. Have a much bigger harbour, because a lot of the game is water-based. Have a C-shaped bay, and
that should be where you crash: you crash on the beach next to the C-shaped bay."

## What the player gets
1. **Home is a wide, gently sloping, mostly flat island** (a level or two of terraces at most near the fire and the town,
   higher ground only well inland or at its far end), so building is easy and the guide's pale squares always fit.
2. **A big C-shaped bay** opening to the sea: calm water inside, room inside for her first docks, a shipyard of every tier
   (Sea 24/28: a 2 × 6 slip, a shore dock, houses behind), and a fleet of four or five ships riding at anchor; a sandy
   shore round the bay's inner curve at sea level (docks build straight off it), headlands at the bay's two horns, the
   mouth wide enough for a galleon. From above it reads at once as a natural harbour.
3. **She crashes on the beach beside the bay**: the wreck lies on a sandy beach just outside or at the edge of the bay,
   the fire a short walk up; the guide's dock and shipyard steps naturally point into the bay. The storm film lands her
   there (Home 13 is changing the film; the film reads the landing plan's wreck position: keep those fields right).
4. All seeds (test 1 to 12 at least): the bay always there and big enough, every guided step (houses, stall, orchard,
   bread, dock, shipyard tiers 1–5) fits in the lit start; the rest of the island misty as now.
5. Old saves need not be kept (a new landing number; old ones must open without throwing). The near-sea fingerprints will
   change: re-take them deliberately and say so.

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3; World 09/10's Results (how the world is made), Slice 04's Result (the start's
steps and the lit start's room), Sea 24/28 (yard tiers), Home 04/04b (the landing and the film);
`src/world/big/empire-world.ts` (landing shapes), `src/empire/light.ts` (FIRE_REACH), `src/ui/lights/guide/yard-plan.ts`.

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Pictures from the built game at 1440 × 900 in
`docs/studio/areas/world/pictures/12-*.png`: the home island from above on seeds 1, 7, 12 (before/after), the bay with a
tier-5 yard and a fleet in it (`ready=yard-grown` or a new `ready=harbour-full`), the start's first frame after the storm;
open each. Tests: the bay's size and shape on seeds 1–12; every start scene opens (`ready=stall-empty`, `dock-guide`,
`yard-guide`, `yard-grow`, `bread-*`, `set-sail`, `helm-entry`). Speed and memory no worse. Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the Result.
