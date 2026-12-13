# 03 the rules split by area                                                   (core)
Model: Opus   Branch: studio/platform/03-rules-split   From: lights/main at ca657242
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-split   No browser.

## What the studio gets
`src/empire/lights/empire.ts` (2,295 lines, edited by every area in the first build, the source of most
merge conflicts) becomes a thin assembler. Each area's rules and each area's tuning numbers live in that
area's own files, so two areas' builders never edit the same rules file.

## Done when
- The rules are in four area folders, `src/empire/lights/{home,sea,fighting,neighbours}/`, plus a small
  shared part (the save's shape, the clock, light and territory, gold's ledger) in `src/empire/lights/shared/`
  or left where it is. `empire.ts` only assembles them and is under about 300 lines.
- `tuning.ts` is split the same way; `tuning.ts` itself re-exports, so nothing that imports it changes.
- `src/empire/lights-api.ts` exports exactly what it exports now. No file outside `src/empire/` changes.
- **Behaviour does not change at all.** `node tools/digest.mjs | shasum` (the whole digest, Empire lines
  included) prints the same sum before and after: record both. Every test under `src/empire/` passes
  untouched, `sim.test.ts` included; tests move with their rules only if they must, and their bodies do
  not change. Typecheck and lint pass.
- The existing small files (`gold.ts`, `happiness.ts`, `chains.ts`, `towns.ts`, `raids.ts`, `war.ts`…) are
  moved into their areas where that is plainly right; say in the Result where each thing went and which
  calls cross from one area to another (those crossings are the contracts the director keeps).
- A `src/empire/lights/README.md` of at most 40 lines: the folders, what the assembler does, and how an
  area adds a rule without touching another area's files.
- Commit in steps (one area moved per commit), so a cut-off loses little.

## Yours to touch
`src/empire/lights/**`, `src/empire/lights-api.ts` (its exports unchanged).

## Read
`docs/studio/areas/platform.md` (top). The area list: Home is landfall, settlers, jobs, work and chains,
happiness, days and nights; Sea is sailing, finds, ships and the shipyard; Fighting is raids, cannon,
battles, squads, Mend, powers; Neighbours is towns, traders, standing, nations.

## Not in this order
Any change to a rule or a number. The shell, the scenes and the language files (order 04, after this).
Splitting `sim.ts` (it may stay whole and import from the areas).

## Result   (the builder fills this in, then stops)

**Done.** All four areas and the shared part have been moved. `empire.ts` went from 2,295 lines to 141 and now only assembles.

- **Digests.**
  - Whole: `11b2ee234e9d07f8cc27a608cccfa0c957eb1a74`, both before and after.
  - Free build: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, both before and after.
- **Tests.**
  - Before and after: `vitest --project unit src/empire` gave 33 files, 311 tests, all passing.
  - After every area I compared the list of passing test names with the baseline, and it was identical.
  - I also used a temporary key test (not committed) to compare the Empire's 95 members and their kinds (getter or function) after every area. They were identical each time.
  - No test bodies changed. Tests stayed where they were; only the import paths of moved files changed in 10 test files and in `sim.ts`.
  - Full `npm run typecheck` is clean, and `eslint src/empire` is clean.
- **Scope.**
  - No file outside `src/empire/lights/` changed, apart from this order.
  - `lights-api.ts` is untouched.
  - `tuning.ts` re-exports all 82 numbers. The numbers and their comments were moved byte for byte.
