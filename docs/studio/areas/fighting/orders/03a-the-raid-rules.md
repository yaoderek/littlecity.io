# 03a the raid, by the rules            (core)
Model: Opus   Branch: studio/fighting/03a-the-raid-rules   From: lights/main at 3bd95322 or later
Starts: now. May run beside 02a. Browser: no. Its seen half is 03b.

## What the player gets
A raid she can read and that ends: a bell a minute before they beach, a line that says which shore, raiders
ashore a minute at most, and a last line the moment the last of them is gone. The rules decide the whole
raid as a list of times before a single raider is drawn, so the screen only has to keep to it.

## Done when
- **The raid is a plan**, a pure function in a new file `src/empire/lights/fighting/raid-plan.ts`:
  `planRaid({ seed, id, first, raiders, ships, beach, buildings, treasury })` answers every time in it.
  Life hands in the beach point, her buildings within 14 columns of it (id, where, squares) and where her
  gold is kept; the rules hand back, for each longship and each raider: when the keel touches, which
  building he goes for, when he reaches it, when it catches, when he is back aboard, when she pushes off.
  - The bell rings 60 s before the first keel touches (`RAID.unwarnedLead` 25 → 60). A friendly town's
    warning comes 30 s before the bell (`RAID.warnedLead` 60 → 90): a line and nothing else.
  - Raiders go in pairs, one building a pair, the nearest to the beach not yet taken by another pair; the
    first raid's three go for one building together. No building farther than 14 columns from the beach.
    One pair of every raid after the first goes for the gold instead if it lies within 14 columns.
  - They walk 1.5 columns a second over 1.3 times the straight distance. A torch is at the eaves 6 s before
    the building catches. A raider who cannot be at his building by his time turns back and fires nothing.
  - A horn 45 s after the first keel touches turns every raider for his ship. A longship pushes off 3 s
    after her last raider is aboard and never later than 60 s after she touched.
  - Gold: only by the pair that reaches it; 10% of what she holds, 50 at most, 15 at most the first time
    (`RAID.stealShare`, `stealMax`, `firstStealMax`: unchanged).
- **Stopped raiders.** `stop(plan, who, at, how)` answers a new plan: a raider thrown in the sea or driven
  back before his building catches does not fire it (a pair fires with one man left; with none it does not);
  a longship sunk before she touches lands nobody. 04a and the hand at a gun call it; nothing else changes
  a plan.
- **The shore has a name.** The plan says which of her buildings stands nearest the beach point within 12
  columns (its kind), or none. Lines in nine languages: "Raiders! Striped sails off the shore by the
  {piece}." and "Raiders! Striped sails off the empty shore."; with a warning, 30 s earlier, "{town}
  warns: raiders are out."
- **When.** As today (`RAID.afterFirstDeal`, `every`, `touchedWithin`), and held: the time to the next raid
  does not run while a hold is on, and is never under 30 s when the last hold lifts. One new `Empire`
  member, `holdRaids(why, on)`; 03b, 05b and 06b call it for "away from the town", "at a helm" and "in a
  fight". A raid due in the night waits for morning (read the day from the context; add no clock).
- **The end.** The raid is over at the plan's last time: the last raider aboard, thrown in or sunk. `raidOver`
  takes the plan's outcome and answers what the line says, in this order: what was saved ("Beaten off: 1
  ship sunk, 2 raiders in the sea." / "They never reached the mill."), then what was lost ("Burnt: 2
  buildings. Taken: 15 gold." / "Nothing lost."). The first raid that burns anything adds "Mend: Tools,
  Mend, tap the ruin." A raid never reported over closes after 180 s (`RAID.staleAfter` 300 → 180).
- **Losing.** Only buildings burn. A burnt building's people are not gone: they are counted asleep by a
  fire and come back when it is mended (a test: people before the raid = people after the mend). Its gold
  stops until then. `mendPrice` and `payMend` refuse while a raid is on (`raiding` not null). Mend's price
  is unchanged. A test proves the first raid lost outright costs 2 blocks and at most 15 gold.
- **The interrupted fix** on `lights/3-defence-b` (read it with `git diff lights/main...lights/3-defence-b`,
  switch no branch): take from it only what a plan still needs, and list in the Result what you took and
  what the plan made needless.
- **Tests** beside each file: over 300 seeds and every raid size, no longship is ashore over 60 s, no raid
  runs over 125 s from bell to end, no pair fires two buildings, the first raid fires one; `stop` at every
  step; the hold; the night; old saves (one mid-raid) load and close without loss; the lines' keys exist in
  nine languages.
- Targeted tests pass (`src/empire/lights/fighting`, `src/empire/lights` tests that name raids,
  `src/life/lights/raid`), typecheck and eslint clean on your files, the Free build line unchanged.

