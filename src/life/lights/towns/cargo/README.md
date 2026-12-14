# A trader's cargo

One cargo is one folder here, `<name>/`, found by its file names; nobody edits a list. A town's trader, on each
call, offers one deal per cargo installed: what she brings to sell first, then what she takes away, each by name.
With none installed (most rules' tests), she offers the two deals of before (`towns.ts` `drawDeals`).

## Adding one

1. Copy `_template/` (or `blocks/`) and rename the folder and its files to `<name>`, dropping `.txt`.
2. `<name>.rules.ts` default-exports `defineCargo({...})` (`src/empire/lights/neighbours/slots.ts`):
   - `name`: the folder's;
   - `way`: `'brings'` (she sells it) or `'takes'` (she buys it);
   - `good`: `'blocks'`, or `'a-load'` (a load of a good the player makes);
   - `deal(kit)`: the deal of one call, or null for none this call. The kit holds her town's `seed`, the
     call's number `call`, what she `wants` now, the player's `sellers` and `blockPrice(n)`. Chance only through
     `rand(seed, '<name>', call)`, so a call's deal is the same on every load. Today's price rules are
     `sellBlocks` and `buyLoad` (`src/empire/lights/neighbours/towns.ts`): call them with your numbers;
   - `crate`: `{ wood, mark }`, the crate's wood (a colour of the palette's wood ramp, `RAMPS.wood`) and what
     is stencilled on it (`'block'` or `'good'`), drawn by the towns' show.
   Pure, like any `*.rules.ts`: its numbers live in it.
3. A deal's kind is one of the rules' `Deal`s (`src/empire/lights-api.ts`): a new kind of deal is a change to
   the neighbours' core, not a cargo. Ask for it.
4. `<name>.lines.ts` only if it says something (nine languages, keys `<name>.<what>`).
5. `<name>.test.ts`: its deals for many seeds and calls (copy `blocks/blocks.test.ts`).

A deal done gives her town +4 standing; her trader leaving with nothing done, -3 (the core's, not the cargo's).
