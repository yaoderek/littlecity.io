# 12c every home lived in the moment it stands            (fix card, rules; no browser)
Model: Opus   Branch: studio/home/12c-every-home-lived-in   From: lights/main at f31f9cec or later
Starts: now. Browser: no (tests only; Sea 16h has the browser on 5343). About 50 turns: stop at 70, Result written.

## Why
Derek, 2026-12-13: "If I build a mill, I should just start getting money." No place waits for people (Home 12,
12b). Home 03b's reach rule (`src/empire/lights/home/reach.ts`) still leaves a home that no walk reaches from the
first town's pier empty: its people wait at the pier, "with no home", until a boat carries them (`embark`,
`land`). Nothing on screen says so; the island's cottages in `ready=over-the-water` smoke as if lived in. That is
the hidden gate Derek threw out. The director's ruling: a home is lived in the moment it stands, wherever it
stands. Sea 09 (settlers ferried) is retired with this card.

## What the player gets
A home built anywhere fills in the order built, as any home does; its wishes and what it eats count from the
first second. Nothing changes for a home a walk reaches.

## Done when
1. `reached(home)` is true for every home; `lived()` and `filled()` fill every home in the order built, by the
   town's people. `unreached()` returns `[]`. `embark`, `land` and `carrying` stay on the API so nothing breaks,
   as calls that change nothing that matters: `embark` takes nobody (returns 0), `carrying()` is 0. Keep the
   save's `reach` bag readable: an old save with people `carried` has them back in the town (not lost), and the
   bag is never written again with anyone carried.
2. Remove the code no longer needed (the walk from the pier, the landed places as a gate) where nothing else
   reads it; `LANDED_REACH` and `LANDING_NEAR` go only if nothing else uses them (grep; Sea's landfall may).
   `walkOut` from `hands.ts` stays if anything else uses it.
3. Tests: the reach tests changed to say the new rule (a home on an island, no bridge, is lived in at once; an
   old save with 3 carried keeps its people and fills its homes). `src/empire/lights/home`, `src/app/ready`
   (every-scene included), `src/life/lights/sea`, `src/empire/lights` targeted runs pass; typecheck; eslint on
   your files; the Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.
4. In `docs/studio/areas/sea/orders/09-settlers-aboard-and-ashore.md`, add one line under its title: "Retired
   2026-12-14 by Home 12c: every home is lived in the moment it stands."

## Yours to touch
`src/empire/lights/home/**`, `src/empire/lights-api.ts` (the reach calls' comments only), `src/app/ready/work.ts`
and `src/app/lights-ready.ts` only where they call `unreached`/`embark`/`land`, their tests, the Sea 09 order's
one line.

## Read
`docs/studio/HOW-TO-WORK.md`. `src/empire/lights/home/reach.ts` whole. Home 12's Result
(`docs/studio/areas/home/orders/12-no-workers.md`).

## Not in this order
Anything drawn. The ferry. Who walks where (the crowd).

## Result   (the builder fills this in, then stops)
