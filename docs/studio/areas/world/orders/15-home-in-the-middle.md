# World 15 Home nearer the middle; the chart rearranged so every way out finds something      (core)
Branch: the Conductor workspace's own branch, reset to `studio/world/15-middle` (from lights/main).
Model: Opus. No turn cap; commit after each unit, no attribution lines.

## Derek, 2026-12-18 (his words)
"Maybe we could rearrange the map so that the spawn is closer to the middle, because right now it's in the corner, which is
okay, but if you go in the wrong direction you just end up finding nothing when you explore, and that's really
unacceptable. Move the C-shaped harbour a little closer into the middle and then rearrange it like a Rubik's Cube: it's
grid-like anyway."

## What the player gets
1. **Home (World 12's harbour landing, landing 6) sits near the chart's middle** instead of its corner (`src/world/big/`: the
   near sea is the chart's 0..256 corner today; move it, or move the chart's blocks round it, as the design is cleanest).
2. **The 4×4 blocks of the chart rearranged round it** so that in every direction from home, within a short sail, there is
   something: an ordinary place, a tower, a friendly town or a fight within ~60–100 columns; the wonders and the harder
   regions further out in rings (easy near, hard far: the Red Sails nearer, the Grey Court and the Iron City at the edges,
   the Great Lighthouse far). The geography (World 10/10b ranges, the Stacks, rivers) moves with its blocks or is re-laid
   to fit; coasts across block seams stay natural.
3. **Everything still works**: every place and wonder reachable by water, every tower hittable, the whirlpools (Sea 30)
   clear of everything, the patrols' and pairs' waters, the Iron City's siege, the scenes that open at a place (update their
   starts), the start's guided steps on seeds 1, 7, 12. Raise the world version; old Empire saves need not be kept (must
   open without throwing).
4. A picture from above (`tools/chart-look.mjs`) before and after with home marked and a ring at 100 columns, so the
   "something in every direction" is visible.

