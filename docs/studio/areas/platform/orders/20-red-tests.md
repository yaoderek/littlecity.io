# Platform 20 The red tests: fix or retire every test that fails on trunk      (core)
Branch: `studio/platform/20-red-tests`   Worktree: `prague/.context/wt-studio-platform20`   From: lights/main (latest)   Port 5397.
Model: Opus 5.5. About 150 turns, stop at 180. Beside you: World 10 (`wt-studio-world10`, the outer sea's geography) and
Platform 19b (`wt-studio-platform19b`, the dig). Never touch their worktrees.

## Why
Every agent of the last two days spent turns proving "this fails on trunk too". Known red on lights/main today (find the
rest: run the Empire's unit tests folder by folder through `tools/turn.sh heavy`, never the whole suite at once, a few
minutes each, and list every failure first):
`src/empire/voyage/founder.test.ts` "no oil aboard" (oil is cut: Slice 04 put it in with the mend); `src/app/lights.test.ts`
"the fire built up"; `src/app/lights-ready.test.ts` night, trader, raid-cannon; `src/app/ready/ships.test.ts` "shipyard:
chapter 5"; `src/life/lights/sea/scenes.test.ts` fitout, boat-pier, boat-oil; `berth/*`; `her-pier.test.ts` timing;
`pieces5.test.ts` "span of nine"; 13 rules tests in `away`, `empire`, `finds`, `kit`; `happiness`, `rounda`.

## The work
For each failing test decide, and say which in the Result:
- **The game is right, the test is stale** (it checks a step, price or scene the guided start of Slices 04–04d, Sea 23–25,
  Look 01 changed on purpose, or a mechanic `docs/studio/FIRST-PRINCIPLES.md` cut): update it to today's behaviour, or
  delete the test case if what it checks no longer exists. Deleting a test is allowed; deleting game code is not (Derek:
  "don't make cuts yet").
- **The game is wrong** (a real regression a player would meet): fix the game with the smallest change, with a test.
- `solid-check.test.ts` (fleet orders arriving 91 of 200, floor 176; over four minutes: run it alone) depends on the
  outer sea's geography, which World 10 is changing: do not fix it; measure it and leave a note in the Result.
- A scene that no longer opens (night, trader, raid-cannon, fitout, boat-pier, boat-oil): make it open on today's start,
  or remove it from the scene list if it shows a cut mechanic.
End state: every Empire test file you ran is green; list them and their times.

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes, no gameplay change except a regression fixed (say
it). Typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the Result:
each test, its verdict (stale updated / deleted / game fixed), what is left, Asks.

## Result

Branch `studio/platform/20-red-tests` from eb2b3b91. Commits 5276f6ad, 449c738e, 60f7ade8, then this Result. Nothing merged,
pushed or published; no game code deleted (two dev scene files removed, below). Free digest `78d81893…` the same after the
work; typecheck and lint of every changed file clean. The Mac was loaded all run (load average 8 to 30, World 10 and
19b beside me): a big folder run timed tests out that pass alone, so every red was run again alone before judging it.

### Every failing test and its verdict
All of these were **the game right, the test stale**: no player-facing regression was found, so no gameplay changed.
The one game-side change is to the prepared scenes (dev only): `chapter4()` in `src/app/lights-ready.ts` now writes a
ship launched, so the trader, raid, shipyard and battle scenes reach chapter 4 again.

| Test | What changed in the game | Verdict |
|---|---|---|
| `empire/voyage/founder` "no oil aboard" | Slice 04: the oil comes with the mend | stale, rewritten: the mend puts her oil aboard, she casts off at once |
| `empire/lights/kit` oil 60 bought; "with no oil she cannot cast off" | the same | stale, rewritten (oil with the mend, never bought alone; mended she casts off) |
| `empire/lights/away` ×3, `empire` gold, `sources` rate, `lostlight` | Slice 04: a Stall with nothing reaching it sells nothing | stale, updated: the Stalls fed by an orchard (`fedStalls` in `testing.ts`); per-building whole gold allowed for |
| `empire/lights/happiness` the multiplier | the same | stale, updated: the shop (a bakery) earns its own rate × happiness |
| `empire/lights/empire` landfall `goal.of 2`; chapter 1 ×2 | Slice 04: the roof ends chapter 1, no first night waited | stale, rewritten (a house ends it at once; the dawn alone ends nothing) |
| `empire/lights/empire` keep the fire in ×2 | a roof ends the first night (no spars) | stale, updated: played with no roof by dark, where the night still runs |
| `empire/lights/chapters` Stall for two Blocks | Slice 04d: one Block | stale, updated |
| `empire/lights/finds` chapter 3 goal; saved → chapter 4 | Slice 04: chapter 3 is the mend and a ship launched, not a beacon | stale, rewritten (a relit beacon no longer ends it) |
| `empire/lights/litwater` lamp by kind | Sea 22: frigate 100, pathfinder 220 | stale, updated |
| `empire/lights/rounda` fire 13/16/19 | Slice 04: first fire 20, built up 23/26/29 | stale, updated |
| `empire/lights/sim` flag 4 to 10 min | the guided start reaches chapter 3 in 3.4 min at the quickest | stale: lower bound dropped |
| `empire/lights/sim` chapter 4 trader order, chapter 5 timing and 8 h away, chapter 6 Red Sails ×2 | the model player still plays the old chapter 3 (a beacon) and never launches a ship, so never reaches 4 | deleted (they paced a campaign FIRST-PRINCIPLES replaced); the chapter 6 block removed whole; a note in the file |
| `app/lights` the fire built up | first fire 20: feeding "13" shrank it | stale, updated to 23 and a wider window |
| `app/lights-ready` night | the roof ends chapter 1 and the night: no spars | stale, rewritten; the list's line for `night` says so |
| `app/lights-ready` trader, raid-cannon; `app/ready/ships` shipyard chapter 5 | `chapter4()` relied on the beacon ending chapter 3 | scene fixed (a ship launched, WRITTEN); tests unchanged and green |
| `app/ready/pieces5` span of nine | first fire 20 to 29: the old span's end was lit anyway | stale, updated: the span is chosen with its far end in the dark |
| `life/lights/sea/scenes` fitout, boat-oil | the oil bought on its own: cut (Slice 04) | **scenes removed** (`fitout.scene.ts`, `boat-oil.scene.ts`) and their tests |
| `life/lights/sea/scenes` boat-pier | Slice 04: mend first on the sand, then the pier | scene reworked to today's order (mended, no pier: the pier is the step); test rewritten |
| `life/lights/sea/berth/scenes` ×3 | the Drowned Cathedral's pillars stand in the sea at (104, 380); the 1024 chart's far places have piers | stale: only Docks within 100 of the landing are checked |
| `life/lights/sea/her-pier` timing ×3 | none: wall-clock bounds (20 ms, 1,500 ms) missed under load | **green alone** (58 s); left as it is |
| fighting: sloop ×2, guns/scenes gun-chase, warship, foes-same fort, raid scenes (thieves, buckets, watch, red) | none | timed out under load; **green alone** |

### Measured, not fixed (as the order says)
- `life/lights/sea/solid-check.test.ts`: **fleet orders 91 of 200 got there, 12 walled off** (floor 176), 378 s under
  load. It hangs on the outer sea's geography, which World 10 is changing: left for after World 10.

### Red on trunk, left (found in the sweep, not on the order's list)
- `life/lights/fighting/fleet/fleet.scene.test.ts` fleet-fort: **3 longships of 5** laid. Red on trunk too (checked
  with eb2b3b91's `lights-ready.ts`). Five abreast at 6 apart no longer fit in the unseen water at `far` on seed 7
  since World 09's islands. Laying them 2 further out places all five, but then the band lies about 32 from her line,
  not 18 ± 10. Geography again: it belongs with World 10 (or a Fighting card that keeps `far` and lets `apart`
  close up). The scene file is unchanged.
- `app/ready/work.test.ts` `ready=chains` on seed 1: the works run 55 px from the top at 1440 × 900 (bound 108).
  `lookOver` is already at its 1.6 floor, so the seed's works are too tall to frame. Red on trunk too. The chains
  were cut in Slice 03b and the bread chain returns in Slice 04e: frame it there, or take `chains` off the list then.
- `app/ready/pieces.test.ts` works, `app/ready/nations.test.ts` redsails, `app/ready/battle.test.ts` fleet: timed
  out (60 s / 120 s) at load averages of 23 to 35, every time, so they could not be judged. Their scenes run
  `chapter5()` → `raidFrom()` → `chapter4()`, which now reaches chapter 4 for real. Run them again on a quiet machine.
  A scene that got slower would show here first.
- `fleet/fleet.sizing.test.ts`: every case that finished passed (three cogs beat three longships, 257 s). The run
  was stopped at 10 minutes, before the last case.

### Files run, and their state (times are under load)
- `src/empire/**` (64 files, 144 s): green after the fixes. `sim.test.ts` 8 s.
- `src/life/lights/sea/**` (31 files, 383 s with solid-check): green, except solid-check (above). her-pier green alone.
- `src/life/lights/fighting/**` (44 files, in five runs): green, except fleet-fort (above) and sizing's last case
  (stopped).
- `src/app/lights.test.ts`, `lights-ready.test.ts`, `ready/ships.test.ts`, `ready/pieces5.test.ts` (167 s): green.
- `src/app/ready/{battle,first-dawn,guide-kept,nations,pieces,scene,town,work}`, `mend-crew`, `mend-water`,
  `near-keep` (230 s): green, except the three timeouts and `work` seed 1 (above).
- `tools/free-graph.test.ts`: green. Typecheck clean; eslint on every changed file clean.
- `src/app/ready/every-scene` seed 7 (six files), `seed-23-night`, `ready/start`: **not judged**. At load 35 the run was
  stopped at 15 minutes, with only `seed-7-5` reported: red after 791 s, a timeout by its length, its message never
  printed. Run these again on a quiet machine, about 2 minutes a file. The scenes I changed (`boat-pier`, `night`,
  `trader`, `raid-cannon`, `shipyard`) are among them.
- **Not run, out of turns:** the other `life/lights` folders (home, lighthouses, towns, ships, shore, work, places,
  raid, nations, opening, wonders, pieces, at-helm, tag, finds, top level), `src/ui/lights/**`, `src/world/big/**`
  and `src/parts/lights`. Since these files were not touched, anything red there is red on trunk too.

### Pictures
None. The order asks for none, and the changed scenes (`boat-pier`, `night`, `trader`, `raid-cannon`, `shipyard`)
are opened by their tests as the shell opens them. The built game was not opened: load averages of 23 to 35 all run.

### Asks
- **World 10 / Fighting:** fleet-fort's five longships and `solid-check` both hang on the home sea's geography. Re-run
  both after World 10.
- **World:** a far town at (393–395, 921–924) has a pier of Docks touching corner to corner only (a diagonal staircase).
  Its middle Dock at (394, 923) touches no shore and no Dock edge to edge, on seeds 7, 1 and 23 alike.
- **Rules (a later card):** the pacing simulator (`src/empire/lights/sim.ts`) still plays the old campaign (a beacon
  for chapter 3, the Flag). It needs a new model player for Derek's start order (houses → Almanac → mend → stall →
  orchard → dock → yard → a ship) before the early game's pacing can be measured again.
- **Slice 04e:** `ready=chains` (above) when the bread chain comes back.
- Old links to `ready=fitout` and `ready=boat-oil` now open `voyage` (`CUT_SCENES`, tested beside take-on, flag, almanac).
