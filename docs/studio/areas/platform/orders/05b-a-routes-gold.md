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

Branch `studio/platform/05b-routes` from b88545bc. Code commit 7c0a8e5f (see `git log`). `sim.test.ts` passes whole
(16 tests, 20 seeds, three players); `src/empire`, `src/life/lights`, `src/app` pass (110 files, 720 tests);
typecheck clean, eslint clean on the changed files; Free build's digest unchanged (`78d81893…`). No price moved.

**What changed**
- `sea/tuning.ts`: `SHIP_ROUTE.rate` 1.2 → **0.42** (×0.35, as Home 03 did the rest).
- `shared/away.ts` (where time away is paid, one line): a player's ship on a route (producer key `ship@…`) is paid
  `min(time away, TILL_SECONDS)` like any till: her quay holds 40 loads at a load every 30 s, 20 minutes of her
  route, and pays in with the tills on return. A friendly town's own trader (Home's `RATE.route`, key `route@…`) still
  sails the whole time away, as Home 03 set it (Home's income: not mine).
- `sim.ts`: the chapter-6 return never gave the towns (`setTowns`), so Hale's trader and standing were missing from
  it; it now does, like chapter 5's return. Model wrong, not a fit: with the cap and no towns it read 2,382.
- `sim.test.ts`: chapter 6's 8 hours away now bounded both sides, **3,500 < x < 8,000** (the design gives 4,499 on seed
  1, 4,456 to 4,578 on 20 seeds).
- Old saves: `sea/fixtures/save-route-2026-12-13.json` (a cog on her route to Hale, the old format) opens with her
  route and its gold, no error; back after 8 hours her quay pays 20 minutes of her route (`away.test.ts`).

**Incomes** (Home 03's cut, checked against its commit 4871a3b2)

| Income | Old | New | Cut by |
|---|---|---|---|
| A ship on a route (`SHIP_ROUTE.rate`, ×standing/50; the sim's Hale is at 100, so ×2, and ×1.12 happiness) | 1.2 | **0.42** (0.94 in the sim) | this order |
| A friendly town's trader (`RATE.route`) | 0.5 | 0.175 | Home 03 already |
| Quay / port (`RATE`) | 0.36 / 0.72 | 0.126 / 0.252 | Home 03 already |
| `CHAIN_UNIT` / taught fisher | 0.06 / 0.12 | 0.021 / 0.042 | Home 03 already |
| Time away: a ship's route | the whole away time | 20 min (her quay, like a till) | this order |

**The town's gold a second around its first route** (seed 1; "active" = town + fishing + taps over five minutes played
from that moment; "own" = active less the ship)

| | at the shipyard (cog first offered) | first route: active / ship / own | ship's share of own |
|---|---|---|---|
| sittings | 2.08 | 2.98 / 0.75 / 2.23 | 34% |
| daily | 2.31 | 2.91 / 0.82 / 2.09 | 39% |
| always | 2.14 | 2.70 / 0.82 / 1.88 | 44% |

Producers alone: 1.25 → 2.07 with the first route (was 1.3 → 4.5). Within a quarter to a half: 0.42 kept.

**At 80 people** (chapter 5 done, seed 1, every player alike): own 2.17 g/s; **one route 3.11, two 4.05, three 4.99**
(each route 0.94 at standing 100; the war cogs in the sim do not trade). For lighthouses 7 to 10 and the Great one.

**Prices** (none changed; time at the income where first offered)

| Price | Old = new | Time there now | Before this order |
|---|---|---|---|
| Cog | 400 | 2.9–3.2 min at the yard (2.08–2.31) | 3.7 min |
| Galleon | 5,000 | 27 min at 80 people with one route (3.11); 21 with two; 17 with three | 18.5 min at 4.5 |
| Squad | 2,000 | 10.7 min at 3.11 | 7.4 min |
| Barracks | no gold price (blocks) | | |
| Bridge, a square past six | 40 | 13 s (a 16-square span 2.1 min) | 9 s |
Orders kept: skiff < cog < squad < galleon. Every number before the first ship is untouched (readings below).

**The simulator** (seed 1; 20-seed range after; bound in brackets)

| | ch. 5 after (40–70) | Red Sails after (50–90) | fleet | idle (≤30) | stuck | 8 h away at ch. 5 (>1,750, stays 5) | 8 h away at ch. 6 (3,500–8,000) |
|---|---|---|---|---|---|---|---|
| sittings | 48.4 | 54.3 | 3 cogs, 2 squads | 30 | 0 | 2,157, ch. 5 | 4,499 |
| daily | 48.5 | 52.2 | 3 cogs, 2 squads | 30 | 0 | 2,157, ch. 5 | 4,499 |
| always | 48.5 | 52.0 | 3 cogs, 2 squads | 29 | 0 | 2,157, ch. 5 | 4,499 |
| 20 seeds | 47.7–49.6 | 52.0–54.3, one assault first | all 3 cogs, 2 squads | ≤30 | 0 | 2,157, all ch. 5 | 4,456–4,578 |

Chapters 1 to 4 read exactly as in 05's Result: flag 4.4–5.0; relit 13.5–15.6 (sittings), 17.8–18.3; chapter 4
13.3–13.7 after. Chapter 6's return on seed 1: the ship's quay 1,129, Hale's trader 2,117, the tills about 1,250.
Before: 30,283 (the ship's route all night, at 1.2).

**Not done**: nothing in the order. No picture (no browser in this order).

**Traps**
- "8 hours away" at chapter 6 pays only **3 hours** (`awayHours`: the sim's town has a hall's or warehouse's worth),
  so the trader's uncapped route is 3 hours of it, not 8. A town with the full 8 hours would get 0.196 × 8 h = 5,650
  from Hale's trader alone; the bound would then still hold (about 8,000 at worst) but only just.
- The ship's cap keys on the producer key `ship@` (home/rules.ts). If Home renames it, the fixture test fails.
- Sittings players end chapter 6 on 44,717 gold (was 25,043 with every route capped; much more before): their
  sittings away still pay Hale's trader whole. Harmless now; nothing after chapter 6 priced yet.

**Asks**
- Home: should a friendly town's own trader (`RATE.route`) also stop at a quay's 20 minutes away? It is now the
  biggest part of a night's return (2,117 of 4,499). One line in `shared/away.ts` (drop the `ship@` test).
- Home: `home/rules.ts:286` says a ship's route is "about two good stalls": at 0.42 it is about 2.7 stalls (0.1575).
- Director: lighthouses 7 to 10 and the Great one from the 80-people row (3.11 / 4.05 / 4.99 g/s).
