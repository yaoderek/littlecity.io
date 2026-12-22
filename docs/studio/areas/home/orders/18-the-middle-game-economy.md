# Home 18 The middle game: gold and Blocks in balance      (core)
Rules: `docs/studio/WAVE-2026-12-22.md`. Port 5418. After Lighthouses 10 is on lights/main (lights cost no gold any more).

## Derek, 2026-12-22
"Add more mechanisms in the middle game to balance out gold production and block production." Standing: gold and Blocks only;
no happiness, workers, carried goods or hidden multipliers; a building pays what it says the moment it stands.

## First, the numbers
From `home/tuning.ts` and the pace tests, model a good player from the first stall to a fleet of six: gold and Blocks earned
and spent each ten minutes, by source, and where they wait with nothing to do or drown in one of the two. A sawpit or
quarry makes one Block a minute whatever you build, and gold buys Blocks at a rising price: that is likely the pinch.

## The design (the director's; the model may move the numbers)
1. **Block works that grow:** sawpit, quarry, then a brickworks, each 3 levels bought by a click, seen in the building
   (1 → 2 → 4 Blocks a minute). On the right ground they do better: a sawpit by woods, a quarry by rock, said on hover
   before you place it. So where you settle matters.
2. **The market post** at your harbour: swap gold for Blocks and back. The rate moves as you use it and drifts home, shown
   as one arrow. A sink and a rescue, never better than producing.
3. **Settlements specialise:** a new island's first big building offers a charter, one of three: *Timber* (Blocks), *Trade*
   (gold), *Harbour* (cheaper, faster ships). One choice, seen on its flags and roofs, changeable for gold. This is the
   reason to settle more than one island.
4. **Trade routes you set:** any two of your harbours or friendly towns; longer pays more; a ship really sails it and can be
   raided; an escort keeps it safe.
5. **Great works,** the big sinks, one at a time, each taking both: a dry dock (ships build twice as fast), a great market (+1
   route a harbour), a sea fort. Built in stages you can see.
Rates show on each building in the build bar and Almanac ("0.24 a second"), as Derek will expect of a plain economy.

**Goal:** from the first shipyard to a fleet of six, something worth buying is always 1–4 minutes away, both numbers matter all
the time, and no one building is the only right answer. Show the model's curves before and after.
Scenes: `ready=block-works`, `market-post`, `charter`, `route-raided`, `great-work`. Tests: the curves, the market never a money
machine, old saves keep their income or better.

## Result

### Part 1: the numbers, the block works, the market post, rates on buildings (2026-12-22)

**What changed for the player**
- *Block works.* Sawpit, quarry and brickworks are pieces on the build bar, each laid whole by one click for 1, 1 and 2 Blocks.
  Before you place one, the pointer says what it will make there and why ("in deep woods", "by the water"); where it cannot
  stand it says what it needs. Click a standing one for its card: levels 1 to 3 make 1, 2, 4 Blocks a minute (a brickworks
  half as much again), one more on its best ground. A level costs 200 gold + 8 Blocks, then 800 + 30, and shows in the
  building (cranes, a gantry, a drying shed, then a wind engine, a treadwheel crane, a tall stack).
- *Market post.* Once she has a pier, a tag beside it: 150 gold + 4 Blocks. Its card has one price with one arrow, buy 1 or
  10, sell 1 or 10. Buying raises the price 7% a Block, selling lowers it 4%, it drifts home a step a minute, and selling
  pays a little less than buying costs at every step. The scales at the stall tip with it. It stands clear of the wreck.
- *Rates.* Every earning building says what one more would make: over its tile on the bar, by the pointer, and in the Almanac.
- *Further ones of a kind pay less* (an addition of mine: the order did not ask for it). In a town the first two of a kind
  pay in full, each after that 65% of the one before; a further yard of a kind makes half. Without this the model, left
  to itself, built 99 Stalls. It is said before placing. In older empires everything already standing keeps its full pay for good.

**The curves** (a model of a careful player, not a playtest; `LC_CURVES=<file>` on `home/middle.test.ts` writes them again)

