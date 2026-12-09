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

- **Tuned numbers.** Many numbers in `tuning.ts` moved a long way from the design's starting values (see
  the log at its top): purses hold half an hour of their rate (was 2 to 8 hours), late earners earn a fifth,
  Blocks cost 8, a Flag 20 000, a cog's keel 4 000, City needs 280 people and Capital 800. Anyone who copied
  a design number (a price tag, a sack size, a test) should read it from `tuning.ts`.
- `PURSE_HOURS*`/`PURSE_START`/`PURSE_SHOWN` became one object, `PURSE` (`hours`, `perWarehouse`, `max`,
  `start`, `shown`).
- **Calendar (session).** `tick(now, play)` moves `state.calendar` on by the play delta (under a minute a
  step). Calendar 0 is `CALENDAR_START` (= `SEASON.start`, a new town's second day of summer) in the year;
  `yearPosition(calendar)` and `harvestSeason(calendar)` are in `tuning.ts`. Please start the town's
  season clock at `CALENDAR_START + calendar / CALENDAR_YEAR` so the ledger's harvest year and the field's
  season agree.
- **focus() cost (session's ask).** A region's natural stock is worked out once per region (cached), and
  `bank()` writes a region's world as plain data only when it changed since the last bank.
- **Trading ships (voyage).** The hook is in `tick()`, marked `EMPIRE-HOOK(voyage)`: at the merge, import
  `advanceShips` from `./ships` and call it there. Chest purses (`chest@…`) are left alone by appraisal.
- **Requests.** Build requests now pick among the five smallest almanac buildings the island lacks
  (`buildableEntries`, smallest recipe first); harvest requests come only in the harvest season; a "fill a
  purse" request asks for half an hour of what that kind earns now. New ids for "The town asks": none.
- **Events.** `built: { entry, at }` (declared in `empire.ts` by module augmentation): the empire's first of
  an almanac building, for the unlock moment.
