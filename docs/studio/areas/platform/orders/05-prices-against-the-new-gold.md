# 05 every price re-set against the new gold                                       (core)
Model: Opus   Branch: studio/platform/05-prices   From: lights/main at ad728ef0 or later
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-prices
Starts: now. May run beside every order (it edits numbers and the tests that hold them). Browser: no.

## Why
Home's order 03 cut every income to 0.35 of what it was, on purpose: a town at the Flag now makes about
one gold a second, and time away pays only what the tills hold. Home re-set its own prices. Every other
price was set against the old gold and is now about three times too dear. Seven tests fail on the trunk
because of it (six in `src/empire/lights/sim.test.ts`, one in `src/empire/lights/towns.test.ts`).

## What the player gets
The game keeps the pace it was tuned to before: the first lighthouse relit in her first sitting, and
nothing she is offered takes more than a quarter of an hour of her town's gold when it is first offered.

## Done when
- **Incomes are not touched**: no rate in `src/empire/lights/home/tuning.ts`, no route, quay or port rate,
  no till. Only prices, rewards paid in gold, and the bounds named below.
- **The pacing simulator's time bounds hold as they are written today** (`sim.test.ts`, all three kinds of
  player, 20 seeds, chapters 1 to 6): the flag in 4 to 10 minutes; boat, wreck and beacon by 14 to 24
  minutes; a Lighthouse piece affordable within 5 minutes of the beacon; chapter 4 done 12 to 20 minutes
  after; chapter 5 in 40 to 70 minutes; the Red Sails beaten 50 to 90 minutes after chapter 5 by 3 cogs
  and 2 squads; never stuck; no stretch over 30 seconds with nothing to do. First find out why the
  `sittings` player never reaches chapter 5 now, and say what it was in the Result.
- **The two bounds on time away move, because the till is the design**: eight hours away at chapter 5
  pays more than 1,750 (was 5,000) and does not finish the chapter; at chapter 6 more than 3,500 (was
  10,000). If the tills cannot reach those, set each bound to twelve minutes of that chapter's measured
  active income and say the numbers.
- **Each price, where it is first offered, costs between 30 seconds and 15 minutes of the income the
  model player has at that moment** (measure it the way Home's 03 Result did; its table is your starting
  point). Round numbers a player can read (150, 400, 1,200; never 417). Keep every order of dearness
  that holds today (skiff under cog under galleon; lightning under bomb under nuke; a cannon under a
  squad). Prices to re-read, all of them:
  - Sea (`sea/tuning.ts`): the mend, the kit, the ships (galleon included: late, but under 40 minutes of
    an 80-people town's gold), the bridge, what salvage pays in gold.
  - Lighthouses (`lighthouses/tuning.ts`): **number 1 only** (`CHAIN.gold[0]`, and the old single price
    beside it in `sea/tuning.ts` if it still exists: they must be one number). Numbers 2 to 10, the Great
    one and the cask's 50 gold stay: the simulator does not reach them and the director sets them.
  - Shared (`src/empire/lights/tuning.ts`, `shared/tuning.ts`): the Lighthouse piece, Cannon, Flag,
    Monument and any other piece bought with gold that Home's 03 did not re-set (its Result lists what it
    set: do not change those).
  - Fighting (`fighting/tuning.ts`): the powers, the barracks and a squad, what a raid or an assault
    takes or pays in gold.
  - Neighbours (`neighbours/tuning.ts`): gifts, a trader's lot and load (the floor of 30 gold a load is
    what fails `towns.test.ts`), tribute, anything a town asks or pays in gold.
- **Every test that holds a price by its number** is brought along (search the tests and the prepared
  scenes for each old number; a scene that gives the player gold to afford something still affords it).
  Comments beside each changed number say what it is in minutes of which town's gold.
- **A table in the Result**: every price, old and new, and its time at the income where it is first
  offered. Then the simulator's readings for seed 1, each kind of player, against each bound.
- Targeted tests pass: `src/empire`, `src/life/lights`, `src/app`. Typecheck and eslint clean on what you
  changed. The Free build line unchanged.

## Yours to touch
The `tuning.ts` files named above (prices only), `src/empire/lights/sim.ts` only if the model player
itself is wrong about the new rules (say what and why), `sim.test.ts` for the two away bounds only, and
any test or `*.scene.ts` that holds a changed number.

