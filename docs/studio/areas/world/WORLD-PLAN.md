# The World plan: a big sea full of ordinary places, with the wonders spread out

Owner: World lead. Written 2026-12-15 after Derek saw the wonders on the dev site. It is the plan for World 06
and on, and for the world's cards (`CARDS.md`). The orders are in `orders/06-*.md` and on.

## 1. What Derek said, and what it means

- "the world in between them is just not very filled out"
- The wonders are too close: you can "explore them in like 10 minutes".
- He wants "a reasonable size" with "small things like outposts", "little towns, a lot of little things", and
  "smaller islands" that "fit into the world instead of just being this mega build".
- "these monuments are monuments, they're special, but you have to encounter a reasonable amount of normal stuff".
- "from there most of it is just filling in a really beautiful world; that's your next big task for the campaign."
- He likes exploring and the cannon fights, and wants the ships for combat and for exploring to feel better.

So the work is this:
- Make the chart four times the area.
- Put each wonder in its own region, a few minutes' sail from the last.
- Fill the sea between them with about 160 ordinary places. On a sail she meets one every 20 to 30 seconds.
- Make most of these places do one small, plain thing.

The wonders stay special because they are rare and seen from far off. The ordinary places are small and never show
through the mist.

## 2. The size

Today the chart is 512 × 512. The near sea is 0..256 each way, and the ten wonders stand 90 to 330 columns from
home's fire.

**The chart becomes 1024 × 1024.** That makes sixteen blocks of 256 × 256. Block (0,0) is the near sea, exactly as
it is today. The other fifteen are regions, one per block, and ten of them hold a wonder. A bigger chart (2048)
would mean four times as many places to fill and 4 MB of `seen` in every save, and it would make every whole-map
pass four times slower. If 1024 ever proves small, the same rule grows it again: only the sea beyond grows.

Sailing times are straight lines from home's fire (about (120,115)) at the first boat's 2.6 columns a second. A
galleon takes about 1.37 times as long.

| Wonder | Region (block) | Middle | From the fire | Sailing |
|---|---|---|---|---|
| World Tree | the Greenwood (1,0) | (412, 96) | 293 | 1.9 min |
| Sky Village | the Stilt Shallows (0,1) | (104, 404) | 289 | 1.9 min |
| Drowned Cathedral | the Drowned Reach (1,1) | (392, 372) | 374 | 2.4 min |
| Upside-Down City | the Hanging Crags (2,0) | (652, 150) | 533 | 3.4 min |
| Sea Wall | the Strait (2,1) | (628, 424) | 595 | 3.8 min |
| Star Fortress | the Red Sails' Waters (1,2) | (360, 660) | 596 | 3.8 min |
| Floating Isles | the Middle (2,2) | (650, 630) | 739 | 4.7 min |
| Babel Spire | Babel's Reach (3,0) | (904, 128) | 784 | 5.0 min |
| Colossus | the Colossus Harbour (1,3) | (388, 904) | 833 | 5.3 min |
| Great Lighthouse | the Great's Waters (3,3) | (896, 896) | 1101 | 7.1 min (galleon 9.7) |

- Neighbouring wonders are 207 to 290 columns apart, which is 1.3 to 2 minutes of open sailing.
- A raw tour of every wonder is about 3,000 columns, or 19 minutes with nothing in the way.
- Real play is far slower. Her lamp reaches only so far past lit water, so she has to light the road lights one by
  one, and a new ship is needed for each ring (§8). In the first three regions she stops at a place every 20 to 30
  seconds. Seeing the whole chart takes hours, and the campaign takes days.

The five blocks with no wonder are regions too:
- the Banks (0,2): the fishing and market heartland;
- the Wreck Coast (0,3);
- the Iron Anchorage (3,1): the Iron Fleet's home;
- the Grey Court (3,2);
- the Stacks (2,3): a raiders' haven among sea stacks.

