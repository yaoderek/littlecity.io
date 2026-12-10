# Town (Stage 1) — running note

Branch `lights/1-town` (worktree `wt-lights-1-town`). Owns `src/life/lights/**`, `src/parts/lights/**`.
Everything begins `const empire = empireOf(ctx.stage); if (!empire) return;` (`src/life/lights/empire.ts`).
Pictures: `.context/lights-1-town/` (made by `tools/turn.sh gpu node src/life/lights/testing/look.mjs <unit>`).

## Done

1. **Landfall** (`landfall.system.ts`, `parts/lights/landfall.ts`): the wreck aground where the cove
   meets the land, bow to the fire, mast snapped, the 8 blocks as timbers and crates on the sand beside
   it, 3–5 settlers by it. A block spent: a settler carries a timber or crate from the pile to where the
   block landed (`blockLanded`). The first house: bundles carried to it, in and out of its door. Night:
   a settler lights the fire, the rest sit and stand round it; by day it burns low with a thread of smoke.
   Morning after the night at the fire: they go in at the house. A save past chapter 1: wreck and fire only.
   Test: `landfall.test.ts` (5).

## Next

2 gold rising, 3 settlers arriving, 4 ripe bubbles, 5 discovery, 6 the flag, 7 happy and unhappy.

## What others must wire (asks)

- **Interface / shell**: `setLanding(view.stage, lightsBoot.plan.landing)` from
  `src/life/lights/empire.ts` once the stage exists (without it the town guesses a beach near the woods).
- **Interface / shell**: a new empire opens at dusk (`signals.hold`/`setPhase` as the shell sees fit): the
  fire is lit by a settler when night falls; the town does not move the clock.
- **The retired lattice systems** (`src/life/empire/**`) call the old EmpireStage's methods on whatever
  `empireOf` (src/empire/stage.ts) returns: once the new `Empire` is attached there they will throw
  until they are deleted at the join. The town's look tool attaches its fake with `useEmpire` instead.

## Numbers

- Settlers at landfall: min(cap, max(3, people)); caps 5 desktop, 4 phone, 3 rough.