## Read
`docs/studio/HOW-TO-WORK.md`. The Result of `docs/studio/areas/home/orders/03-what-goods-are-for.md` (the
gold table and its Asks). `src/empire/lights/sim.ts` and `sim.test.ts`. The tuning files.

## Know
- The simulator's run through chapter 6 takes a minute or two: run it through `tools/turn.sh heavy`,
  one chapter group at a time (`-t 'chapter 3'`) while tuning, all of `sim.test.ts` once at the end.
- Other agents are at work on Sea's screen and on the first three lighthouses' rules; they read
  `CHAIN.gold` by index and do not edit a tuning file. Player-facing lines that print a price read it
  from the rules; if you find one with a number typed into it, list it under Asks, do not edit it.
- Nothing here is saved in a town: an old save opens the same, with the new prices.

## Not in this order
Any income. Any rule's behaviour. Lighthouses 2 to 10. New prices for things that do not exist yet.

## Result   (the builder fills this in, then stops)

Branch `studio/platform/05-prices` from ad728ef0+. Code commit 2369dc54. `sim.test.ts` passes whole (all five
groups, 20 seeds, three players); `src/empire`, `src/life/lights`, `src/app` pass (109 files); typecheck and eslint
clean on the changed files; Free build's digest unchanged (`78d81893…`). No income, till or rate was touched.

**Why `sittings` never reached chapter 5's end** (on the trunk none of the three players did): not gold (the
`sittings` player ended with 843,000). Chapter 5's goal needs happiness 60, and since Home 03 a home's happiness is
the goods eaten from a seller within 16 steps. The model's chapter-5 rows (x 4 to 37, z 22 to 28) stood up to 30
steps from its only two stalls, both by the orchard, so with 92 people the town sat at happiness 54 to 55 and the
goal at 3 of 4 for ever. The model was wrong about the new rules, so `sim.ts` now puts a stall among the rows
(13, 25) with the trees and one at their east end (29, 25) with the greens: happiness 62 to 64, chapter 5 done.

Other fixes to the model player (`sim.ts`), each because it was wrong, not to fit a bound:
- It built up the fire **while sailing to the beacon**, spending the beacon's gold; on arrival it could not pay and
  sailed for the wreck again (seeds 7, 10, 14 relit at 24.4 to 24.9). It no longer feeds the fire from sea.
- Its cog price was typed in (600); it now reads `SHIPS.cog.price`.
- The fleet's sail counted as "passing the time" (`longestIdle` 300 in chapter-6 runs; not asserted); it no longer does.

**Prices** (g/s: the model player's active income, its town + fishing + taps, measured on seed 1 by playing five
minutes from that moment: at the Flag 1.28; the beacon relit 1.21; chapter 5 begins 1.26; the shipyard 1.80; 80
people with a cog on her route 4.50. A route alone adds about 2.5 g/s.)

| Price | Old | New | First offered | Time there |
|---|---|---|---|---|
| Boat's mend (`BOAT_REPAIR`) | 150 | 150 | chapter 3, 1.28 | 2.0 min |
| Kit: oil / spyglass / grapnel | 60 / 80 / 80 | same | chapter 3, 1.28 | 47 s / 62 s / 62 s |
| Lighthouse number 1 = the first beacon (`CHAIN.gold[0]`; `BEACON.price` now reads it) | 900 | **400** | chapter 3, 1.28 | 5.2 min |
| Salvage paid: wreck's chest / bottle | 80 / 40 | same | chapter 3, 1.28 | 62 s / 31 s |
| Lighthouse piece (`SPECIAL.lighthouse`, ×1.8) | 450 | **300** | beacon relit, 1.21 | 4.1 min |
| Cannon | 250 | 250 | chapter 4, 1.21 | 3.4 min |
| Lightning / bomb / the Big One (all on the tray from chapter 4) | 60 / 400 / 5,000 | 60 / **200** / **1,000** | chapter 4, 1.21 | 50 s / 2.8 min / 13.8 min |
| A raid takes at most / the first at most | 150 / 40 | **50 / 15** | chapter 4 | 41 s / 12 s |
| Gift: gold a standing point (10 a day) | 25 | **10** | chapter 4, 1.21 | a day's 100: 83 s |
| Trader's lot (half the player's block price, Home's) | 0.5 × | same | chapter 4, 1.21 | 300 to 480: 4 to 6.6 min |
| Trader's load: floor / hand-caught fish | 30 / 40 | **10 / 15** | chapter 4 | an orchard's load is 10 now |
| Flag / Monument | 1,500 / 2,500 | **600 / 900** | chapter 5, 1.26 | 7.9 / 11.9 min |
| Skiff / cog | 150 / 600 | 150 / **400** | the shipyard, 1.80 | 83 s / 3.7 min |
| Galleon | 12,000 | **5,000** | late; 80 people | 18.5 min at 4.50; 30 min at Home's 2.75 |
| Squad | 4,000 | **2,000** | the barracks, chapter 6, 4.50 | 7.4 min |
| Bridge, a square past six | 40 | 40 | chapter 6, 4.50 | 9 s a square (a 16-square span 90 s) |
| Mend (gold), raising a hull | 0.8 / 0.25 shares | same | follow block and ship prices | |

