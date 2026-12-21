# Neighbours 09 Every Mission step works (Hail <town> first)      (fix)
Branch: `w/nb09` in worktree `/Users/yaoderek/conductor/workspaces/littlecity/worcester/.context/wt-nb09`.   Port 5439.
Model: Opus 5.5. About 150 turns. Commit after each unit, no attribution lines.

## Derek, 2026-12-20 (his words)
"A lot of the quests are broken (Hail Haverstock or whatever is broken)."

## The job
The Missions list (top right; `src/ui/lights/guide/todo.ts`, `src/life/lights/todo.ts`, the helm missions under
`src/life/lights/fighting/helm-missions/`) must never show a step the player cannot do, and every step must complete
when the player does what it says.

1. **"Hail <town>" first.** The nearest town's step reads "Hail Haverstock" (towns named from `src/world/big/towns.ts`;
   hail in `src/life/lights/towns/hail.ts`, join in `towns/join.ts`). Play it as a player would from a normal game (not
   only `ready=hail`): take the helm, sail to the town it names, look for "Hail <name>" on her pier, press E. Find every
   way it fails (the word never shows; the step names a town that is not the nearest, not reachable, behind mist, or
   has no pier; E does nothing; the step does not tick; the follow-up "Ask <town> to join: 800 gold" never comes or
   does nothing). Root cause each, fix, test.
2. **Then every other step**, in the order a player meets them (Derek's start order: 2 houses → Almanac → Missions
   (mend) → stall → orchard → dock → shipyard parts → fleet → hail → join → first fights → the lighthouses). For each:
   does it show only when doable, does its "Show me"/pointer point at the right thing, does doing it tick it. Use the
   rules through `createEmpire` tests where you can; the browser only to confirm. List every step with OK / fixed /
   still broken in the Result.
3. A step that cannot be done yet is hidden, not shown greyed with no way forward.

## Done when
- From `?empire=new&seed=7` and seed 12, the hail→join chain completes in a real played sequence (a test that drives
  the rules there, plus one built-game picture of "Hail <name>" on the pier and of the step ticking).
- The step table in the Result; each fix with a test. Prepared scene `ready=hail-from-missions` (at the helm in sight of
  the town the Missions name, the step showing).
- Lines through t(), nine languages. Saves keep working.

## Yours to touch
`src/ui/lights/guide/**`, `src/life/lights/todo.ts`, `src/life/lights/towns/**`, `src/life/lights/fighting/helm-missions/**`,
and the rules of a step you fix. Not `src/empire/jobs/helm.ts`, `src/empire/voyage/**`, `src/life/lights/fighting/fleet/**`
(Sea 35 owns them now) nor the map/chart files (World 16): Asks.

## Read
`docs/studio/HOW-TO-WORK.md`; `docs/studio/areas/neighbours.md` top section; the header comments of the files above.

## Result   (fill in, then stop)
