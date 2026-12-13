# 05b a route's gold follows the new gold                                            (core)
Model: Opus   Branch: studio/platform/05b-routes   From: lights/main at 2b5bd920 or later
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-routes
Starts: now. May run beside every order (numbers, the pacing model, their tests). Browser: no.

## Why
Home's order 03 cut every income to 0.35 and made time away pay only what the tills hold. One income was
missed: a ship on a route (`SHIP_ROUTE.rate`, 1.2 in `src/empire/lights/sea/tuning.ts`). One cog on a
route takes a town from 1.3 gold a second to 4.5, and eight hours away at chapter 6 pays about 30,000:
both against Home's design. Order 05's Result (this folder) has the measurements; read it first.

## What the player gets
A ship on a route is a good raise, not the whole economy: the town's own work stays worth doing after
the first cog. Coming back after a night away pays a full strongbox, never a fortune.

## Done when
- **A route's rate is cut with the rest**: 0.42 a ship (1.2 × 0.35), or the nearest number that leaves a
  first cog on a route worth between a quarter and a half of the town's own gold where it is first
  offered. Port and quay rates the same way if 03 missed them too: list every income you find, its old
  and new number, and say which were already cut.
- **Time away pays a route only what its quay holds.** Find how a till is capped (`home/`, order 03's
  Result: 40 loads) and express it in minutes of its producer. A route's quay holds the same minutes of
  that route, no more, in the same way and the same place in the code if it fits; on return it pays in
  with the tills. Eight hours away at chapter 6 then pays between 3,500 and 8,000 on seed 1; set the
  bound in `sim.test.ts` to what the design gives and say the number. An old save opens with its routes
  and gold as they were and no error (a test from a save fixture with a route).
- **The pacing bounds for chapters 5 and 6 hold as written** (`sim.test.ts`, all three players, 20
  seeds): chapter 5 in 40 to 70 minutes; the Red Sails beaten 50 to 90 minutes after by 3 cogs and 2
  squads; never stuck; no stretch over 30 seconds idle. Re-set only what must move for that: the squad,
  the galleon, the barracks, the cog if it must (each 30 seconds to 15 minutes of income where first
  offered; the galleon under 40 minutes of an 80-people town with its routes; round numbers; every order
  of dearness kept). Chapters 1 to 4 must read exactly as in 05's Result: nothing before the first ship moves.
- **A table in the Result**: each number old and new with its time at the income where first offered,
  the town's gold a second before and after its first route, and seed 1's readings for each player
  against each chapter 5 and 6 bound and both away bounds.
- Targeted tests pass: `src/empire`, `src/life/lights`, `src/app`. Typecheck and eslint clean on what you
  changed. The Free build line unchanged.

## Yours to touch
`src/empire/lights/sea/tuning.ts` (rates and ship prices), `fighting/tuning.ts` and `shared/tuning.ts`
(prices only), the file where time away is paid (the smallest change; name it), `src/empire/lights/sim.ts`
only where the model player is wrong about the new rule, `sim.test.ts` for the chapter 6 away bound, and
any test or `*.scene.ts` that holds a changed number.

## Read
`docs/studio/HOW-TO-WORK.md`. Order 05's Result beside this file. The Result of
`docs/studio/areas/home/orders/03-what-goods-are-for.md` (the tills). `src/empire/lights/sim.ts`.

## Know
- The simulator through chapter 6 takes a minute or two: `tools/turn.sh heavy`, one group at a time
  (`-t 'chapter 5'`) while tuning, all of `sim.test.ts` once at the end.
- Lighthouse prices (`lighthouses/tuning.ts`) are the director's: do not change them. Numbers 7 to 10 and
  the Great one will be set from your table, so give the gold a second of a town with one, two and three
  routes at 80 people.
- Other agents are at work on Sea's screen, Home's opening and Home's people carried over the water;
  none edits a tuning file or `sim.ts`.

## Not in this order
Home's incomes and tills. Any price before the first ship. Anything on screen. The powers' prices.

## Result   (the builder fills this in, then stops)