- **Where each thing went.**
  - `shared/`:
    - `state.ts`: the save's shape, `newState`, `readState` and `NATION_IDS`.
    - `context.ts`: `Ctx`, the one object every area reads and writes. It holds the former closure locals and every rule offered across areas.
    - `ledger.ts`: `coinOf`, pay, blocks, specials, prices and `allows`.
    - `progress.ts`: goal, nights and chapter.
    - `light.ts`: the great lights, the fire and `beaconLight`.
    - `look.ts`: `see()`, kept whole.
    - `clock.ts`: `tick()` and time away.
    - Moved here: `away.ts`, `blocks.ts`, `chapters.ts` and `own.ts`.
  - `home/rules.ts`: settlers, staffing, ripening and gathering, carrying, the sky and fire, spars, discovery and prizes, boats of settlers, teaching, the woodcutter, big days, sawpits and quarries (`cutTick`), and `happinessFactor`. Moved here: `chains.ts`, `discover.ts`, `gold.ts`, `happiness.ts` and `staff.ts`.
  - `sea/rules.ts`: the boat repair, finds, salvage, relighting and mending finds, the water, bridges, ships, yards, and sending a ship to trade.
  - `fighting/rules.ts`: raids, Mend, powers, barracks and squads, the fleet and flagship, assaults, expeditions, battles and forts. Moved here: `raids.ts` and `war.ts`.
  - `neighbours/rules.ts`: towns, meeting, the trader, deals and gifts, standing, joining, nations and their forts (`fortOf`, `nation`). Moved here: `towns.ts`.
  - Each area has a `tuning.ts`. `README.md` is 38 lines.
  - `empire.ts` keeps three things: building the context, the listeners (`on`), and `snapshot`. It still exports `createEmpire`, `newState`, `readState`, `LightsState`, `coinOf` and `happinessFactor`.
  - Left at the top level: `gold.ts`, as a one-line re-export because five files outside `src/empire` import it. `sky.ts`, `testing.ts`, `sim.ts`, `tuning.ts` and all tests also stay.
- **Calls that cross areas** (all are `ctx.<rule>()`, declared in `shared/context.ts`; the README lists them too):
  - The clock calls sea's `shipTick`. It then calls, in this order, home's `ripen`, `woodcutter`, `bigTick` and `cutTick`, fighting's `warTick`, neighbours' `traderTick`, fighting's `raidTick` and home's `boatDue`. It also calls home's `awake` and `restaff`.
  - The look calls home's `discover` and `restaff`, sea's `colOf` and `bridgeGold`, and neighbours' `townOf`.
  - The ledger's `allows` calls sea's `bridgeExtra`.
  - Progress calls home's `awake`.
  - Home calls neighbours' `dealDone`, `landingAt` and `townOf`.
  - Sea calls home's `restaff` and neighbours' `townOf`.
  - Fighting calls home's `awake` and `restaff`, and neighbours' `townOf`, `nation` and `fortOf`.
  - Neighbours calls home's `restaff`.
  - Every area calls the shared ledger, `checkChapter` and the lights.
  - Plain imports between areas:
    - `stanceOf` from `neighbours/towns.ts`, used by home, sea and fighting.
    - `fortNow` from `fighting/war.ts`, used by neighbours.
    - `look.ts` uses home's finders: `findLinks`, `findProducers`, `countWants`, `findWalks` and `homesFor`.
- **Traps.**
  - The context can't be called `c`, because many loops use a local `c`.
  - A rule declared as a `const` (`colOf`) must be installed after it is declared.
  - Installing only defines functions, so the install order cannot change behaviour.
  - The Empire is now merged from parts with `Object.defineProperties`, which keeps getters as getters. Its key order differs from the old literal. Nothing reads that order: the digest and tests are unchanged.
  - `ctx` is cast with `as unknown as Ctx`, so a rule that is declared in `Ctx` but never installed would only fail when it runs. Every rule is installed today.
- **Nothing was left in the assembler because it couldn't be moved.**
- **Asks.**
  - Fighting and Neighbours share the forts. `fortOf` and `nation` sit with Neighbours (nations), and the assault rules with Fighting. If the director wants forts owned by Fighting, it is a one-file move.
  - `shared/look.ts` (`see()`) is one large cross-cutting function. Splitting it per area is a behaviour-order question, so it is left for a later order.
