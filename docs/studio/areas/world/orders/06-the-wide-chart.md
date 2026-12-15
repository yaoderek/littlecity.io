# World 06 The wide chart: 1024 columns, the wonders spread out, road lights, old saves safe      (core)
Model: Opus   Branch: studio/world/06-wide-chart   From: lights/main
Browser: yes, one, port 5380. Platform 14 (streaming by distance) may run beside you. If you both touch
`src/render/stream.ts`, keep your change there to the one size constant and say so under Asks. About 140 turns, stop
at 160.

## What the player gets
The sea is four times the area. Each wonder stands in its own region, 2 to 7 minutes' straight sailing from home's
fire instead of 1 to 2. Three roads of bell buoys lead out of the near sea, and road lights on rock islets carry her
lamp from region to region. Her town and everything she built opens exactly where it was.

## Why
Derek, 2026-12-15: the wonders are too close ("explore them in like 10 minutes") and the world between is empty. Read
`docs/studio/areas/world/WORLD-PLAN.md` first, all of it. §2, §3 and §9 are this order. Then read
`docs/studio/HOW-TO-WORK.md`, `docs/studio/FIRST-PRINCIPLES.md` (the chart), and World 01's and 04's orders with their
Results in this folder.

## Build (a commit after each step)

1. **An old save to test against, before changing anything.** On the trunk's code, write
   `src/world/big/fixtures/shape4-save.json`, a real save record of landing shape 4 on seed 7, made by a small
   script you keep at `src/world/big/fixtures/make-shape4-save.mjs`. It holds:
   - her town of about 40 pieces on the near sea;
   - five of her pieces on the land at the Cathedral's old slot (212,328), on ground she raised;
   - the World Tree's light lit;
   - a cog berthed at home and a skiff anchored at (300,300).
   Commit it alone, then build on top of it.

2. **Keys to 10 bits** (`src/core/grid.ts`). MAP_MAX becomes 1024.
   - Cell key: x bit 8 stays at bit 22 (`((x>>8)&1)<<22`), x bit 9 goes to bit 24, z bit 8 stays at 23 and z bit 9
     goes to 25.
   - `keyX` and `keyZ` read them back.
   - `colKey` takes bits 18 and 19 for x and z bit 9, so COL_LIMIT becomes 1<<20.
   - Edge keys stay `cellKey*2+side`. Check they stay below 2^53 and every typed array sized by them still fits.
   - Test (`src/core/grid.test.ts`, add to it): every key for x and z below 512 equals today's number (check it
     against a table you take from the trunk's function before editing). Round trips at 0, 255, 256, 511, 512, 767,
     768 and 1023 each way. No two cells share a key across the 1024 map, sampled at every 7th column with
     y 0..63.

3. **The chart** (`src/world/big/chart.ts`). CHART_SIZE becomes 1024 and NEAR_SIZE stays 256. The slots move to the
   middles in WORLD-PLAN §2; each keeps its `across`:

   | id | x | z | across |
   |---|---|---|---|
   | world-tree | 412 | 96 | 80 |
   | sky-village | 104 | 404 | 64 |
   | cathedral | 392 | 372 | 64 |
   | upside-down | 652 | 150 | 64 |
   | sea-wall | 628 | 424 | 64 |
   | star-fortress | 360 | 660 | 64 |
   | floating-isles | 650 | 630 | 56 |
   | babel | 904 | 128 | 56 |
   | colossus | 388 | 904 | 64 |
   | great-lighthouse | 896 | 896 | 80 |

   - Add `BLOCK = 256` and `blockOf(x, z)`.
   - Rewrite the header comment's ring words. The `ring` field becomes 1, 2 or 3, meaning `max(bx, bz)` of its
     block, and the Great is `'great'`.
   - Test (`chart.test.ts`): every slot box plus 12 lies inside one block, and no slot is in block (0,0).

4. **Regions as data** (`src/world/big/regions/`).
   - One file per region, `<id>.region.ts`, found by `import.meta.glob`.
   - Each holds `id`, `name` (a `t()` key), `block`, `wonder` (slot id or null) and `roads` (its road lights), with
     `places: []` for now. World 07 fills `places`.
   - The fifteen ids are: greenwood, stilt-shallows, drowned-reach, hanging-crags, strait, red-sails-waters, middle,
     banks, wreck-coast, babel-reach, iron-anchorage, grey-court, stacks, colossus-harbour, greats-waters.
   - `regions/index.ts` exports `REGIONS` and `regionOf(x, z)`.
   - Region names show on the map over open sea at the block's middle, in ink, the way the map writes other names.
     All fifteen names go through `t()` in all nine languages, in a `regions.lines.ts` beside them.
   - A name is a label, so it does not show in the world (the text-means-clickable rule).

