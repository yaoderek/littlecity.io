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
