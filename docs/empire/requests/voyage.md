# Requests from Voyage

## Done in another owner's file (smallest change, marked)

- `src/empire/empire.ts` (ledger): the tick's `EMPIRE-HOOK(voyage)` now calls `advanceShips(s, chart, now)`
  from `src/empire/ships.ts`, as the hook asked.
- `src/empire/api.ts`: `ShipState.route` gains an optional `owed` (a call at a foreign port means the next
  call home pays double, design 8.4). Optional; nobody else reads it.

## For the ledger

- `src/empire/empire.test.ts`, "a run places as many as stock allows" and "left is always owned less the
  census": they expect home's natural stock to be empty (the step-0 stand-in chart). The real chart gives
  home its natural pier of three docks (design 6.4, Landing), so `natural.blocks` is 3 and three more Blocks
  can be placed before the count goes down. The tests want updating, not the rule.
