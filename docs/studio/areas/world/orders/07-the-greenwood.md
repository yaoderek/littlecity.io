# World 07 The place slot, and the Greenwood filled as the pattern      (core)
Model: Opus   Branch: studio/world/07-greenwood   From: lights/main (World 06 merged)
Browser: yes, one, port 5381. About 130 turns, stop at 150.

## What the player gets
She sails the Greenwood road out of the near sea, and in the World Tree's region she meets about a dozen ordinary
places, one every 20 to 30 seconds of sailing:
- a timber town at a river mouth;
- a fishing village;
- a trading post;
- a hermit's house;
- a wrecked barge;
- two small wooded islands;
- a ruined sawmill;
- a ring of standing stones;
- a fallen watchtower.
Each is small, reads at a glance, and does one plain thing when she comes to it. The World Tree is still the one
giant thing she sees from far off.

## Why
Derek, 2026-12-15: "you have to encounter a reasonable amount of normal stuff", "little towns, a lot of little
things", "smaller islands that fit into the world". Read `docs/studio/areas/world/WORLD-PLAN.md` (§4 to §8 are this
order), `docs/studio/HOW-TO-WORK.md` (the content slot), and World 06's order and Result. This order makes the slot
every region card uses, so make the Greenwood the clean example a card copies.

## Build (a commit after each step)

1. **The place slot.**
   - `src/world/big/places.ts`:
     - `setPlaceMaker(kind, make)`;
     - `stampPlaces(world, regions, seed)`, which follows `stampWonders`: land, then pieces, seqs numbered on, and
       a `WorldPlace { id, kind, region, x, z, box, marks, cells }` for each place;
     - marks are `pier`, `find`, `door`, `light`, `guns` and `chest`.
   - A recipe is `src/life/lights/places/<kind>/<kind>.place.ts`. It exports `make(variant, seed)` and returns the
     land (heights and ground) and pieces on its own small map, built with the `kit.ts` TownBuilder
     (`src/life/lights/wonders/kit.ts`; share it, do not copy it), plus its marks and a `version` number.
   - `src/life/lights/places/make.ts` finds every `*.place.ts` by `import.meta.glob` and calls `setPlaceMaker`. It
     is imported beside `src/life/lights/wonders/make.ts`.
   - Each (kind, variant) is built once per page and cached. A place turns 0 to 3 quarters, may mirror, and swaps
     colours within its region's palette subset, all seeded by its id.
   - A kind's folder also holds the usual slot files:
     - `<kind>.rules.ts` (what E or sailing through does);
     - `<kind>.lines.ts` (nine languages);
     - `<kind>.scene.ts` (`ready=place-<kind>`);
     - `<kind>.test.ts`.
   - Places are part of the outer stamp, so the version hash from World 06 covers the region tables and every
     recipe's `version`. A save made before this order is re-laid on load and loses nothing of hers. Extend
     `save-shape5.test.ts` to show it.
   - `src/world/big/regions/places.test.ts` checks every region's places on seeds 1 to 12:
     - land and pieces at least 12 from block lines;
     - at least 40 apart, middle to middle, and 10 apart edge to edge;
     - nothing within 24 of a wonder's box;
     - none on a road light or a buoy;
     - at most 3,000 place blocks in a region;
     - every structure under 150 cells, except the one signature place.