## Yours to touch
`src/empire/lights/fighting/` (`raid-plan.ts` new, `raids.ts`, `rules.ts`, `tuning.ts`, tests); the raid's
members in `src/empire/lights-api.ts`; a new `src/life/lights/raid/raid.lines.ts`; `src/life/lights/raid/`
(`pay.ts`, `ledger.ts`, their tests) only where `raidOver` changed. Not `raid.system.ts`, not
`src/life/raid/**`, not `src/life/cannon/**`: those are 03b's and 04b's.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. `src/empire/lights/README.md`.
`src/empire/lights/fighting/rules.ts` (the raid's part) with `tuning.ts`.

## Not in this order
Anything drawn or heard (03b). What a Cannon, a castle or a squad does to a plan (04a). Assaults: leave
`ASSAULT` and the nations' forts as they are; they become kinds of raider in 07.

## Director's notes (2026-12-13, at the start)
- The day: the rules are told the sky by `sky(part, progress)` (`src/empire/lights/shared/context.ts`),
  and `nightPassed()` is there already. If the part of the day is not readable from the context, add the
  one line that makes it so and name it in the Result; add no clock.
- Raids wait while she is away from the town, at a helm or in a fight: agreed (the design: enemies attack
  only while she is playing and looking). The longer leads (60 and 90) are agreed.
- 02a runs beside you and also adds lines to `src/empire/lights/fighting/rules.ts` and
  `src/empire/lights-api.ts`. Keep what you add to those two as whole new lines where you can, so the
  join is clean. Old saves: one saved mid-raid must load and close with nothing lost (your test names it).
- Port: none (no browser). Worktree: `.context/wt-studio-raid`.

## Director's notes (2026-12-13, after the merge at `bac4c991`)
- Changed on the trunk (`d10a8dac`): a save made mid-raid no longer closes the raid as seen off (that
  answered chapter 4 by reloading at the bell, and broke two pacing tests). It is called off, nothing lost,
  not counted, and comes again `RAID.afterCalledOff` (120 s) after she is back.

## Result   (the builder fills this in, then stops)
Say first: `planRaid`'s and `stop`'s exact shapes, and the names of `holdRaids` and the lines.

### The shapes (src/empire/lights/fighting/raid-plan.ts, pure, plain data)

- `planRaid(input: RaidPlanInput): RaidPlan`
  - `RaidPlanInput = { seed, id, first: boolean, raiders, ships, beach: {x,z}, buildings: RaidBuilding[], treasury: {x,z} | null, warned?: boolean }`
  - `RaidBuilding = { id: string, kind: string, x, z, squares }` (squares: how many of its squares can burn).
  - `RaidPlan = { input, stops: RaidStop[], warning: -30 | null, bell: 0, lands: 60, horn: 105, end, shore: {id, kind} | null, ships: PlannedShip[], parties: PlannedParty[], raiders: PlannedRaider[] }`. Every time is seconds after the bell.
  - `PlannedShip = { ship, touches, pushesOff: number | null, sunk: number | null, done }`
  - `PlannedParty = { party, ship, men: number[], aim: {building, squares} | {gold: {x,z}} | null, reach, torch, catches, takes }` (null when it never happens).
  - `PlannedRaider = { raider, ship, party, lands, reach, catches, turns, aboard, fate: 'aboard' | 'sea' | 'sunk', done }`.
- `stop(plan: RaidPlan, who: { raider: number } | { ship: number }, at: number, how: 'sea' | 'back' | 'sunk'): RaidPlan`. It answers a new plan, worked out again from the input and every stop so far. A duplicate stop or a stop of nobody answers the same plan.
- `outcomeOf(plan): RaidOutcome = { first, ships, sunk, inSea, burnt: {id, kind, squares}[], spared: {id, kind}[], stolen }`. Life passes this to `e.raidOver(id, outcome)`. The old `{repelled, burnt, stolen}` report still works.
- `endLine(outcome, gold, firstBurn): RaidSaid[]`. `raidOver` answers it as `said`.
- `e.holdRaids(why: string, on: boolean)` is a new Empire member. The holds are named (`'away'`, `'helm'`, `'fight'` …) and are not saved.
- `e.mendPrice(squares)` answers `{ blocks, gold, raid?: true }`. `e.payMend` answers false while a raid is on.
- The `raid` event now also carries `first?` and `warnedBy?` (the friendly town's name).
- The lines are in `src/life/lights/raid/raid.lines.ts` (`defineLines('raid', …)`, nine languages):
  - The bell: `raid.warns` {town}, `raid.sails` {piece}, `raid.sailsEmpty`.
  - The end: `raid.beatenOff` {what}, `raid.shipsSunk` (n), `raid.inSea` (n), `raid.and`, `raid.neverReached` {piece}, `raid.burnt` (n), `raid.taken` {gold}, `raid.nothingLost`, `raid.mendHow`, `raid.join`.
  - Mend: `raid.mendLater`.
  - `sayRaidEnd(said, pieceName)` in `src/life/lights/raid/ledger.ts` puts `said` into words.

### Done (and the test that proves it)

- The plan. The bell is 60 s before the first keel, the friendly warning 30 s before the bell (`RAID.unwarnedLead` 60, `warnedLead` 90). Raiders go in pairs for the nearest buildings not yet taken, within 14 columns; the first raid is one party for one building. One pair of every later raid goes for the gold within 14. They walk 1.5 columns a second over 1.3 times the way, the torch is at the eaves 6 s before the catch, and a raider late for his time turns back and fires nothing. The horn is 45 s after the keel. A ship pushes off 3 s after her last raider is aboard, never later than 60 s ashore. Gold is 10% of what she holds, 50 at most, 15 at most the first time. Proved by raid-plan.test.ts: "over 300 seeds and every size…", "the bell 60 s before the first keel…", "pairs go for the nearest buildings…", "one pair of every raid after the first goes for the gold…", "a longship pushes off 3 s after…", "a raider who cannot be at his building by his time…", "the first raid burns at most 2 blocks of squares" and "a broken input never throws".
- `stop`. Proved by "at every step of every raider, both ways", "a longship sunk at every step", "a pair with nobody left fires nothing", "a second stop of the same one…" and "a stopped plan is the same plan worked out again…".
- The shore's name within 12 columns: "the shore has a name only within 12 columns".
- When. Holds stop the clock to the next raid, and it is never under 30 s when the last hold lifts. A raid due at dusk or in the night waits for morning. No clock was added: Fighting wraps home's `ctx.sky` inside `installFighting`, so no context line was needed. Proved by raid-rules.test.ts "the time to the next raid does not run while a hold is on…" and "a raid never sets out at dusk or in the night…".
- The end. `raidOver(id, outcome)` answers `said`: what was saved, then what was lost, then the Mend hint on the first raid that burns anything. The Fighting bag `@fighting.burnt` remembers that first burn. A raid never reported closes after 180 s (`RAID.staleAfter`). Proved by "raidOver takes the plan: the line says…" and ledger.test.ts "what was saved, then what was lost, then the Mend hint" and "every line endLine can answer is said, in every language…".
- Losing. Only buildings burn. A burnt house's people stay in the town and come back awake when it is mended. Mend is refused while a raid is on, and pay.ts says "Mend once the raiders are gone." The first raid lost outright costs 2 blocks and at most 15 gold. Proved by "only buildings burn: a burnt house's people…", "Mend is refused while a raid is on…", ledger.test.ts "Mend waits while raiders are here" and "the first raid lost outright costs 2 blocks…".
- Old saves. A save made mid-raid opens with the raid on and closes it on the first tick with nothing lost: gold, blocks and people are as they were. A broken `@fighting` bag never throws. Proved by "a save made mid-raid opens and closes with nothing lost" and "a broken or missing bag of Fighting's never throws".
- The lines' keys are in nine languages: src/i18n/content.test.ts passes with raid.lines.ts in it.
- Typecheck is clean, eslint is clean on my files, and the Free build line is still `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.
- Commits: c00f7648 (the plan, `stop` and the tuning; `stop` went in with the plan rather than in its own commit), 86f84bf2 (the hold, the night and the mid-raid save), 9ed57b1c (the end line and losing).

### The old fix (`lights/3-defence-b`)

- Taken as ideas, now in the plan:
  - the horn 45 s ashore;
  - one deed for each raider;
  - the first raid going for one building;
  - the bell before the sails show.
- Made needless by the plan: the runtime `oneDeed`/`deedsDone` counting, the `launchIn`/`WARNING`/`APPROACH` timing, `watchShips` and the alarm timer. Their screen side belongs to 03b.
- Not taken: `keepOff` and `CLEAR_OF` (the screen's, for 03b), and `scratch.test.ts`.

### Not done

- The screen side. Nothing yet calls `planRaid`, `stop`, `raidOver(id, outcome)` or `holdRaids`. `raid.system.ts` still reports the old `{repelled, burnt, stolen}`, which keeps working. `{piece}` in the lines is to be filled by 03b with the screen's kind name, and the `raid.warns`, `raid.sails` and `raid.sailsEmpty` lines are not yet shown anywhere.

### Traps

- The rules do not keep the plan; life does. So a save made mid-raid has no plan to resume, and it closes at once with nothing lost. This is by design.
- The first raid has no gold pair, so the plan never takes gold on the first raid. The 15-gold cap is reached only through the old report path.
- The first raid burns at most 6 squares (`RAID.firstBurnBlocks` × `MEND.squaresPerBlock`). That is why it costs exactly 2 blocks.
- Holds are not saved. Whoever sets a hold must set it again after a load.
- Raids now wait for morning. Tests that play to a raid must play on through the night.
- `raidEnded` is unchanged. The end line comes back only as `raidOver`'s `said`.

### Asks

- I edited `src/empire/lights/raids.test.ts`, which is outside my list, to make it pass. Only its `playTouched` helper changed: it now plays on in 5 s steps while a raid is due, so a raid due in the night is played on to morning. No test's expectation changed.
- 03b should:
  - call `planRaid`, then `stop` for each sinking, retreat or fall into the sea, then `raidOver(id, outcomeOf(plan))`;
  - set `holdRaids('away' | 'helm' | 'fight', on)`;
  - show the bell line from `plan.shore`, and the warning from the event's `warnedBy`.
- `src/ui/lights/words.ts` `raidEndLine` could use `loss.said` with `sayRaidEnd`, and `lossOf` in `src/ui/lights/raid.ts` could drop its own wording. Both files are in `src/ui/lights/`, which is not mine.
