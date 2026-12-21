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

**Done.** Hail→join now completes from the Missions, seeds 7 and 12, at the helm and ashore.

Why "Hail Haverstock" was broken (each root cause, its fix, its test):
1. **"Ask <town> to join" never came.** Joining needed *friendly* (50); a hail gives 35 (neutral), a town day drifts her back
   toward 25, and only town-1 has a trader whose deals warm her (towns 2 and 3 could never join). After E the step simply
   vanished. Fix (`src/empire/lights/neighbours/rules.ts` `joinWhy`): she may be asked unless *wary* of her; her hail
   now says her terms when not wary. Tests: `neighbours.test.ts`, `sea/acts/{join,towns}.test.ts`, `towns/hail-join-chain.test.ts`.
2. **The step never ticked.** Its id was the town's and it was gone from the story once hailed, so the logbook could not
   read it as done. Fix: ids `town-<id>:hail|join|mole`, done read from the rules (`towns/town-step.ts` `townStepDone`,
   used by `guide/todo.ts todoDone`). Tests: `towns-todo.test.ts`, chain test.
3. **At the helm the Missions never showed it** (the helm card listed fights only), so the player sailing to her had no
   line. Fix: the helm Missions list the town step with "Sail to her pier and press E." under it, and strike it through
   when done (`helm-missions.show.ts`, `town-step.ts townTodo`). Seen in the built game (pictures below).
4. **A tap on the line did nothing** (`steps: []`). Fix: the guide's `town` step (never said by itself): "Take the helm,
   sail to Haverstock's pier and press E to hail her." / the join's words, the hand on her banner, else the boat.
   Test: `chapter4-steps.test.ts`; seen ashore.
5. **One town with nothing to do hid the rest** (only the nearest town in sight was looked at: a wary one, or the Mole
   town whose light cannot be lit yet, left no line at all). Fix: `start.ts` notes every town in sight by distance and
   the first with something to do is listed; the Mole relight only while that light may be relit (or is short of gold).
   Test: `towns-todo.test.ts`.
Not a fault: the word, the ring and E at her pier worked (reach and pier fine on seeds 7, 12, 1, 3; probe sailed by water).

Steps in Derek's order (OK = read against its rules and its existing tests pass; walked in the browser where said):

| Step | Result |
|---|---|
| Place a house, another house | OK |
| Check the Almanac | OK |
| Mend your boat (first mission) | OK |
| Market stall anywhere | OK |
| Orchard for the stall | OK |
| Bread chain (field, Windmill, bakery) | OK |
| Fell a tree | OK |
| Build a dock | OK (listed from chapter 2 as a later line; ticks once mended and docked) |
| Set sail and explore | OK |
| Shipyard parts, Build a ship, Take the helm, Grow your shipyard | OK |
| Sail out to the wreck / dead lighthouse | OK but never seen: launching a ship turns chapter 4, which marks it done |
| A trader will come / Tap her bubble | OK |
| Set a Cannon by the shore | **fixed**: never finished; done once a Cannon stands |
| Mend what the raid burnt | **fixed**: stayed the first line for good; done once its ruins are mended |
| Hail <town> | **fixed** (2–5 above); browser, seeds 7 and 12 |
| Ask <town> to join: 800 gold | **fixed** (1); browser, seed 7 (ready=join) and the chain test both seeds |
| Relight The Mole Light: <town> joins you | **fixed**: hidden while that light cannot be relit |
| Fish here | **fixed**: listed without a net; now only with a net aboard (`fishing.show.ts fishingTodos`, `fishing-row.test.ts`) |
| Buy a fishing net | OK (browser) |
| First fights (red pair, Grey navy, towers, kraken, Iron city), whirlpool, storm, dolphins | OK: each row only while its thing is in sight (their owners' rules); not walked in the browser |
| The lighthouses | **still missing**: after chapter 3 no Missions line names the next lighthouse (see Asks) |

Prepared scene `?empire=new&ready=hail-from-missions` (from `trader`: town-1 unmet, her water seen, at the helm 14 columns
off her pier, out of reach). Pictures (built game, 1440 × 900), in `.context/nb09/` of this worktree:
`s7-1-helm-missions.png` (helm Missions "Hail Haverstock"), `s7-2-pier-hail.png` (her pier's "Hail Haverstock" E),
`s12-3-hailed-tick.png` ("Hail Saltash" struck through, "Ask Saltash to join: 800 gold" on her pier and in the list),
`s7-4-ask-to-join.png`, `s7-join-1-join-word.png`, `s7-join-2-joined-tick.png` ("Haverstock is yours"),
`s7-5-ashore-tapped.png` (ashore line tapped: the note and the hand). They read cleanly at the usual zoom.

Tests run (all pass): `towns/hail-join-chain.test.ts` (seeds 7, 12: sail by water from the scene, E hails, tick, short of
gold E says so, play on to 800, E joins, tick), `guide/{towns-todo,chapter4-steps}.test.ts` and the rest of `guide/`,
`empire/lights/neighbours/`, `sea/acts/`, `sea/fishing/`, `sea/shop/`, `towns/kinds`, `towns/hail-light`, `mole.test.ts`,
`war.test.ts`, `i18n/content.test.ts`; with LC_FULL=1 `towns/join.scene.test.ts`, `towns/hail.test.ts`,
`hail-lights.scene.test.ts`. `tsc --noEmit` and eslint on every changed file clean. Free digest still `78d81893…`.
`perf:edit` not run: nothing on the edit path (the helm row is a few lookups a frame; the burnt look is once a second).
Saves: no saved shape changed; a hailed neutral town in an old save is simply askable now.

Traps: `townInSight()` is now the first of a list (`noteSighted` takes ids nearest first). Scene and chain tests that boot
a world are slow (~30 s a seed).

Touched outside "Yours" as the rules of a step fixed: `src/empire/lights/neighbours/rules.ts` (+ its test),
`src/life/lights/sea/acts/{join,towns}.test.ts` (assertions of the old friendly-only join), `src/life/lights/sea/fishing/fishing.show.ts`.

Asks:
- Platform: add `src/life/lights/towns/hail-join-chain.test.ts` to `FULL_ONLY` in `vitest.config.ts` (it boots two worlds).
- Lighthouses/Slice: a Missions line for the next lighthouse that can be relit now, from chapter 4 (`sail-out` is done
  the moment a ship launches, so none is ever listed).
- Sea: at her pier the join row's hint still says "Sail to her pier and press E." (harmless); "Fish here" rows sort by
  their shoal, which can put them above the town at her pier.
- The scene starts from `trader`, a staged chapter 4 without a shipyard, so ashore it also lists "Build a shipyard".
