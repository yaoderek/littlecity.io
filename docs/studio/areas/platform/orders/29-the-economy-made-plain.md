# Platform 29 The economy made plain: happiness, hidden trades and hidden links gone      (core)
Branch: `studio/platform/29-plain`   Worktree: `prague/.context/wt-studio-platform29`   From: lights/main (latest)   Port 5391.
Model: Opus 5.5. No turn cap. Commit after each unit, no attribution lines.

## Derek, 2026-12-17 (his words)
"Remove happiness, it's unnecessary complexity. The first-night spars, I don't even know what that is, so it's probably
removable. I don't even know what the taught trades are. That could be destroyed. I don't even know what the bread chain
[carriers] is, that could be destroyed. I don't even understand why stalls connect to houses. That's unintuitive and
confusing. That should be destroyed. The fact that I don't know about them, having played the game for a bit, means
they're useless and should go."

## The rule this order applies
In the Empire, **a building pays what it plainly says, the moment it stands** (`little-city-empire-no-workers`,
`FIRST-PRINCIPLES.md`). Nothing hidden multiplies or gates income; nothing earns through people walking goods between
buildings; nothing needs a house beside it. What the player sees on the build bar, the Almanac and the Missions is the
whole economy.

## The work (Platform 26's Result lists where each lives)
1. **Happiness**: removed. No multiplier on gold (today ×0.6 to ×1.5), no wants, no staffing pass. Re-tune the base rates so
   a town earns what it earned at its usual happiness (≈ ×1.0: say the numbers) and the start's pace holds (mend by
   about minute 4 on seed 7).
2. **The first night's spars** (feeding spars to the fire if no roof by ~315 s): removed; the first night simply never
   blocks anything.
3. **The taught trades** (woodcutter, rock fisher, gatherer paying Blocks and gold): removed. Felling stays only as the
   plain right-click on a tree for a Block (Slice 04f); if `lend` exists only for that, make felling direct (the tree comes
   down where she clicks, the Block arrives) and remove `lend`.
4. **The carriers and goods walking between buildings** (the bread chain's carriers, any "goods reach the stall"
   linkage): removed. **A stall sells as soon as the town makes something to sell anywhere**: an orchard anywhere means it
   sells apples; a field + windmill + bakery anywhere means it also sells bread (worth more). No house, plaza, path or
   distance links. The guide's steps (Slices 04b–04e) keep working and their words stay true ("Your stall has nothing to
   sell. Build an orchard." → done the moment an orchard stands); fix any line that mentions a link.
5. **Stalls and houses**: no rule ties a stall to a house or a plaza (plaza bonuses, market days needing two stalls on a
   plaza, shops earning more beside a stall): remove those bonuses; each building pays its own plain rate.
6. Then sweep for any other hidden Empire income rule or gate a player cannot see (multipliers, adjacency bonuses, needs)
   and list them in the Result with a recommendation; remove the ones that are plainly of the same kind.
Free build untouched: these are Empire rules (`src/empire/lights/home/*`, `src/life/lights/work/*`, shared rules guarded by
`inEmpire()` where they touch Free code).

## Hard requirements
Free build unchanged (`node tools/digest.mjs | grep -v '^empire\.' | shasum` → `78d81893…`), `tools/free-graph.test.ts`
passes. The start plays from the storm to a fleet on seed 7 (the scenes `stall-empty`, `orchard-sold`, `bread-*`,
`mend-mission`, `dock-guide`, `yard-guide`, `harbour-full` open); the pace measured before/after. Fix or delete tests of
what is removed. Lines in nine languages where any change. Targeted tests; typecheck via `tools/turn.sh heavy npm run -s
typecheck`. Only one short browser run at the end (Platform 28 measures speed beside you: keep the Mac quiet). Read
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, Platform 26's Result first. Write the Result: what was removed, the new
rates, the pace, lines/tests removed, what you recommend next.