2. **Payments** in a new `src/empire/lights/places/tuning.ts`. Every payment is one-time; nothing pays a steady
   coin (Derek's quiet-income rule).
   - village gift 60 gold;
   - relic 150;
   - stones 40;
   - fallen watchtower 12 blocks and 30 gold;
   - chest 10 blocks and 80 gold;
   - trading post chart 100 gold to buy;
   - Greenhaven's welcome 150.
   A coin shows on every paying click.

3. **Eight kinds**, each with one or two variants, all in the palette and with the existing piece kinds only.
   Match the existing look: Sky-warm, rounded, never grey.
   - `fishing-village`, 18 to 24 across.
     - Six to nine houses round a cove, a pier of dock pieces, two boats tied up, nets (fence pieces) on poles.
     - E at the pier the first time: the headman's line and the gift. After that her ships may berth there.
   - `trading-post`, 18 to 24.
     - A big house with a stall row and a long pier.
     - E: for 100 gold, once, every place in its region is marked on her map.
   - `lone-house`, 8 to 10.
     - One house, a garden, smoke.
     - E: the hermit's line names the nearest find she has not taken and marks it on her map. Later visits give the
       next one.
   - `wreck`, 8 to 14.
     - A broken hull on a reef, half sunk, mast down.
     - She sails through it to take its salvage, the way a wreck find works now (`finds.ts`). Some wrecks say a
       line.
   - `small-island`, 12 to 24.
     - Land only: one of three seeded shapes (round, long, two humps). Trees come from the ground.
     - Once it lies in lit water she may build on it like any of her land. One in three hides a chest.
   - `ruin`, 14 to 22.
     - Broken walls and arches, a fallen pillar, the relic on a plinth.
     - E: the relic's gift and line, once.
   - `shrine`, 8 to 12.
     - Standing stones in a ring (pillar pieces), grass inside.
     - E: the stones' gift and line, once.
   - `watchtower` (variant 0, ruined), 6 to 8.
     - A broken stone tower on a rock.
     - E: its blocks and gold, once.
     - World 08 adds the armed variant.

4. **The Greenwood filled** (`src/world/big/regions/greenwood.region.ts`).
   - Ten places plus World 06's road lights. Positions are a starting point. Move any place up to 16 columns to pass
     the tests or to clear a road light, and write the moves in the Result.
   - The names go through `t()` and show only on the map and on the hover tag of a place that does something.

   | id | kind (variant) | at | name |
   |---|---|---|---|
   | greenhaven | signature (below) | (304, 48) | Greenhaven |
   | alder-cove | fishing-village (0) | (468, 214) | Alder Cove |
   | mill-landing | trading-post (0) | (296, 190) | Mill Landing |
   | charcoal | lone-house (0) | (288, 236) | the Charcoal Burner's |
   | timber-barge | wreck (0) | (424, 200) | the Timber Barge |
   | fern-isle | small-island (round, chest) | (484, 34) | Fern Isle |
   | mossback | small-island (long) | (386, 232) | Mossback |
   | old-sawmill | ruin (0) | (340, 226) | the Old Sawmill |
   | green-stones | shrine (0) | (330, 112) | the Green Stones |
   | fallen-watch | watchtower (0) | (436, 20) | Fallen Watch |

   - **Greenhaven** (the signature, up to 40 across and 800 blocks) is `src/life/lights/places/greenhaven/`.
     - A timber town at a river mouth: twelve to sixteen wood houses with red roofs up both banks, an arch bridge
       over the river, a windmill, log rafts (dock pieces) on the water, and a pine wood behind it, from height
       4 ground.
     - E at its pier the first time: the welcome gift and the reeve's line. It is a friendly town afterwards.
   - Greenwood ground leans to groves: the islands are grass with heights 2 to 6, so pines grow on the hills and
     groves in the flats. Houses take wood and red.

5. **Lines.** Every line a player reads is in `<kind>.lines.ts` or `greenhaven.lines.ts`, through `t()`, in all nine
   languages, in the same commit:
   - each place's name;
   - the headman's, hermit's and reeve's lines (two or three each, picked by seed);
   - the relic's and the stones' lines;
   - the trading post's offer;
   - the hover tags.
   Write them plain and short: a sailor's world, warm, a little odd, never jokey.

6. **Scenes.**
   - `ready=place-<kind>` for each of the eight kinds: her first boat 25 columns off the Greenwood's one of that
     kind, facing it, every light near it lit.
   - `ready=greenhaven`.
   - `ready=greenwood`: her first boat on the Greenwood road's last buoy, the region's road lights lit, heading for
     the World Tree, with Alder Cove and the Timber Barge in view on the way.
   - Re-run World 06's `ready=flyover` and record the worst frame and the heap with the places in.

## Done when
- Pictures at 1440 × 900 in `.context/world-07/`, every one opened:
  - one `place-<kind>.png` per kind;
  - `greenhaven.png`;
  - `greenwood-sail.png`, from the `greenwood` scene after 20 seconds of sailing;
  - `greenwood-map.png`, the map with the Greenwood's places marked after the trading post's chart;
  - `world-tree-from-alder-cove.png`.
- Tests through `tools/turn.sh heavy`, targeted only: `src/world/big` (with `regions`, `no-throw`, `save-shape5`),
  `src/life/lights/places`, `src/life/lights/opening/before.test.ts`. Also eslint on your files, and every-scene for
  your scenes on seed 7.
- Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` before and after.
- The fly-over: no frame over 50 ms, heap within 10%. Stamping all places takes under 50 ms (write the time).

## Yours to touch
- `src/world/big/places.ts`.
- `src/world/big/regions/**`.
- `src/life/lights/places/**` (new).
- `src/empire/lights/places/**` (new: tuning and rules glue).
- `src/life/lights/wonders/kit.ts` (to share it; change no wonder).
- The one import line beside `wonders/make.ts`.
- The map's place marks in the map view (find it from how the map draws wonder marks), as far as needed to show a
  place's mark.

## Not in this order
- Guarded places and territory (World 08).
- Other regions (cards).
- Sea tints (Look card).
- Bell buoys and road lights, already made by World 06.
- Anything on the near sea.

## Read
- WORLD-PLAN.md §4 to §8.
- `src/world/big/{wonders,finds,towns}.ts`.
- `src/life/lights/wonders/{make,kit,world-tree}.ts` and `world-tree.scene.ts` (`offWonder`, the scene pattern).
- `src/rules/roles/R-P01.tree-species.rule.ts` (trees by ground).
- `src/style/palette.ts`.

## Asks
(the builder writes asks to other areas here)

## Result   (the builder fills this in, then stops)