**Placement rule.**
- Every wonder's box plus a 12-column margin lies wholly inside its block.
- Every place's land and pieces lie at least 12 columns from any block line (multiples of 256).
- Places are at least 10 columns apart, edge to edge.
- The reason: a district's box is its land plus 8 columns of water (`DISTRICT_REACH`). A box that crosses a block
  line sets high key bits, and `occupancy.fact.ts` then sizes its arrays by millions. That is the 256-block limit,
  and it is why the lanes along block lines stay open water.

## 3. Save safety

Players have lost towns before and were upset. None may be lost now.

- **The near sea (0..256 each way) stays exactly as it is:** land, finds, towns, the Red Sails' fort, the ten
  lights, her pieces. `before.test.ts` and the no-throw fingerprints must pass unchanged. Never re-take them.
- **Keys.** `src/core/grid.ts` takes x and z to 10 bits (MAP_MAX 1024).
  - Today's x bit 8 becomes `((x>>8)&1)<<22`.
  - x bit 9 goes to bit 24 and z bit 9 to bit 25.
  - `colKey` gains bits 18 and 19, so COL_LIMIT becomes 1<<20.
  - The key of every cell with x and z below 512 keeps the same number, so old saves read the same.
- **Landing shape 5.** A new shape means "the 1024 chart with the spread wonders". Shape 4 saves (today's chart)
  are moved to 5 on load:
  1. Everything inside the near sea is kept as saved.
  2. Beyond it, the world's own pieces are dropped. A piece is the world's own if its seq is below `baseSeq`, or if
     it lies in a re-laid range (below).
  3. The new outer stamp is laid. Its seqs are numbered from the record's `nextSeq`, and that seq range is recorded
     in a new state list `laid: [from, to][]`. `own.ts`, `blocks.ts` (`spentIn`) and every other `seq >= baseSeq`
     test treat seqs in `laid` as the world's own, never hers. Without this, every re-laid wonder would count as
     her building and her spending.
  4. Her own pieces beyond the near sea are kept, with the ground under them. A new record field
     `ground: [index, height, material][]` saves the columns under her pieces beyond the near sea, and it is put
     back after the stamp, so her town never floats or sinks.
  5. Lit and taken states are kept by id. A wonder or place that is lit or taken is stamped without its cannons.
  6. `seen` and land edits beyond the near sea are dropped: the world there is new.
  7. A ship berthed or sailing beyond the near sea is moved to her home berth.
- **Version hash.** The outer stamp carries a hash of the region tables and recipes' version numbers, saved in the
  record. When a later World or card order changes the outer sea, the hash changes, and the same re-lay runs on load.
  This is how every region card can land without breaking a save.
- Shapes 1 to 3 (old saves from before the chart) open as today, widened onto the 1024 map, with open sea beyond.
- `readRecord` already widens 256 to a bigger map. It must widen 512 to 1024 the same way, and the same for `seen`.
- `CHAIN.map` (lighthouses/tuning.ts) becomes 1024 and follows `EMPIRE_SIZE`.

## 4. Regions

A region is one block, named on the map. It is anchored by its wonder if it has one, and it has its own character in
five things:
- the sea's tint;
- island shapes;
- building style (palette subset and roofs);
- people (who lives there and what they say);
- trees, steered through the ground they grow on.

There is no new art and no new palette. Trees follow the ground rule (`R-P01.tree-species`): sand by water gives
palm, a shore gives willow, height 4 and up gives pine, five or more touching give a grove. A region gets its trees
by the ground its islands are made of.

**Sea tint.** A gentle shift within the existing water ramp: at most ±8% lightness and ±10° hue, never grey. It is
blended over 48 columns at block borders. The Look crew sets the numbers (a card).

| Region | Sea | Islands | Building | People | Trees |
|---|---|---|---|---|---|
| Greenwood | a touch greener | big wooded islands, river mouths | wood, red roofs | woodcutters, charcoal burners | groves, pine on the hills |
| Stilt Shallows | pale, shallow, wide sand bars | low sand flats | wood on stilts (dock pieces), yellow | stilt fishers | palms, willows |
| Drowned Reach | a little deeper blue | broken islands, drowned walls | grey stone, half sunk | divers, bell ringers | willows, few |
| Hanging Crags | dark blue, sheer | tall rock islands, terrain 8 to 14 | stone, tiered on ledges | goatherds, ropers | pines |
| Strait | cold blue, narrow channels | long ridges either side of channels | stone towers | toll keepers | pines, bush |
| Red Sails' Waters | warm | low red-rock islets | brick, red, palisades | Red Sails | cypress, bush |
| the Middle | bright | small rounded isles | marble, mixed | traders from everywhere | round trees, fruit |
| Banks | green-grey shallows, never grey | flat sandy banks | wood, pink and yellow | fishers, net makers | palms |
| Wreck Coast | dark teal | reefs, black rock | salvaged wood | wreckers | bush |
| Babel's Reach | pale | stepped stone isles | marble, pillars | scribes | cypress |
| Iron Anchorage | steel blue | harbour moles | stone, dark | Iron Fleet | few |
| Grey Court | cool | one big castle rock and small isles | stone walls | the Court's guards | pine |
| Stacks | deep | sea stacks to 14 high, arches | rope and wood | raiders | none |
| Colossus Harbour | warm turquoise | a ruined city shore | marble, arches | harbour folk | round trees |
| the Great's Waters | dusk-warm | bare rock, few | stone, lamps | lamp keepers | none |

## 5. Place kinds

Everything not a wonder is a place. Each kind is small, reads at a glance, and does one plain thing. Sizes are the
land across; block counts are the most a recipe may lay.

| Kind | Size | Blocks | What she does there | Regions |
|---|---|---|---|---|
| Road light | 10-14 | ≤ 80 | relights it with E for gold; lights 30 of water | all |
| Fishing village | 18-24 | ≤ 300 | trades; the headman says a line | Greenwood, Shallows, Banks, Middle, Colossus |
| Watchtower, ruined | 6-8 | ≤ 60 | a find: blocks and a little gold | all but the Great's |
| Watchtower, armed | 6-8 | ≤ 60 | one cannon; blast it and gold and blocks float | ring 2 and 3 |
| Nation outpost | 16-20 | ≤ 250 | 2 to 4 cannons and a patrol ship; taken, it is hers (§8) | Red Sails, Iron, Grey Court, Strait |
| Raider camp | 14-18 | ≤ 150 | longships come out within 40; beaten, its stash floats; it stays empty | Stacks, Wreck Coast, Red Sails |
| Wreck on a reef | 8-14 | ≤ 60 | sail-through pickup; some say a line | all |
| Reef or shoal | 20-40 | land only | a maze to steer through | Wreck Coast, Banks, Shallows |
| Small wild island | 12-24 | trees only | buildable once lit; one in three hides a chest | all |
| Ruin | 14-22 | ≤ 150 | a relic: one-time gold and a line | Drowned, Babel, Colossus, Crags |
| Trading post | 18-24 | ≤ 250 | trade; mend at its pier; at most one per region | ring 1 and 2 |
| Lone house (hermit) | 8-10 | ≤ 30 | says where a nearby find is and marks it on her map | all |
| Survivor town | 28-36 | ≤ 600 | trade; the trader sails from it | Greenwood, Banks, Middle, Colossus |
| Sea stack and arch | 6-14, land to 14 high | land only | a landmark to sail under | Stacks, Crags, Strait |
| Old causeway | 30-40 long | ≤ 150 | sail under its arches; blast a fallen span for a shortcut | Drowned, Colossus |
| Shrine / standing stones | 8-12 | ≤ 40 | a find: a little gold and a line | Greenwood, Crags, Babel |
| Dockyard | 24-30 | ≤ 400 | taken, it is her forward shipyard | Iron Anchorage |
| Signature place | ≤ 48 | ≤ 800 | the region's own (below) | one per region |

Sea things she meets (whales, squalls, castaways, driftwood) belong to the Sea area's met slot, not here.

Signature places, one per region:
- Greenhaven: a timber town at a river mouth, with log rafts.
- Stiltwater: a village on stilts over the shallows.
- the Bell Tower: a drowned town's church tower out of the water.
- Ledge Town: houses in tiers up a crag, with stairs.
- the Toll House: a customs fort on a rock in mid-strait.
- Red Harbour: the Red Sails' free port, behind a boom.
- the Crossroads Inn: the island where every road meets.
- Herring Town: the biggest fishing town, with drying racks and a long pier.
- the Ship Graveyard: a bay of a dozen hulks.
- the Scribes' Steps: a stepped library ruin.
- the Iron Dockyard.
- the Grey Keep: a castle on a rock.
- the Raiders' Nest: a camp across five stacks, with rope bridges.
- the Old Harbour: a ruined port around the Colossus's channel.
- Last Light: a keepers' village on the Great's approach.

## 6. Density

- Ring 1 and ring 2 regions hold about 12 places each, ring 3 regions about 10, and the Great's Waters 8. That is
  about 164 places in all, roughly 40 of them road lights.
- No two places nearer than 40 columns, middle to middle. Land is at least 10 apart, edge to edge.
- From any open-sea column of a region, at least one place lies within 60 columns (about 23 seconds), and at most
  3 lie within 60.
- Nothing within 24 columns of a wonder's box, except its foot light and, for a guarded wonder, its outposts.
- The lanes along block lines stay open water; only bell buoys stand in them.
- Ordinary places never show through the mist. Only wonders do (`WONDER_SIGHT`).
- A region's mix, roughly:
  - 3 road lights;
  - 1 signature place;
  - 1 village or town;
  - 2 or 3 small finds (wreck, shrine, ruin, hermit);
  - 1 or 2 small islands;
  - 1 or 2 kinds of the region's own;
  - for a guarded region, 2 or 3 guarded places.

## 7. How places are made

Places are hand-built recipes with seeded variation, placed by hand in region tables, the same way the wonders are
made.

- **Recipes.** One file per kind at `src/life/lights/places/<kind>/<kind>.place.ts`, found by glob and handed to
  the world like `setWonderMaker` (`setPlaceMaker(kind, make)`). A recipe draws its land and its pieces on its own
  small map with the `kit.ts` TownBuilder. It takes a variant (0 to 2) and a seed, and returns the land, the pieces
  and its marks: the light, the guns, the pier, the find spot.
- **Variation.** Each (kind, variant) is built once per page load and cached. Each place then turns it 0 to 3
  quarters, may mirror it, and swaps colours within its region's palette subset, all seeded by its id. So two
  fishing villages in a region never look the same.
- **Region tables.** `src/world/big/regions/<region>.region.ts`, found by glob, each holding:
  - `id`, `name` and `block`;
  - `tint`, the Look card's numbers;
  - `ground`, the island ground mix;
  - `places`: `[{ id, kind, variant, x, z, turn }]`, every x and z picked by hand, with the placement rules
    checked by a test;
  - `roads`: the road lights;
  - `buoys`: the bell buoys.
- **Stamp.** `stampPlaces` follows `stampWonders`: land first, then pieces, with seqs numbered on, and the result
  (`WorldPlace`) carries id, kind, region, box, marks and cells. The world layer may not import recipes; the maker
  file is imported with the town maker (`src/life/lights/towns/grow.ts`).
- **Islands with no recipe.** Small wild islands, reefs and stacks are land only, drawn by a small seeded shape
  function per kind (`src/world/big/regions/shapes.ts`). Trees come from the ground rule.

## 8. Performance budget

Platform 14 is making rendering and startup stream by distance at the same time as this work. These numbers are
what World promises it.

| Thing | Budget |
|---|---|
| Place blocks in one region | ≤ 3,000 |
| Place blocks in the whole outer sea | ≤ 45,000 (the near sea and the wonders are on top of this) |
| One structure | < 150 cells, so the stream may drop it far off; one signature structure per region may be kept |
| One recipe build, cached | ≤ 20 ms |
| Stamping every place on the chart | ≤ 50 ms |
| One place's district resolving | ≤ 30 ms, only when the stream asks for it |
| Life near her (within 120) | ≤ 2 boats and ≤ 8 walkers per place |
| Far draws | one landmark per place, ≤ 20 per region |

A fly-over scene (`ready=flyover`) crosses three regions at helm height. No frame may go over 50 ms, and the heap
must end where it started, give or take 10%. World 06 and World 07 each run it and write the numbers in their Result.

## 9. How the campaign threads through

**Lights are the road.**
- The near sea keeps its ten lights. Each region adds 2 to 4 road lights, numbered 21 and up and set on rock
  islets.
- Spacing follows the lamp. The reach rule says a dead light D columns from the nearest lit light can be reached
  when D ≤ 30 (lit water) + lamp.
  - First boat or skiff: D ≤ 70, ring 1's spacing.
  - Cog: D ≤ 105, from ring 1 into ring 2.
  - Galleon: D ≤ 160, from ring 2 into ring 3.
  - Pathfinder (new): about 220, for the Great's approach.
- **Bell buoys** mark three old roads out of the near sea's lit water: east to the Greenwood, south to the Stilt
  Shallows, and south-east to the Drowned Reach.
  - One buoy every 60 columns of open water, at least 10 from land and from finds.
  - A buoy is a sea light (`addSeaLight`), not a block. Rung with E for 50 gold, it lights 20 of water.
- Road lights do not count toward the Great's lock. The ten near lights and the nine wonders' lights do.
- **Guards vary.** Some road lights have none (pay to light). Some have a gun on the rock (blast it first), a ship
  that patrols (sink it), or a fort beside (take it).
- **Wonder light prices.** At today's 12 gold a column from the fire, the Great's Waters would cost 13,000 and
  more. The price becomes 12 a column up to 400, then 4 a column beyond, rounded to 100, capped at 7,000.

**Territory.**
- Beat a nation outpost's guns and it is hers. It joins the `joined` list `own.ts` already reads.
- Its land is lit for 16 columns, it pays gold a second like a joined town, and the raids that came from it end.
- A region is hers when its wonder's light and all its outposts are hers. Its name on the map turns to her colour,
  and its raids stop.

**Ships.** These are asks to Sea and Fighting, and their cards are in CARDS.md. Derek wants combat and exploring to
feel better, and each kind must look different, at sea and on the slip.
- **Pathfinder** (exploring): top 2.8, lamp 220, 2 guns, 1,800 gold, 45 s on the slip.
- **Frigate** (fighting): top 2.4, lamp 100, 8 guns, 2,400 gold.

**Days.**
- **Day 1:** the near sea, as now.
- **Day 2:** the three roads and ring 1 (the Greenwood, the Stilt Shallows, the Drowned Reach). The unguarded wonders
  are lit for gold, and the cog is built.
- **Day 3:** ring 2 (the Crags, the Strait, the Red Sails' Waters, the Middle, the Banks). First outposts taken,
  first frigates and the galleon.
- **Day 4:** ring 3 (Babel's Reach, the Iron Anchorage, the Grey Court, the Stacks, the Wreck Coast, the Colossus
  Harbour). The pathfinder.
- **Day 5:** the Great's Waters and the boss.

## 10. The orders

- **World 06, the wide chart:**
  - the 1024 keys;
  - region tables as data (empty places);
  - the wonders moved;
  - road lights and bell buoys;
  - landing shape 5 with the re-lay, `laid` and `ground`;
  - CHAIN.map, wonder sight and wonder light prices.
- **World 07, the Greenwood:**
  - the place slot (`setPlaceMaker`, `stampPlaces`, region places);
  - eight kinds;
  - the Greenwood filled as the pattern every region card follows.
- **World 08, the Red Sails' Waters:**
  - guarded places (nation outpost, armed watchtower, raider camp) and territory;
  - the Red Sails' Waters filled.
- **Then the cards** (`CARDS.md`): one card per remaining region, one per new kind, the Look tints, and the asks
  to Sea, Fighting, Lighthouses and Platform.