| | before, careful | before, only Stalls and Shops | after |
|---|---|---|---|
| first shipyard | 12.2 min | 12.2 min | 8.4 min |
| fleet of six | 43.6 min | 28.3 min | 37.2 min |
| longest gap between things bought, to the fleet | 300 s | 240 s | 145 s |
| most gold held, in minutes of income, to the fleet | 4.9 | 4.3 | 5.7 |
| Stalls + Shops built by 80 min | 10 | 102 | 15 |
| Blocks a minute at the fleet | 2 | 4 | 9.1 |

After the fleet of six, gold begins to pile up again (10 minutes of income by minute 70) and she waits more: that is what
Part 2's great works are for.

#### Before, a careful player (two works, five Stalls and Shops)
First shipyard 12.2 min, fleet of six 43.6 min. Stalls 5, Shops 5; works' levels 1 1

| from min | gold/s | Blocks/min | holds (min of income) gold · Blocks | buys | longest gap | waits | gold in | gold out | Blocks in | Blocks out |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 3.7 | 1.0 | 2.2 · 2.0 | 16 | 150 s | 335 s | town 1523, bubbles 90 | Blocks 1012 | works 3, bought 15 | buildings 20, works 2 |
| 10 | 5.1 | 2.0 | 3.3 · 6.3 | 23 | 300 s | 85 s | town 2526, bubbles 90, sea 238 | ships 950, gear 900 | works 12, sea 15 | shipyard 16, buildings 11, works 2 |
| 20 | 6.5 | 2.0 | 3.8 · 1.3 | 14 | 170 s | 115 s | town 3508, bubbles 90, sea 292 | ships 4200, gear 850, Blocks 198 | works 20, sea 18, bought 6 | shipyard 16, buildings 28 |
| 30 | 6.5 | 2.0 | 4.7 · 2.3 | 8 | 240 s | 305 s | town 3885, bubbles 90, sea 345 | fittings 800, Blocks 430 | works 20, sea 22, bought 7 | fittings 48 |
| 40 | 7.1 | 2.0 | 4.9 · 1.9 | 10 | 195 s | 210 s | town 4159, bubbles 90, sea 398 | ships 5000, Blocks 984, fittings 600 | works 20, sea 25, bought 15 | buildings 20, fittings 36 |
| 50 | 7.1 | 2.0 | 6.5 · 2.1 | 6 | 150 s | 315 s | town 4245, bubbles 90, sea 452 | fittings 900, Blocks 1156 | works 20, sea 28, bought 10 | fittings 54 |
| 60 | 7.1 | 2.0 | 13.1 · 5.0 | 4 | 300 s | 320 s | town 4245, bubbles 90, sea 480 | fittings 1000, Blocks 1038 | works 20, sea 30, bought 10 | fittings 60 |
| 70 | 7.1 | 2.0 | 19.7 · 5.0 | 4 | 295 s | 320 s | town 4245, bubbles 90, sea 480 | fittings 1000, Blocks 1038 | works 20, sea 30, bought 10 | fittings 60 |

#### Before, only Stalls and Shops
First shipyard 12.2 min, fleet of six 28.3 min. Stalls 99, Shops 3; works' levels 1 1 1 1

| from min | gold/s | Blocks/min | holds (min of income) gold · Blocks | buys | longest gap | waits | gold in | gold out | Blocks in | Blocks out |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 6.3 | 1.0 | 2.1 · 1.1 | 23 | 125 s | 270 s | town 2911, bubbles 90 | Blocks 1350 | works 3, bought 18 | buildings 23, works 2 |
| 10 | 9.5 | 2.0 | 4.3 · 5.9 | 32 | 240 s | 35 s | town 4210, bubbles 90, sea 238 | ships 2750, gear 1750, Blocks 155 | works 11, sea 15, bought 5 | shipyard 24, buildings 8, works 2 |
| 20 | 14.3 | 4.0 | 3.2 · 2.3 | 27 | 140 s | 65 s | town 6968, bubbles 90, sea 292 | Blocks 117, ships 7400, fittings 400 | works 34, bought 3, sea 18 | shipyard 8, works 4, buildings 18, fittings 24 |
| 30 | 14.3 | 4.0 | 5.9 · 1.5 | 11 | 175 s | 280 s | town 8604, bubbles 90, sea 345 | fittings 1100, Blocks 40 | works 40, sea 22, bought 3 | fittings 66 |
| 40 | 19.5 | 4.0 | 13.2 · 1.4 | 25 | 135 s | 115 s | town 10240, bubbles 90, sea 398 | Blocks 59, fittings 800 | works 40, bought 4, sea 25 | fittings 48, buildings 20 |
| 50 | 23.0 | 4.0 | 19.7 · 1.6 | 16 | 135 s | 190 s | town 12500, bubbles 90, sea 452 | fittings 1000, Blocks 59 | works 40, sea 28, bought 4 | fittings 60, buildings 12 |
| 60 | 26.8 | 4.0 | 25.8 · 1.6 | 19 | 135 s | 170 s | town 14637, bubbles 90, sea 480 | fittings 1000, Blocks 53 | works 40, sea 30, bought 4 | buildings 15, fittings 60 |
| 70 | 29.8 | 4.0 | 31.5 · 1.6 | 16 | 135 s | 170 s | town 16840, bubbles 90, sea 480 | fittings 1000, Blocks 72 | works 40, sea 30, bought 5 | fittings 60, buildings 14 |