5. **The world made at 1024** (`empire-world.ts`).
   - `generateEmpireWorld` takes landing shape 5. LANDING becomes 5, `Shape` gains 5, and `shapeOf` reads it.
   - Shape 5 is today's shape 4 on the 1024 chart: the near sea built exactly as now, open deep sea beyond, the
     wonders stamped at their new slots.
   - Shape 4 is never made new again. It exists only to be read and moved (step 7).
   - `before.test.ts` and `no-throw/001-010` must pass unchanged. If one fails, your change touched the near sea;
     find it and fix it. Never re-take a fingerprint.

6. **Road lights and bell buoys.**
   - **Road lights.** In each region, 2 to 4 road lights, numbered 21 and up in region order.
     - Each is a `WorldLighthouse` of kind `'rock'`, with id `road-<region>-<k>`, on a rock islet 10 to 14 across
       stamped into the terrain. It is drawn the way the chain draws its other dead lights.
     - Pick them by hand into each region file, using these rules:
       - at least 12 columns from block lines;
       - at least 24 from a wonder's box, except one foot light per wonder, which may stand 8 to 24 off it;
       - at least 40 from each other.
     - Reach rule, tested on seeds 1 to 12 with every near-sea light lit and every buoy rung. Each road light and
       each wonder's light must be reachable in steps of:
       - ≤ 70 for ring 1;
       - ≤ 105 into ring 2;
       - ≤ 160 into ring 3;
       - ≤ 220 to the Great's foot.
       A step is the distance from the nearest lit light or rung buoy (`src/world/big/regions/roads.test.ts`).
   - **Bell buoys.** Three roads from the near sea's edge: east to the Greenwood, south to the Stilt Shallows,
     south-east to the Drowned Reach.
     - A buoy goes every 60 columns of open water, at least 10 from land and from finds.
     - A buoy is a sea light (`addSeaLight`), not a block. Unrung it is a small dark buoy shape on the water.
     - Rung with E (50 gold, a coin on the click) it lights 20 columns and rings once.
     - Its one said-line, "An old bell buoy. Ring it to light the way.", and the ring go through `t()` in nine
       languages.
     - The first buoy of each road lies within 60 of the near-sea light nearest that road's way, on every seed.
   - **The Great's lock.** Road lights do not count toward it. In `src/empire/lights/lighthouses/rules.ts`,
     `lighthouseRefuses` counts only n 1 to 20. Tell Lighthouses under Asks.

7. **Landing shape 5 and the re-lay** (`src/world/big/save.ts`, `src/app/lights.ts`,
   `src/empire/lights/shared/state.ts`, `own.ts`, `blocks.ts`). Exactly as WORLD-PLAN §3:
   - `readRecord` widens 256 and 512 records onto 1024, blocks and `seen` alike.
   - A shape 4 record, or a shape 5 record whose saved `outer` hash differs from today's, is re-laid on load:
     1. Keep everything inside the near sea as saved.
     2. Beyond it, drop the world's own pieces: those with seq below `baseSeq` or inside a `laid` range.
     3. Stamp the outer sea anew, with seqs from the record's `nextSeq`, and push that range onto the new state
        list `laid: [from, to][]`.
     4. Re-apply the new record field `ground` under her pieces beyond the near sea.
     5. Keep lit and taken states by id. Stamp a lit or taken wonder without its cannons.
     6. Drop outer `seen` and outer land edits.
     7. Move ships beyond the near sea to her home berth.
   - Add `isWorlds(seq, state)` in `src/empire/lights/shared/own.ts`. Every `seq >= baseSeq` test in `own.ts`,
     `blocks.ts`, `home/rules.ts`, `fighting/rules.ts`, `home/discover.ts`, `first-shape.rules.ts` and
     `fighting/powers/powers.ts` asks it instead. Grep for `baseSeq` and miss none.
   - The `outer` hash covers the region tables, the slots and each recipe's `version` number (add `version = 1`
     to each wonder recipe).
   - Test (`src/world/big/save-shape5.test.ts`) on the step 1 fixture. After the load:
     - her 40 near pieces and her 5 Cathedral-slot pieces stand at the same cells with the same kinds;
     - the 5 stand on their ground;
     - the World Tree is lit at its new place;
     - the cog is at home and the skiff is at her home berth;
     - `spentIn` gives the same number it gave before the move;
     - no wonder piece counts as hers.
     A second load of the saved result changes nothing.