## Hard requirements
Free build unchanged (`node tools/digest.mjs | grep -v '^empire\.' | shasum` → `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`),
`tools/free-graph.test.ts` passes. The near-sea fingerprints and landing prints will move: re-take them deliberately and
say so. Start time and memory no worse. Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Sea 33
(sail anywhere) runs beside you: keep out of the voyage/turn-back code. Read `docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3,
World 09–14's and World 12's Results first. Never push, never deploy. Write the Result at the end of this file.

---

## Result (2026-12-18, the workspace's branch from `studio/world/15-middle`)

### What the game now does
- **Home is in the middle.** A new Empire lands on **landing 7**: the same seeded near sea as landing 6 (the harbour home,
  its towns, forts, wrecks and lights, every column and piece of it) laid in the chart's **block (1,1)** (`chart.ts`
  `NEAR_AT`) instead of the corner. Home's fire is at about (349, 343) on every seed; the chart's middle is (512, 512).
- **The chart rearranged like a Rubik's cube** (`chart.ts` `ARRANGE`, `arranged`/`designed`). Each block moves whole,
  nothing turns. Only two moved: the near sea to (1,1), and the **Drowned Reach** (with the Drowned Cathedral and its four
  lookouts), which stood there, to the corner (0,0). That one swap gives home eight full regions round it, easy ones
  first: north the Greenwood (World Tree), west the Stilt Shallows (Sky Village), north-west the Drowned Reach
  (Cathedral), north-east the Hanging Crags (Upside-Down City), east the Strait (Sea Wall), **south the Red Sails' Waters
  (Star Fortress)**, south-east the Middle (Floating Isles), south-west the Banks. The hard ring did not move and is now
  the far edge east and south: Babel, the **Iron City and the Grey Court on the east edge**, the Stacks, the Colossus,
  the Wreck Coast, and the **Great Lighthouse in the far corner**, the farthest thing from home (tested).
- **The geography moves with its blocks** (`geography.ts`): the land is still made on the design (`chains.ts` untouched
  but for four anchors) and each block's land, water and trees are then moved whole, so every range, river, stack and
  coast is exactly as World 10/10b/14 made it. What reads the chart as it lies (slots, lookouts) is read back onto the
  design; the chart's edge is looked up where a column will lie (the Drowned Reach now meets the edge on two sides).
  Where a block now meets one it was not designed beside, its shallows deepen toward that side (as they always did
  toward the near sea), so no straight seam shows. `GEOGRAPHY_VERSION` 4.
- **The Stilt Shallows' first places** (new region `stilt-shallows`, block (0,1); names in nine languages), on the keys
  that face home across the lane: **Pelican Key** (fishing village, 127 from the fire, west), the **Driftwood House**
  (152, west), the **Sunken Schooner** (wreck, 133, north-west), **Gull Key** (wooded key with a chest, 155,
  south-west). Before this, the way west found nothing until the Sky Village at 240.
- **Round home, every way out finds something** (`round-home.test.ts`, seeds 7, 1, 12): nearest thing in each 45° way
  from the fire, seed 7: N 114 (Mossback, the Old Sawmill), NE 127 (a beacon; the Timber Barge 159), E 73 (town-3), SE
  52 (the first beacon; the Red Sails' fort 111), S 68 (town-1, town-2 81), SW 159 (Gull Key), W 127 (Pelican Key), NW
  121 (the Charcoal Burner's; the Sunken Schooner 133). Her island runs ~40 from the fire, so the farthest of these is
  ~120 off her shore. Before: north, west, north-west and south-west were the chart's edge, nothing ever.
- **Moved with it** (each "clear of everything" re-tested): the Throat whirlpool had come to lie in the near sea's lane
  100 from home: moved with the Drowned Reach to a sound on its west side (40, 174). A rough-water patch 245 from home
  moved east along the Crags' sound (655, 262). The Red Sails' near-lane pair sails the near sea's east and south lanes
  where they lie now; the **west-lane pair now waits for her shipyard** like the near lanes' (it would otherwise hunt 95
  columns off home from the first minute). The Greenwood scene starts over the near sea's north edge; `ready=open-sea`
  starts in the near sea's own water where it lies (Star Fortress and Colossus ahead). Two-gun towers keep the armour
  they were tuned with (measured from where home was: a comment).
- **A bug the move showed, fixed** (`src/app/main.ts` `homeCamera`): the first view fits every tall top in the world
  into the picture; with home in the middle a wonder up the screen (the Cathedral) pulled a new Empire's first view out
  to the widest zoom, a speck under the mist. Only tops within 96 of home count now (Empire only; Free unchanged).
- **Old saves**: a save of landing 4, 5 or 6 is put aside untouched (`main.kept.<time>`, as an unreadable one is) and a
  new Empire begun, with the existing line "Your empire could not be opened. It is kept safe, and a new one has begun."
  (nine languages already). Landings 1 to 3 (before the chart) open exactly as before (`before.test` passes). A landing
  7 save whose outer sea changes is relaid as before (the relay's near sea is NEAR_AT's).

### Pictures (`docs/studio/areas/world/pictures/`)
- From above, home marked, rings at 100 and 200 (`node tools/chart-look.mjs --px 1 --rings 100,200`, new flag):
  `15-before-chart-seed7.png` / `15-after-chart-seed7.png`, the same for seeds 1 and 12. Close round home, rings 100
  and 160: `15-before-round-home-seed7.png`, `15-after-round-home-seed7.png`.
- Built game, 1440 × 900: `15-survey-after.png` (the survey: the harbour in the middle, land on every side),
  `15-helm-way-west.png` (`ready=stilt-shallows`: west out of home, the Sky Village ahead, Pelican Key's houses on the
  keys), `15-start-first-frame-seed7/1/12.png` (the wreck by the fire, "Place a house by the fire"), before:
  `15-before-start-first-frame-seed7.png`.
- Honest reading: from above the harbour now sits among the regions, every direction leads to land. Inside the
  100-column ring, though, it is still the near sea's own islands to the east and south and **open water to the
  west and north** (the near sea's margin, then the lane): the regions' coasts begin ~100 out and their first places
  ~115-160. The order's "~60-100" holds east, south-east, south and north-east; north, west, north-west and south-west
  are 114-159. Making it closer needs the near sea itself to spread its wilds round home (Asks 1).

### Scenes
New: `?empire=new&ready=stilt-shallows` (her boat just west of home, bow west; tested as the shell opens it). Changed
starts: `greenwood`, `open-sea`. Every start scene opens on the harbour on seeds 7, 1, 12 (`start-scenes.test`).

### Numbers
- Free digest `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged; `tools/free-graph.test.ts` passes.
- Geography `make()` in node: 670-1120 ms base, 765-817 ms after (the machine busy; the block move costs a few ms).
- Built, `empire-speed --scenes home --quality 0 --memory`, two pairs back to back, the Mac busy with tests: first frame
  base 4.68 / 4.98 s, after 4.93 / 5.16 s (+0.2 s); steady median 16.7 ms both, p95 16.8 both; a 160-175 ms task
  0.3 s after the first frame (none in base); **JS heap 74 → 90 MB, backing stores 716 → 754 MB**. Not "no worse":
  home now has land on every side within the shaping reach (`SHAPE_NEAR` 240, `DRESS_NEAR` 120), where the corner had
  a quarter circle of it. See Asks 2.

