# 03 what goods are for: eaten, sold, kept; a wish; a till; people from the first town         (core)
Model: Opus   Branch: studio/home/03-what-goods-are-for   From: lights/main once 02 has merged
Starts: after 02 (the rules half; may run beside 02b). May run beside 04 and 05 (they touch no rules). Browser: one short run for the pictures.

## What the player gets
Every building that makes something now matters to somebody: people are happier for each different good
that reaches their door, the sellers turn the rest into gold, and a town laid out well does better than
the same town laid out badly. There is always a wish to answer, and gold is worth saving.

## Done when
- **Eaten.** A good reaches a home when a seller stocked with it (Stall, Shop, Inn, Bakery) stands within
  16 steps on foot of the home's door, or its source within 10. A home's happiness is 30 for the roof, 12
  for each different good reaching it up to five, and up to 10 for a green, a fountain or a plaza within 8
  steps. The town's happiness is the mean of its homes, 0 to 100 as now, so every goal that reads it still
  works. Tests: the "one free green" town of the first play-through scores under 45; the core set laid
  well, five goods, over 85; the same buildings 30 steps from the homes, under 50.
- **A wish.** `wishes()` gives at most three, worst home first: a home and the one good it lacks, marked
  either "made, but too far" (and the nearest seller that could stock it) or "not made yet" (and the
  almanac's building that makes it, chosen from those the player's ideas allow). A wish answered fires one
  event. There is always at least one wish until every home has five goods. `suggestions()` and
  `lowestWant` stay for old callers and read from the same source.
- **Sold.** As now a seller sells one load every 30 seconds for the good's value, quietly: no coin. New:
  while the player is away a seller sells only until its till holds 40 loads, then waits; on return each
  till pays once. Test: `ready=away`, two hours away, pays under 2,000 gold (today 20,615).
