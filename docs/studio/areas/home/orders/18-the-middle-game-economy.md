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
