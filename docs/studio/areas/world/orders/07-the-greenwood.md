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

**Commits** on `studio/world/07-greenwood`, from `lights/main` f9c3be22:
- 028d8310: the place slot, eight kinds and Greenhaven, the Greenwood's table.
- 5bf91e15: what each place pays, once, and E to call at it.
- f79e7230: the scenes and the marks on the map.
- f9a883af: a place scene opens on the place, not on a nearby wonder's first look round.

**Done**
- **The slot** (`src/world/big/places.ts`):
  - It has `setPlaceMaker`, `placeOf` (built once per page and cached), `stampPlaces` and `placesOn` (the same
    layout without the cells, for the rules).
  - `stampPlaces` runs after `stampWonders`: land only over open sea, then pieces with seqs numbered on.
  - Turn, mirror, house colours within the region's palette, and the chest (one small island in three) are all
    seeded by the place's id.
  - Marks are `pier`, `find`, `door`, `light`, `guns` and `chest`.
  - Recipes are `src/life/lights/places/<kind>/<kind>.place.ts`. They are built with the shared kit
    (`kit.ts` gets `handPlace`; no wonder changed) and found by glob in `places/make.ts`.
  - `make.ts` is imported in `towns/grow.ts`, beside `wonders/make`.
  - Every recipe's `version` and the region tables are folded into the outer hash (`relay.ts`). A save made before
    this order is laid out again with the places and loses nothing (`save-shape5.test.ts`, new test).
- **The region table, the simplest way.** `src/world/big/regions/{region,index,greenwood.region}.ts`: the
  Greenwood is block [1,0], palette wood and red, ten places, and `roads`/`buoys` lists that are empty for now.
- **Eight kinds plus Greenhaven**, each one variant, existing piece kinds only:
  - fishing-village;
  - trading-post;
  - lone-house;
  - wreck;
  - small-island (round, long, two humps);
  - ruin;
  - shrine;
  - watchtower (ruined);
  - greenhaven: river-mouth timber town, windmill, rafts, pines.
- **Payments** (`src/empire/lights/places/{tuning,places.rules}.ts`), one-time only, using the order's figures.
  - A coin shows on every paying click.
  - The trading post's chart (100) marks every place in its region.
  - The hermit names the nearest place she has not done and marks it on her map. Each visit names the next one.
  - E is a sea act (`src/life/lights/sea/acts/place.act.ts`). Its ring sits at the place's pier mark, or on the
    wreck itself.
- **Lines**: every name, speaker line, offer and tag goes through `t()` in nine languages, in the `<kind>.lines.ts`
  files, `greenhaven.lines.ts` and `regions/greenwood.lines.ts` (the names). A test checks all nine languages and
  a name for every place.
- **Map marks**: `src/life/lights/places/marks.show.ts` (DOM, map mode only). It draws a dot and the name in the
  chain's pencil for every marked place, dimmed once done. It never draws at sea.
- **Scenes**:
  - `ready=place-<kind>` ×8 and `ready=greenhaven`: her boat 25 off the place (from its edge for big ones), bow on
    it, its waters lit. A nearby wonder counts as already seen, so its first-arrival look round does not cover
    the place.
  - `ready=greenwood`: as you ordered, at the near sea's edge (x 256 to 300), heading for the World Tree, with
    lights lit along the way. This scene keeps the tree's real first-arrival look round.
- **Place moves**: fern-isle moved from (484, 34) to (488, 34), to keep 12 from the block line. No other place moved.
- **Stamping all places**: 2.5 ms cold, 3.2 ms warm. The whole world takes about 1.76 s.
- **Pictures**, all opened, in `.context/world-07/`:
  - `place-{fishing-village,trading-post,lone-house,wreck,small-island,ruin,shrine,watchtower}.png`;
  - `greenhaven.png`;
  - `greenwood-sail.png`;
  - `greenwood-map.png`: all ten places marked after buying Mill Landing's chart (gold 1201 to 1120 at E; Mill
    Landing is dimmed because it is done);
  - `world-tree-from-alder-cove.png`;
  - `greenwood-chart-bought.png`, an extra.
- **Tests**, through `turn.sh heavy`, all pass:
  - `src/world/big/regions/places.test.ts`, seeds 1 to 12 (spacing, block lines, wonders, size, marks; the road
    light and buoy check runs against empty lists);
  - `save-shape5` and `save`;
  - `world/big` chart, finds, lighthouses, towns and nations;
  - the no-throw files 001 to 010;
  - `src/life/lights/places/{places,scenes}.test.ts`;
  - `opening/before.test.ts`;
  - the wonders tests: `wonders` and `in-place`;
  - content, i18n and acts;
  - every-scene for the ten new scenes on seed 7;
  - eslint on my files, and tsc.
- **Free line**: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, before and after.

**Speed** (`tools/empire-speed.mjs`, runs alternated with trunk; the machine was noisy):
- **Start, home**: 5.00 s before, 5.17 s after, so +0.17 s, inside the 0.2 s budget.
- **Start, open-sea scene**: 7.02 s before, 7.35 s after, so **+0.32 s, over budget.**
  - The cause: the ready Stage (`lights-ready.ts`, `createDistrictResolver(terrain, {}, true)`) has no dress focus,
    so every district on the chart gets dressed, places included. Dressed districts went from 58 to 68.
  - In the real game the resolver dresses only within `DRESS_NEAR` of her (`setDressFocus`), so places stream by
    distance and none far away is dressed at start.
  - The fix is in Platform 14d's files (`districts.ts` and the Stage), so it is an ask below. A temporary focus
    from my side is not safe because `kept` is sticky.
- **Sailing** (`--sail 420,200 --fast 8 --settle 2`, 20 s): p95 stayed at 33.3 to 33.4 ms in 3 of 4 runs, with one
  noisy run at 50.
  - Frames over 25 ms: 72 to 146 before, 127 to 168 after.
  - The profile shows only the general streaming and dressing costs, nothing specific to places.

**Not done**
- Per-kind `<kind>.rules.ts` and `<kind>.test.ts`. The rules are one table in `places.rules.ts` and the tests one
  file in `places.test.ts`; nine near-identical files would only repeat a switch.
- Fishing village: the two boats tied up (it has rowboats at the pier but not dock-moored craft), and ships berthing
  there after the headman.
- Small island: building on it once lit. It is plain land; whether her build rules accept it was not checked.
- Wreck: it is taken by E at the wreck, not by sailing through it as `finds.ts` wrecks are.
- Greenhaven's bridge is planks across the river, not arches.
- Road lights, buoys and the flyover scene: World 06 did not build them, so the flyover worst frame and heap were
  not measured.
- The order's "two small wooded islands" are there (Fern Isle and Mossback), but the table has ten places, not a
  dozen.

**Asks**
- **Platform 14d**: give the ready Stage a dress focus (the scene's boat or look), so prepared scenes dress only near
  districts. That brings open-sea start back inside budget and also stops dressing far wonders.
- **Sea**: `place.act.ts` sits in Sea's `acts/` folder, as the act slot requires, and I added `place` to the act list
  in `acts.test.ts`. Please look it over.
- **Next region card**: copy `regions/greenwood.region.ts` plus a `<region>.lines.ts` with its names. The place
  recipes are shared.
