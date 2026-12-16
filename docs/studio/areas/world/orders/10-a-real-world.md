# World 10 A real world: continents, mountain ranges, deep and shallow water      (core)
Branch: `studio/world/10-real-world`   Worktree: `prague/.context/wt-studio-world10`   From: lights/main (`945a0b63` or later)
Model: Opus 5.5. Browser: yes, one, port 5396, only through `tools/turn.sh gpu`. About 150 turns, stop at 180.
Beside you: Sea 25 (`wt-studio-sea25`: invisible hull stops, the burned longship moved far off, birds in the mist, the
explored chart's haze on the map and in the world) and Platform 19 (`wt-studio-platform19`: the dig spike). Never touch
their worktrees. Keep out of the mist/explored haze (Sea 25's): you own the land and the water's colour.

## Derek, 2026-12-16 (his words)
"Draw more distinction between deep water and shallow water, just a shades thing; it would correspond to the biomes.
And take inspiration from geography: if you look at the map from above, it doesn't really look like a real continent or
a real island archipelago. It looks like a bunch of big dots, which is not how natural geography is. I want to be able to
zoom out on the map and it could feasibly be a real satellite view, a pixelated version of a map. I want to see some
semi-real-looking geographical features, and more elevation. There are not really mountains that jut out of the water;
if there are, they're very isolated things, not part of a cohesive landscape. It doesn't feel like a world right now. It
feels like small pimples on the top. That's the primary criticism I have for the ocean."

## What the player gets
1. **Land that reads as real geography from above**: a few large landmasses (a continent or two, big islands) and real
   archipelagos, made the way land is: tectonic-style ridgelines and mountain ranges as each landmass's spine; ground
   falling from the ranges through hills and valleys to coastal plains; rivers' valleys and fjord-like inlets; peninsulas,
   capes, gulfs, straits, barrier islands, atolls in warm water. The test: `node tools/chart-look.mjs` of the whole chart,
   squinted at, could pass for a pixelated satellite picture of a real place. Look at real maps (the Aegean, Japan, the
   Philippines, Norway's coast, the Caribbean) for proportion: many small islands near big ones, coasts fractal at every
   scale, land clustered, not spread evenly.
2. **Elevation**: mountain ranges that rise high out of the sea and run on (the game's terrain heights to its top levels,
   with rock and snowy crag tops where the ground allows), a cohesive landscape, never lone stacks.
3. **Deep and shallow water as shades**, on the map and in the 3D sea: deep ocean dark, continental shelves turquoise,
   shoals and lagoons pale, banded by depth; each region's water its own (warm turquoise lagoons, temperate blue-green,
   cold dark northern water) following its biome. The 3D water's colour is in the shared surface shader
   (`src/render/shaders/surface.ts`, where the Windows shader freeze lived: memory `little-city-windows-shader-freeze`):
   add depth tint only behind an Empire-only define or uniform that the Free build never sets, keep the Free digest and
   its pixels identical, and add no new render target.
4. **Keep fixed**: the near sea (0..256 each way, her home island and its harbour: Slice 04's start depends on it), every
   wonder's own recipe and slot, every place's reachability by water (`geography/reach.test.ts`), the lanes between
   regions (or replace them with natural straits that still connect), and speed (Platform 17/18's numbers; the geography
   is baked once per build: `geography.worker.ts`, `soon.ts`).
5. **Mountains worth defending, later**: leave in `chains.ts` (or its successor) named peaks and passes per region, so a
   later order can put lookout towers on them; list them in the Result.

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3; World 09's order and Result (`09-the-map-reads-as-a-map.md`, all of it:
how the geography is made and its traps); `src/world/big/geography/*`, `src/world/big/chart.ts`, `src/render/worldmap.ts`.

## Hard requirements
1. Free build unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`; `tools/free-graph.test.ts` passes.
2. Pictures, before and after, in `docs/studio/areas/world/pictures/10-*.png`: the whole chart from above, two regions up
   close, and the built game at the helm in three regions (water shades visible) and from the survey (`?empire=new&survey=1`).
   Open each; judge by them.
3. Empire old saves need not be kept; must open without throwing. Raise the geography version.
4. Speed: start time and sailing frames measured before and after (`tools/empire-speed.mjs`), memory at ×2
   (`tools/page-memory.mjs`): no worse beyond noise.
5. Targeted tests only; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution.

## Result (write it at the end of this file)
What you made, the pictures, scenes, the named peaks and passes, numbers, what is not done, tests, Asks.

---

## Result (2026-12-16, branch `studio/world/10-real-world`)

### What I made
- **The land is made as land is** (`src/world/big/geography/`). `chains.ts` is now the design as a geographer would
  write it: each landmass a SPINE (a mountain range: points with a crest height and how far its ground runs to the sea),
  banks (spines under the water), atolls, karst-tower and skerry fields, the named PEAKS and PASSES, and the ANCHORS
  (every region place's coast). `geography.ts` turns it into an elevation in levels: (1 - u)² from each crest (steep
  tops, long coastal plains), under the water a shelf and a slope to the deep; the outline broken by noise at seven
  scales (a coast fractal at every scale), ridged spurs and gullies on the mountains, valleys that drown into inlets
  and fjords at the coast, islets on the shelves, widths that swell and narrow along a land and differ side to side,
  shores whose floor falls fast off some coasts and slowly off others. Heights now run to 16 (the top level; ~5,000
  columns at 12 or more), rock on the high and steep ground, sand only on beaches. Where a land crosses a block line
  the lane cuts it into a strait between capes, and the cut land is **drowned land** (deeper where it was higher), so
  the depths follow the old coast, never the lane. The same is done round each wonder's box (rounded). Places sit on
  a coast with low ground behind and open water before (afloat ones in shallows); none moved.
- **The chart**: the Northern Highlands across the north (the Hanging Crags round the Upside-Down City's gulf, the Crag
  Sound, Babel's Reach round the Spire's sound, the Iron Anchorage down the east), the Greenwood's horseshoe isle and
  sound, the Drowned Reach's ria coast, the Strait's two mountain islands, the Grey Court (a high island cut by fjords),
  the warm West Shallows (barrier bars and keys, the Stilt Shoal, the Banks' cays off a low green coast), the Old
  Country in the south-west (the Wreck Coast's mountains, a strait, the Colossus Harbour's two islands), the Red Sails'
  drowned caldera, the Middle's atolls and one high island, the Stacks (karst towers as in Ha Long Bay), the Great's
  skerries. 215 islands beyond the near sea (before 203), biggest 26.7k columns (before 5.6k); land 10-42% a block.
- **The map** (`src/render/worldmap.ts`, only when a chart has a shelf: the Free map is untouched): water in six depth
  bands with soft edges, in three waters by region (cold north and east, mild, warm west and south: `WARMTH`), and the
  land in relief (lit from the north-west, rock paling as it climbs, the highest tops near white, ink thinner on
  mountains).
- **The sea at the helm shows its depth** (`src/render/shaders/surface.ts`, `src/render/index.ts`): an Empire-only
  `SEA_DEPTH` define set when the view is made for a world wider than the Free island (one program, never a second
  compile; the Free shaders are unchanged token for token), a 512² RG data texture (depth, warmth; 0.5 MB, no render
  target) from the shape's shelf, and the same bands and waters as the map, lifted 30% toward the game's pale sea.
- **Old saves**: `GEOGRAPHY_VERSION` 2; `relay.ts` folds the whole design into the outer hash, so a kept Empire's outer
  sea is laid anew (World 09's re-lay; `save-before-09` passes).
- **Speed work**: the geography's ranges are worked out every 4 columns and read between, the width noise skipped where
  a range cannot win, the place anchors bucketed: ~300-345 ms in node against the old 234-330 (it runs in the worker).
- `tools/chart-look.main.ts`: draws at the chart's own map scale (`--px 1` was broken on the 1024 chart) and the
  `--quick` view is hill-shaded.

### Pictures (`docs/studio/areas/world/pictures/`)
- `10-before-chart.png`, `10-after-chart.png`: the whole chart from above (`node tools/chart-look.mjs --px 1`).
- `10-after-east.png` (the Iron Anchorage and the Grey Court, 2x), `10-after-southwest.png` (the Banks, the Old Country,
  the Red Sails' caldera, 2x).
- At the helm, built game: `10-helm-highlands.png` (cold, the Crag Sound), `10-helm-warm-banks.png` (warm turquoise
  shoals), `10-helm-red-sails-waters.png` (mild, depth bands; before: `10-before-helm-red-sails-waters.png`, one flat
  blue), `10-helm-greenwood.png` (before: `10-before-helm-greenwood.png`), `10-helm-grey-court.png`, `10-helm-stacks.png`.
- Survey (`?empire=new&survey=1`): `10-before-survey.png`, `10-after-survey.png`.

Honest reading: from above it now reads as a real archipelago with continents, mountain spines, fjords, shelves and
deep water; the four-by-four rhythm is much softer but still felt in places (each wonder sits in its own water in its
block, and a few straits at block lines run straighter than nature would, the Crag Sound's north end most). At the
helm the mountains are the game's terraces stacked high: they read as mountains, a little like stepped plateaus.

### Scenes
New (`src/life/lights/lands/`, tested by `lands.test.ts` as the shell opens them): `?empire=new&ready=highlands`
(the Crag Sound, cold), `ready=grey-court`, `ready=warm-banks`, `ready=stacks`. They count every wonder's first look
round as had (else the Upside-Down City took the helm's eye in the Crag Sound). Existing ones still open:
`greenwood`, `red-sails-waters`, the wonders', `survey=1`.

### Named peaks and passes (`chains.ts` PEAKS, PASSES; heights in levels)
| region | peaks | passes |
|---|---|---|
| Hanging Crags (2,0) | Greycrown (610,72) 16, the Hangman (716,58) 16 | the Crag Gap (664,66) 4 |
| Babel's Reach (3,0) | Babel Horn (858,51) 16, the Thorn (948,62) 14 | the Reach Saddle (904,56) 9-16 |
| Iron Anchorage (3,1) | Iron Head (893,334) 16 | the Iron Gate (915,372) 1-2 (a low gap) |
| The Strait (2,1) | Strand Fell (696,321) 16 | the Strand Pass (660,332) 4-6 |
| Grey Court (3,2) | the Court Tower (884,626) 16, Wing Peak (942,602) 16 | the Court Pass (914,612) 6-8 |
| Wreck Coast (0,3) | Wreckwatch (98,890) 16 | Wreck Neck (150,935) 5-7 |
| Greenwood (1,0) | Oakcrown (490,94) 14 | |
| The Stacks (2,3) | the Needle (672,802) 16 | |
The geography test holds every peak a summit (11 or more within 8 columns) and every pass land under the range round it.

### Numbers
- Free digest `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` (unchanged); `tools/free-graph.test.ts` passes.
- Built game, 1440 × 900, `--quality 0`, both builds back to back (base = `3b6809b1` built from `git archive`):

| | home first frame | open-sea | colossus | steady frames | draw ms |
|---|---|---|---|---|---|
| before | 2.33 s | 3.90 s | 3.97 s | median 16.7 all | 1.3 / 1.9 / 1.7 |
| after | 2.51 s | 4.24 s | 4.19 s | median 16.7 all | 1.3 / 1.9 / 1.5 |

  Earlier pairs: +0.14 to +0.20 s. **Start is 0.15-0.35 s slower** (the district partition 62 → 110 ms and the scene's
  stage work grow with the land). **Sailing** (colossus, `--sail ahead,400`, two runs each): median 16.7 both, frames
  over 25 ms 30/57 → 87/86, over 50 ms 4/6 → 12/13, p95 16.8-33.3 → 33.4. Profile: drawing, district polls and facts,
  far silhouettes, nav joins, castle-finding all grow with the land; no one hot spot in World's files.
- Memory at 2x (`page-memory`, open-sea, 40 s): live heap after a collection 206 → 247 MB; graphics 577 → 630 MB
  (vertex buffers 162 → 216 MB: the terrain of 2.7x the land and 3.3x the cliff faces). Peak heap and resident figures
  vary more between runs than between builds.
- Outer sea: 217.8k land columns (before 83.3k), 164.8k cliff faces (50.2k), trees 8,993 (8,744), pieces 56.8k (56.5k).

### Not done
- **Speed and memory do not fully hold** (above): the order's "no worse beyond noise" is not met. The cost is the land
  itself; see Asks 1-2. A cheap lever if Derek prefers it: thinner ranges (the `w` of the design) trade land for speed.
- Snow: there is no snow ground in the 3D game, so the high tops are bare rock there; only the map paints them pale.
- Rivers as water (valleys are cut, but no river runs in them).
- The Greenwood stays an archipelago of smaller isles: its twelve places pin its coasts.
- The near sea (block 0,0) is untouched by rule; from above it is the one block still of round islands.

### Tests run (all pass)
`src/world/big/geography/` (geography incl. new peaks/passes/anchors tests, reach), `src/life/lights/lands/`,
`save-before-09`, `save-shape5`, `no-throw/001-010`, `life/lights/opening/before`, `regions/places`, `empire-world`,
`chart`, `render/worldmap`, `render/worldmap-near`, `render/packed`, `app/ready/scene`, `tools/free-graph`; typecheck;
eslint on every changed file. No fingerprint re-taken.

### Traps
- Land is kept LANE = 10 columns from block lines (a district's box is its land plus 8: it stays in its block). World
  Plan §2 still says 12 for places; places are unchanged.
- A place added to a region needs an ANCHOR in `chains.ts` (the test fails without it): its coast is made for it.
- A heading of exactly 0 in a scene's `state.voyage` seemed to be ignored by the shell in one try (I aimed a hair off
  north; not chased).
- A scene near a wonder must count its first look round as had, or the helm turns to the wonder.
- `*.scene.ts` may import shell code, other files under `src/life` may not: the land scenes' helper lives in
  `highlands.scene.ts`.

### Asks
1. **Platform: the far land's cost.** Terrain meshes are kept for the whole world (graphics +53 MB, live heap +41 MB at
   2x) and districts, facts, nav joins, castle-finding and far silhouettes grow with land while sailing. Streaming the
   terrain by distance and a look at `partition`/`findCastles` on big landmasses would take the cost back.
2. Director/Derek: accept the speed and memory cost for the world, or ask me (or a fresh World order) to thin the
   ranges until the numbers hold.
3. At merge: every kept Empire's outer sea is laid anew on first load (as World 09's).
4. Look: a snowy ground for the highest tops in 3D (a material, not mine).
