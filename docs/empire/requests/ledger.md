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
