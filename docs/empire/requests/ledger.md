# Ledger: changes outside my own files, and requests

## Added to `src/empire/api.ts` (optional fields only; nobody else has to change)

- `EmpireState.founded?: number`: play seconds when the settlers' Flag went up on home. Absent before.
  Home is "settled" exactly when it is set. Until the pieces owner adds the `flag` kind, home counts as
  founded at the first `see()` (so everyone can play before the Flag exists).
- `EmpireState.lessons?: { bought, fish, docks }`: progress of the first five requests.
- `SavedWorld.gen?: 1 | 2`: the world's `terrainGen`, so `loadWorld(saveWorld(w))` round-trips it.

## Extras on the object `createEmpire` returns (beyond `Empire`)

`createEmpire` returns `Empire & EmpireExtras` (exported from `src/empire/empire.ts`):

- `needs()`: what the next rank needs, each `{ id, have, want }`, for the first lines of "The town asks" (interface).
- `jobOn(on)`: the job frame says a job is under way (no raid is due, `mayLeave()` is false) (jobs).
- `mow(field, coins, at)`: one square of a wheat field mown; pays unless the field has paid all its squares this
  year of the calendar (design 10). Returns the coins paid (jobs).
- `landFish(kind, cm, worth, at)`: a fish landed: the fish book, the taper after ten a day, the pay. Returns the
  coins paid (jobs).
- `leftAll()`: every stock's left at once.
- `near(key)`: the keys of every purse within six squares of a purse with coins in it: what one tap collects (town).

Also exported: `grantRank(state, rank)` in `rank.ts` (the session's `&rank=` address), `pieceKnown(rank, piece, stock)`
(a Blocks kind's button: Tower, Arch and Light come at Village; the interface), `rankNeeds`.

## Outside `src/empire/`

- `src/rules/life/people.lib.ts`: new `householdOf(structure)` and `housedPeople(structures, skip?)`: the strip's
  people count, moved out of `src/ui/stats/watch.ts` so the empire (which may not import `src/ui`) counts exactly
  as the strip does. Marked `EMPIRE-REQUEST(ledger)`.
- `src/ui/stats/watch.ts` (interface's): now calls `housedPeople`. Same numbers; its test passes unchanged.

## After the first cut

- **Tuned numbers (second tuning, after 6.4 was corrected).** Purses are back to the design (2 h, +1 per
  warehouse, to 8). Blocks cost 12, a Flag 15 000, a cog's keel 10 000 (cargo 20), a galleon's 25 000
  (cargo 50), the container port earns 50, Town needs 95 people and Capital 1 800. The Town gift ship brings
  a Flag and Capital needs four islands, as the design now says. See the log at the top of `tuning.ts`.
  Anyone who copied a number should read it from `tuning.ts`.
- `src/empire/ships.test.ts` (voyage's): its pay test read cargo 8 and 20 as literals; it now reads
  `SHIPS.cog.cargo` and `SHIPS.galleon.cargo`, marked `EMPIRE-REQUEST(ledger)`.
- `advanceShips` is called from `tick()` (merged `empire/voyage`).
- `PURSE_HOURS*`/`PURSE_START`/`PURSE_SHOWN` became one object, `PURSE` (`hours`, `perWarehouse`, `max`,
  `start`, `shown`).
- **Calendar (session).** `tick(now, play)` moves `state.calendar` on by the play delta (under a minute a
  step). Calendar 0 is `CALENDAR_START` (= `SEASON.start`, a new town's second day of summer) in the year;
  `yearPosition(calendar)` and `harvestSeason(calendar)` are in `tuning.ts`. Please start the town's
  season clock at `CALENDAR_START + calendar / CALENDAR_YEAR` so the ledger's harvest year and the field's
  season agree.
- **focus() cost (session's ask).** A region's natural stock is worked out once per region (cached), and
  `bank()` writes a region's world as plain data only when it changed since the last bank.
- **Trading ships (voyage).** `tick()` calls `advanceShips`; chest purses (`chest@…`) are left alone by
  appraisal and emptied by `collect()`.
- **Requests.** Build requests now pick among the five smallest almanac buildings the island lacks
  (`buildableEntries`, smallest recipe first); harvest requests come only in the harvest season; a "fill a
  purse" request asks for half an hour of what that kind earns now. New ids for "The town asks": none.
- **Events.** `built: { entry, at }` (declared in `empire.ts` by module augmentation): the empire's first of
  an almanac building, for the unlock moment.

## Capital (design 6.4 as corrected): to the interface owner

- Two new ids in `needs()` for Capital: **`colonies-village`** (`have` of `want` 3: settled islands besides
  home that are villages in their own right: 35 people, a chapel, a shop and a wheat field on that island)
  and **`galleon`** (0/1: a galleon of the player's launched). They need lines in `needWords`.
- `RegionState.village?: { chapel, shop, wheat }` (optional, added by the Ledger): what the island held when
  it was last the focus; `villageOf(people, village)` in `rank.ts` is the test.

## Raids for real (after the first `&raid=now`)

- **To the town owner:** a looter goes only for purses worth the trip. `raid.take(key)` gives 0 for a purse
  holding under `RAID.sackPurseMin` (20) coins and the whole purse otherwise; `purseWorthLooting(amount)`
  in `src/empire/raids.ts` is the test. I made the smallest change in `src/life/raid/gold.ts` (the purse
  loop skips purses not worth it), marked `EMPIRE-REQUEST(ledger)`; take it over as you like.
  A treasury sack is 4% of the coins held when the raid was sighted (15 to 400), and the raid stops at 30%.
- **To the pieces owner:** `gate.allows` returns a Flag's `placeBlock` with `color` set to `state.colour`
  (the first house block the player placed) once there is one.
- **To the session owner:** `empire.debugRaidNow()` (on `EmpireExtras`, debug only, for `&raid=now`): a raid
  is due at once, the three minutes after arriving skipped. The rank must still be Village or more.
- **Inked at the start:** `newEmpireState` inks home and its eight neighbours. `src/empire/session/map.test.ts`
  (session's) expected only home; it now expects the nine, marked `EMPIRE-REQUEST(ledger)`.

## A keep guards the treasury (design 6.6)

- `raid.begun().limit` is 10% of the coins held at sighting while a sound keep (role `keep`, not damaged)
  stands on the focus island, else 30%.
- **To the interface owner:** a new `needs()` id, **`keep-hint`** (`have` 0 of `want` 1): a raid got away
  with coins and no keep stands. Show it as one line in "The town asks": "A keep would guard your coins".
  It goes once a sound keep stands.

## Settled at the integration (feat/empire, 2026-12-09)

- `&raid=now` calls `empire.debugRaidNow()` (src/empire/session/index.ts), so the three minutes after arriving are skipped.
- `keep-hint` has its line in `needWords`.
- `empire.test.ts`'s two tests broken by the natural pier pass on the merged tree.
- Retuned at the merge: a cog's cargo is 21 (was 20): the chart of 2026-12-09 made seed 8's route shorter and the trader's payback came to 3.09 days, over the window of 1.5 to 3.
- Added `bottleFound()` to `EmpireExtras` (the jobs' bottle).