#### After
First shipyard 8.4 min, fleet of six 37.2 min. Stalls 8, Shops 7; works' levels 2 1 2 1 1 1 1 1 1

| from min | gold/s | Blocks/min | holds (min of income) gold · Blocks | buys | longest gap | waits | gold in | gold out | Blocks in | Blocks out |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 3.2 | 5.3 | 2.4 · 1.0 | 30 | 120 s | 110 s | town 1240, bubbles 90 | Blocks 683, ships 550, gear 25 | works 16, bought 24 | buildings 27, works 12, shipyard 8 |
| 10 | 5.4 | 8.8 | 2.7 · 1.5 | 23 | 135 s | 0 s | town 2549, bubbles 90, sea 238 | ships 400, gear 875 | works 63, sea 15 | shipyard 8, buildings 50, works 11 |
| 20 | 7.6 | 8.8 | 4.5 · 2.2 | 13 | 145 s | 0 s | town 3876, bubbles 90, sea 292 | ships 4200 | works 88, sea 18 | shipyard 16, buildings 93 |
| 30 | 8.3 | 9.1 | 5.7 · 2.5 | 23 | 145 s | 50 s | town 4847, bubbles 90, sea 345 | ships 5000, fittings 1500, Blocks 414 | works 90, sea 22, bought 17 | buildings 34, works 4, fittings 90 |
| 40 | 8.3 | 9.1 | 1.4 · 1.5 | 15 | 185 s | 235 s | town 4971, bubbles 90, sea 398 | fittings 2300, gear 850, Blocks 1826 | works 91, sea 25, bought 27 | fittings 138 |
| 50 | 8.3 | 9.1 | 3.8 · 1.4 | 9 | 195 s | 290 s | town 4971, bubbles 90, sea 452 | fittings 2250, Blocks 1153 | works 91, sea 28, bought 10 | fittings 135 |
| 60 | 8.3 | 11.1 | 7.8 · 1.7 | 7 | 200 s | 305 s | town 4971, bubbles 90, sea 480 | fittings 2650, Blocks 1397, levels 400 | works 104, sea 30, bought 12 | fittings 135, levels 16 |
| 70 | 8.3 | 11.1 | 10.4 · 1.7 | 5 | 200 s | 315 s | town 4971, bubbles 90, sea 480 | fittings 3000, Blocks 946 | works 111, sea 30, bought 8 | fittings 150 |

**Scenes**: `?empire=new&ready=block-works`, `?empire=new&ready=market-post`.

**Pictures**: `.context/home-18/` on this Mac (desktop 1440×900 and phone): the works at each level, laying and refusing, both
cards, the post level, dear and cheap, the Almanac. They are not in the commit.

**Tests**: the curves; 3,000 random runs of trading with waits between, none of which makes gold; laying a works by any of its
squares; the post's place; both scenes; an older save's income. Types and lint clean. The Free game's digest is unchanged
(`78d81893`) and `free-graph` passes. The whole suite was not run here (the rule); it wants the gate before a merge goes live.

**Not done**
- Part 2: charters, trade routes, great works, and their three scenes.
- The eight languages beside English are my own translations, not read by a native speaker.
- On a phone the scene opens with the works partly off the screen.