Kept as told: Stall, Fountain, Windmill, blocks, the fire (Home 03's); lighthouses 2 to 10, the Great one, the
cask's 50. Orders kept: skiff < cog < galleon; lightning < bomb < Big One; cannon < squad; piece < beacon; Flag < Monument.

**The simulator, seed 1** (bound in brackets):

| | flag (4–10) | beacon relit (14–24) | piece after (≤5) | ch. 4 after (12–20) | ch. 5 after (40–70) | Red Sails after (50–90) | fleet | 8 h away at ch. 5 (>1,750, stays 5) | at ch. 6 (>3,500) |
|---|---|---|---|---|---|---|---|---|---|
| sittings | 5.0 | 15.6 | 3.6 | 13.7 | 48.4 | 54.3 | 3 cogs, 2 squads | 2,157, ch. 5 | 30,283 |
| daily | 5.0 | 18.3 | 4.0 | 13.3 | 48.5 | 52.2 | 3 cogs, 2 squads | 2,157, ch. 5 | 30,283 |
| always | 5.0 | 18.3 | 4.0 | 13.4 | 48.5 | 52.0 | 3 cogs, 2 squads | 2,157, ch. 5 | 30,283 |

On 20 seeds: flag 4.4–5.0; relit 13.5–15.6 (sittings), 17.8–18.3 (others); piece 3.1–4.2 after; chapter 4 13.3–13.7
after; chapter 5 47.7–49.6 after; Red Sails 52.0–54.3 after, one assault first; never stuck; idle ≤ 30 s through
chapter 5; 15 active minutes of 15. The two away bounds moved to 1,750 and 3,500 as the order says (the tills reach them).

**Not done**: nothing in the order. No picture (the order uses no browser).

**Traps**
- `SHIP_ROUTE.rate` (sea/tuning.ts) is still **1.2**: Home 03's ×0.35 did not reach it, though its Result says the
  route was cut. One cog on a route takes the town from 1.3 to 4 g/s, and routes run all the time away, so chapter 6's
  8 hours pays 30,283 and the `sittings` player ends on 300,000 gold. I did not touch it (an income).
- The Red Sails' 52 minutes sits near the 50 bound whatever the prices: it is `EXPLORE` 20 min + `ASSAULT.first` 25 min.
- The Big One is 1,000 only because every power is on the tray from chapter 4 (`TOOLS_FROM = 4`): at chapter 6 it
  is under four minutes of gold.
- The model buys every trader's lot of blocks (300–480 gold) while it holds 100+ unused blocks; harmless now.

**Asks**
- Home / director: cut `SHIP_ROUTE.rate` with the rest (×0.35 would be 0.42), then re-run the chapter 5–6 groups
  (the squad and galleon prices assume today's 4.5 g/s).
- UI: `src/ui/lights/guide/steps.ts:587` default facts still say `beaconPrice: 900` (and `boat.cost: 20`); read from rules.
- Fighting / UI: if the Big One should be chapter 6's money, offer it from chapter 6 and price it about 3,000.
- Sea: the bridge's 40 a square is under 30 s of chapter 6's gold for short spans; it is kept "about a bought block".