8. **Numbers that follow the size.**
   - `CHAIN.map` follows `EMPIRE_SIZE` (1024).
   - Wonder light prices: 12 gold a column from the fire up to 400, then 4 a column, rounded to 100, capped at
     7,000 (`src/empire/lights/lighthouses/wonders.ts`).
   - Look at every file that reads the chart or the 512 size and make it follow the constant:
     `src/render/mist.ts` (WONDER_SIGHT stays 300), `src/empire/light.ts`, `src/empire/lights/shared/light.ts`,
     `src/empire/voyage/keepoff.ts`, `src/life/lights/lighthouses/chain.ts`, `src/app/ready/pieces*.ts`,
     `src/app/ready/nations.ts`, `src/life/lights/sea/open-sea.scene.ts`,
     `src/life/lights/wonders/floating-isles.show.ts`, `src/rules/roles/work-yard.lib.ts`,
     `src/life/town/chains/wedding.ts`, and `src/render/stream.ts`'s map size.
   - Grep for `512`, `CHART_SIZE` and `SIZE_X` under `src/` to find the rest.

9. **Scenes and the fly-over.**
   - `ready=chart`: the map open, the whole chart, region names, the wonders' marks and the three buoy roads.
   - `ready=road`: her first boat at the near sea's east edge, the Greenwood road's first two buoys ahead, the
     first one rung.
   - `ready=old-save`: loads the step 1 fixture through the real load path and opens at home.
   - `ready=flyover`: the camera crosses the Greenwood, the Drowned Reach and the Strait at helm height for 60
     seconds and writes frame times and heap to the console. Record the worst frame and the heap change.
   - Keep every wonder's `ready=<id>` scene working at its new place (`offWonder` reads the slot, so mostly it will).

## Done when
- Pictures at 1440 × 900 in `.context/world-06/`, every one opened:
  - `chart.png` (the map);
  - `road.png`;
  - `old-save-home.png` (her town as it was);
  - `old-save-cathedral.png` (her 5 pieces at the old slot, on their ground, open sea or new land around them);
  - `world-tree-far.png` from the Greenwood road's last buoy.
- Tests through `tools/turn.sh heavy`, targeted only: `src/core/grid`, `src/world/big` (with `no-throw`,
  `regions`, `save-shape5`), `src/life/lights/opening/before.test.ts`, `src/empire/lights/shared`,
  `src/empire/lights/lighthouses`, `src/life/lights/wonders`. Also eslint on your files, and every-scene for your
  scenes and the ten wonder scenes on seed 7.
- `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`
  before and after.
- Generating a new world takes no more than 1.5 s longer than on the trunk (time both on seed 7, write both
  times).
- The fly-over: no frame over 50 ms, heap within 10%.

## Yours to touch
- `src/core/grid.ts` and its test.
- `src/world/big/**`.
- `src/app/lights.ts` (the load and save path only).
- `src/empire/lights/shared/{state,own,blocks}.ts`.
- The `baseSeq` readers named in step 7.
- `src/empire/lights/lighthouses/{rules,tuning,wonders}.ts` (the lock, CHAIN.map, the price only).
- The size readers named in step 8.
- New scene files under `src/life/lights/world/`.
- Wonder recipes' `version` lines.
- The `t()` lines for region names and the buoy.

## Not in this order
- Ordinary places (World 07, 08 and the cards).
- Sea tints (a Look card).
- New ships (Sea and Fighting cards).
- Streaming work beyond the size constant (Platform 14).
- Moving anything on the near sea.

## Read
- `src/world/big/{chart,wonders,save,empire-world,lighthouses,finds}.ts`
- `src/core/grid.ts`
- `src/resolve/districts.ts`
- `src/resolve/facts/occupancy.fact.ts` (why block lines matter)
- `src/empire/lights/shared/own.ts`
- `src/app/lights.ts` around the load (about line 160 to 200)
- `src/empire/lights/sea/tuning.ts` (LIT_WATER, LAMP)

## Asks
(the builder writes asks to other areas here)

## Result   (the builder fills this in, then stops)