- **Gold is worth saving.** The core set laid well by 14 people at the Flag makes 0.8 to 1.2 gold a second
  (`ready=town` makes 6.5 today). In the Result, one table: gold a second at the Flag, at 30 people and at
  80, against every price in the game when it is first offered (a Block, the first pieces, Sea's mend of
  150 and its kit, a bridge, each ship, the lighthouse's 900). Aim: nothing first offered costs less than
  30 seconds or more than 15 minutes of income. Home's numbers are yours to move; a price that belongs to
  another area and falls outside is an Ask, not an edit.
- **Kept for traders.** `stock(good)`: a seller's unsold loads above ten, by good. Neighbours reads it.
- **Offered in turn.** `specials()` and the almanac's "three to try next" offer each thing once the idea
  before it is known: the Orchard once `people`; the Stall once `orchard`; the Sawpit, Wheat field,
  Windmill and Bakery once `buying`; the Fisher's pier and the Inn once `chain`; the Flag at 12 people
  with three goods reaching a home. After the Flag the other producers the rules already know (paddock,
  herb garden, hives, barn, smithy, watermill, greenhouse, bandstand, theatre) come three at a time, the
  next three when two of the last are built.
- **People start from the first town.** New people land only at the first town's pier. A home is reached
  when a walk leads from that pier to its door (bridges count). An unreached home stays empty and reports
  why. `aboard(n)` takes up to n people with no home onto a boat at that pier; `ashore(n, at)` sets them
  down, and homes within 30 steps on foot of that place count as reached from then on. Nobody already
  housed is ever put out: an old save keeps every person where they live. Tests on `ready=bridge`'s world:
  houses over the water stay empty; filled once the bridge joins; filled by `aboard` and `ashore` without it.
- **Seen.** Scene `ready=goods` (`goods.scene.ts`, from `town`): one row of houses beside the Stall and
  the orchard, one row 30 steps away. Pictures in `.context/home-03/`: `03-goods.png` with the run's log
  beside it giving each home's goods and happiness (near row two goods or more, far row none);
  `03-away.png` (`ready=away`: the sum now paid); `03-over-the-water.png` (`ready=bridge`: empty houses on
  the far shore, lit ones on the near).
- Tests for each rule; the rules tests that pin today's happiness and rate are rewritten, not deleted, and
  the Result lists them. Free build's digest unchanged. Glossary: "wish", "till", "reached".

## Yours to touch
`src/empire/lights/home/**`, `src/empire/lights/shared/away.ts`, `src/empire/lights-api.ts` (additions),
the rules tests in `src/empire/lights/*.test.ts` that pin Home's numbers, the scene file
`src/life/lights/home/scenes/goods.scene.ts` (new), `docs/empire/glossary.md`.

## Read
`docs/studio/areas/home.md` (top). `src/empire/lights/README.md`. `src/empire/lights/home/chains.ts` (its
header is the map of goods).

## Not in this order
Any drawing of wishes, loads or tills (06). New goods or buildings (07). The act on a boat that calls
`aboard` and `ashore` (Sea's, by Ask). Traders. If at turn 120 "People start from the first town" is not
begun, leave it whole for a later order and say so in the Result.

## Result   (the builder fills this in, then stops)

Branch `studio/home/03-what-goods-are-for` from trunk 99d574d9. Commits: 4871a3b2 (the rules), 651da00d (the
scene), 0879763d (glossary), and this Result. Typecheck clean; eslint clean on changed files; Free build's
digest unchanged (`78d81893…`).

**What the rules now do**

- **Eaten** (`home/goods.ts`). A good reaches a home from a seller that a load of it reaches (Stall, Shop, Inn,
  Bakery; a bakery's flour counts as loaves) within 16 steps on foot, or from its staffed source within 10. A
  home's happiness is 30 + 12 a good (to five) + 10 for a green (tree, fountain, garden, plaza) within 8. A
  town's happiness is the mean of its lived-in homes (all its homes before anyone lives in one). The old wants
  are still counted for `wants` and the HUD, but no longer set happiness.
- **Wishes** (`wishes()`): at most three, worst lived-in home first; "far" names the nearest seller that takes
  the good, "unmade" names the maker (the first the player is offered) and its almanac entry. `wishAnswered`
  fires once per answered wish and marks the idea `wish`. `lowestWant` now reads the wishes ('food' while any,
  'green' while a home lacks green). `suggestions()` kept, filtered by what is offered.
- **Sold**. Away, each producer's earnings stop when its till is full (40 loads × a sale every 30 s = 1,200 s);
  routes run the whole time. Paid once on return.
- **Gold**. Every `RATE` ×0.35 (route, quay and port too), `CHAIN_UNIT` 0.06→0.021, the taught fisher
  0.12→0.042, so the core set at the Flag makes 1.00 g/s.
- **Stock**. `stock(good)`: what arrives at a seller beyond a sale every 30 s piles up (to 40 loads a seller and
  good, kept in the save under `@home.stock`); `stock` is the sum of each seller's loads above ten.
- **Offered in turn** (`home/offer.ts`): exactly the order's list. Anything built, bought or held stays offered
  (old saves lose nothing); the Stall is also offered to a save that already knows `gold`.

**Gold table** (measured headlessly on the order's core set; seconds of income per price when first offered)

| Income | at the Flag, 14 people | 30 people | 80 people (96, a bigger set) |
|---|---|---|---|
| gold a second | 1.00 | 1.75 | 2.75 |
| a Block, 55 (+10% each) | 55 s | 31 s | 20 s |
| Stall 60 / Fountain 60 / Windmill 90 | 60 / 60 / 90 s | 34 / 34 / 51 s | 22 / 22 / 33 s |
| Sea's mend, 150 | 2.5 min | 86 s | 55 s |
| the kit: oil 60, glass 80, grapnel 80 | 60 / 80 / 80 s | 34 / 46 / 46 s | 22 / 29 / 29 s |
| a bridge: free to 6 squares, 40 a square beyond | 40 s a square | 23 s | 15 s |
| skiff 150 / cog 600 / galleon 12,000 | 2.5 / 10 / 200 min | 86 s / 5.7 / 114 min | 55 s / 3.6 / 73 min |
| the beacon (the lighthouse's 900) | 15 min | 8.6 min | 5.5 min |
| a Lighthouse, 450 | 7.5 min | 4.3 min | 2.7 min |
| Cannon 250 / Flag 1,500 / Monument 2,500 | 4.2 / 25 / 42 min | 2.4 / 14 / 24 min | 1.5 / 9.1 / 15.2 min |

Other readings: `ready=town` (24 people) 1.37 g/s; the core set with 8 near homes (46 people) 1.90.
`ready=away` two hours now pays **1,643** gold (was 20,615).

**Asks** (prices other areas own that fall outside 30 s – 15 min where they are first offered):
- Sea: the galleon's 12,000 is 73 min at 80 people. The beacon's 900 is exactly 15 min at the Flag.
- Shared: the Monument's 2,500 is 15.2 min at 80 people; the first pieces of chapter 2 come before the Flag's
  1.00 g/s (a lone stall makes about 0.16 g/s, so its 60 pays back in about 6 min).
- Every area: the sim's pacing bounds (`sim.test.ts`) were set on the old gold and now fail (run on this
  branch, seed 1): beacon relit at 31.9 min (bound 24); Lighthouse 5.7 min after the beacon (bound 5);
  `sittings` never reaches chapter 5; 8 hours away at chapter 5 pays 2,157 (bound 5,000); chapter 6 not reached.
  I did not change those bounds or the prices behind them; the director decides whether the prices come down
  or the bounds move.

**Tests rewritten** (all pass): `budget.test.ts` (paths became plazas so homes have a green and boats come),
`empire.test.ts` (the stall's rate at happiness 30), `chains.test.ts` (rates divided by the happiness factor),
`chapters.test.ts` (chapter 2's tray is flag and fountain; the stall comes with `orchard`),
`happiness.test.ts` (`lowestWant` is food; happiness 30; the shop town under 45), `away.test.ts` (an hour
pays rate × the till; a hidden tab now 15 min; a new till test). New: `goods.test.ts` (eaten, wishes, gold,
`ready=away` under 2,000, stock, offered in turn, `ready=goods`).

**Pictures to take** (no browser this run): `?empire=new&ready=goods`.
- `03-goods.png`: the four cottages south of the orchard (the near row) each eat two goods or more (apples,
  loaves, honey, most fish); the four cottages north of the fire on the far edge of the light eat none, and
  the three wishes are theirs ("far", apples).
- `03-away.png`: `ready=away`, the return pays about 1,640.
- `03-over-the-water.png`: not made (see below).

**Not finished**
- **People start from the first town** was not begun by turn 120 and is left whole (`aboard`, `ashore`,
  `unreached` not added; "reached" is in the glossary for it).
- The goods scene's far row is 12 to 19 columns from the market along the grid (more on foot), not 30: the
  fire's light reaches about 17 columns and the row is built with the light's gate on.
- A wish counts a maker as standing (so "far") even when nobody works it yet.