### Tests run (pass)
New: `chart.test` (the arrangement), `empire-world.test` "landing 7" (the near sea moved whole: every column, piece,
floor, edge and plan point), `round-home.test`, `places/regions/stilt-shallows.test`, `save-put-aside.test` (replaces
`save-shape5.test`). Also: `world/big/geography` (geography, reach), `regions/places`, `harbour`, `near-keep`, `save`,
`save-before-09` (the fixture read as a landing 7 save: every piece kept), `no-throw/001-010`, `opening/before`,
`opening/sound`, `opening/course`, `home/scenes/plot`, `lands/` (incl. start-scenes, harbour-full), `places/scenes`,
`places/places`, `fighting/towers` (all hittable), `sea/hostile` (whirlpool, rough sea), `fighting/foes` (red-pair,
grey-navy, iron-fleet), `fighting/{conquest,pins,wonder-guns,iron-city,kraken}`, `wonders/`, `lighthouses/`, `sea/met`,
`empire/lights/places`, `render/{worldmap,worldmap-near,mapmarks}`, `ui/lights/guide`, `app/ready/{scene,nations}`,
`tools/free-graph`; typecheck; eslint on every changed file.

**Fingerprints re-taken, deliberately**: `plot.test` PINNED. They already failed on lights/main (c39a5518: the landing
had gained `bay`, its finds, house and plot had moved since they were pinned); the new values are exactly lights/main's
landing moved 256 east and 256 south (checked against c39a5518's own run). `sound.test` now compares the whole world's
landing with the landing alone laid on the chart. No near-sea hash moved: `nearOf` reads the near sea where its landing
lays it, so landing 1-3 prints are untouched.

### Failing already on lights/main (c39a5518), not from this order (checked on a build of it)
`app/ready/pieces.test` "ready=works" (3 sawpits, 1 quarry), `fighting/foes/hulk` scene, `fighting/foes/sloop` two
scene tests, `fighting/foes-same` "two foes".

### Traps
- The geography is made on the DESIGN: `chains.ts`'s coordinates are design columns; everything else (`SLOTS`,
  `TOWERS`, regions, content) is said on the chart as it lies. A new anchor in a moved block is written on the design
  (the test compares `arranged(anchor)` with its place).
- `nearOf(a)` reads the first corner unless told (`nearAt(landing)`): landings 1-3 still keep their near sea there.
- `generateEmpireWorld(seed, { landing: 4..6 })` still runs but lays the near sea in the corner, under the Drowned
  Reach: nothing makes those any more.
- A scene or rule that put her at fixed near-sea columns needs `+ NEAR_AT`; those relative to the fire did not move.

### Asks
1. **Home/World:** the near sea's own wilds lie only east and south of home (its bands run toward its far corner). Now
   home is in the middle, spreading some of them round to its west and north would put something within 60-100 there too.
2. **Platform:** +16 MB JS heap and +0.2 s first frame at home: there is land on every side within `SHAPE_NEAR`. Streaming
   the far shapes by distance (or a smaller start reach) would take it back.
3. **Sea 33:** `ready=open-sea`'s start moved into the near sea's own water (436, 456); the Throat moved to (40, 174), a
   rough patch to (655, 262) (Sea 30's files: data only).
4. **Fighting:** the Red Sails' west-lane pair now sails once she has a shipyard (it runs 95 off home); `ARMOUR.home`
   left at (112, 112) on purpose. The four failing fighting/pieces tests above.
5. **Shared file touched:** `src/app/main.ts` `homeCamera` (Empire only), `src/app/lights.ts` (landing 4-6 put aside),
   `src/app/ready/nations.ts` (each berth looked round).
6. **At merge:** a kept Empire of landing 4-6 (Derek's dev saves) is put aside and a new one begun on first load.
