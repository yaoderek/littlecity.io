# World 10b The world, finished: natural rock, snow, rivers, straits, towers that read      (core)
Branch: `studio/world/10b-finish`   Worktree: `prague/.context/wt-studio-world10b`   From: lights/main (`738bebed` or later)   Port 5396.
Model: Opus 5.5. No hard turn cap; high quality bar; commit as you go. Beside you: Fighting 15 (the Grey Court navy) and
Platform 22 (the highlands' memory: terrain drawing and streaming; keep your edits to the land's generation and colour,
not its drawing code, or say exactly what). Never touch their worktrees.

## Why
Derek's main criticism of the sea was that the world "doesn't feel like a world … small pimples"; World 10 (read its
Result) made real ranges, fjords, shelves and depth shades. The director's look at the merged game found what still
breaks the illusion:
1. **The Stacks look man-made**: karst towers drawn as stacked square boxes, one big square stepped block with pools of
   water on its flat top (`.context/world-11/tower-firing.png`, `tower-helm.png` in `prague/.context/world-11/`). Real karst
   towers are steep, rounded, irregular, green-topped, of many sizes, close-packed in drowned valleys (Ha Long Bay, Guilin):
   no square plans, no flat lakes on top.
2. **No snow** on the highest tops in 3D (the map paints them pale; at the helm they are bare rock).
3. **Valleys without rivers**: cut valleys run to the sea dry.
4. **Straight straits** where a landmass crosses a block line (the Crag Sound's north end most).
5. **Lookout towers too small** at the helm's usual zoom (World 11: "sits near the top of the frame and is small, the
   brazier's flames only a few pixels"): they must read from the helm at the distance they start firing (18 columns):
   taller tower, bigger brazier fire, a banner that reads (`src/life/lights/places/lookout/lookout.place.ts`).
Also look for anything else that reads as artificial from above or at the helm (perfectly flat plateaus, square islands,
repeated shapes), and fix it at the generator.

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. The near sea and every wonder and place unchanged
in position; every place and wonder reachable (`geography/reach.test.ts`), every tower hittable (`towers.test.ts`). Raise
the geography version. Pictures before/after in `docs/studio/areas/world/pictures/10b-*.png`: the whole chart, the Stacks
up close and at the helm, a snowy range at the helm, a river valley, a tower at 18 columns from the helm; open each, judge
by them. Speed and memory at ×2 no worse (`tools/empire-speed.mjs`, `tools/page-memory.mjs`). Targeted tests; typecheck
via `tools/turn.sh heavy npm run -s typecheck`. Write the Result.

---

## Result (2026-12-16, branch `studio/world/10b-finish`)

### What the game now does
- **The ground is drawn to its full height** (`src/gen/terrain/terrain.gen.ts` `MAX_LEVEL` 10 → 16, one constant of the
  drawing code: Platform 22's file, said here exactly). World 10 made land up to level 16 but the near mesh drew no level
  over 10: every mountain and stack within the near chunks stood **cut flat at 10**, and what was over that showed as the
  "pools" on the flat tops in the director's pictures (and things on high ground floated). A Free island never passes
  10, so its mesh is the same (Free digest unchanged).
- **The Stacks are karst towers** (`chains.ts` `KARST`, `geography.ts` `karstOf`): 101 towers drawn column by column,
  not as hills: each outline a circle pushed in and out by two waves of its own (2-3 lobes, 5-7 bumps) and noise, sheer
  sides from the water to a rounded, knobbled green top (grass, trees at 0.5), a scree of fallen rock at the foot on some
  sides, massifs (r ≥ 5) of two or three lobes grown together. Every size from stumps to massifs, the big placed first,
  thick in some stretches and open in others (a slow wave, the field thinning unevenly toward its edges), channels at
  least ~4 columns. The Karst Shoal now spreads under the whole field (green shallow water). The Needle and the three
  Stacks lookouts each stand on a tower set by hand.
- **Snow** (`src/render/shaders/surface.ts`, inside the Empire-only `SEA_DEPTH` define; Free shaders unchanged): the
  ground's own tops and cliffs (grass, earth, rock patterns; never a piece) over a snow line wandering about level 10.5
  in cold water and 12 in mild (read from the chart's warmth texture), none in the warm south (the Stacks stay green).
  Tops white under the season snow's soft inked edge; cliffs streaked pale so a range reads from the helm.
- **Rivers** (`geography.ts` `rivers`): each runs from the sea up the middle of a valley (the zero line of the valleys'
  noise, meandered a little) while the valley floor stays low (≤ 7) and the range is hills (`vbase` < 13), at most 110
  columns; two rivers that would meet over a pass each stop 12 columns short (no sea-to-sea channel), any under 16
  columns long is not laid. Open water at sea level (MAT_RIVER: the mesh draws it flowing), 3 wide, 4-5 near the mouth;
  banks a level or two over it rising unevenly to the valley floor. Kept from the places' coasts and the lookouts' feet.
  8 rivers, 1,383 columns (Grey Court, Iron Anchorage, Stilt Keys, the Strait's islands, Low Country ×2, Wreck Coast).
  `empire-world.ts` copies the river mark onto the chart.
- **Crooked straits** (`geography.ts` `keepOut`): land near a block line drowns in proportion to its height (a mountain
  sinks as surely as a plain, so no range runs on to the lane's hard edge and stands cut along a ruled line), and the
  drowning reaches in further here and less there (bays and capes at 7-60 columns). The Crag Sound is now a crooked
  sound. Round each lookout (within ~20 columns) the land is drowned exactly as World 10 laid it, so every tower keeps
  its headland and stays hittable.
- **Other artificial things fixed**: the high ground eases toward the top (tanh above 11) instead of standing cut flat
  at 16; peaks raised over 11 columns, not 16; the shallows fade out toward the near sea instead of stopping at the
  straight line x/z = 256.
- **Lookout towers read** (`lookout.place.ts` 5 → 8 storeys, version 3; `towers.show.ts` brazier 0.55 → 0.95, fire
  rest 1.2, glow wider, banner and pole 0.5 → 0.95).
- `GEOGRAPHY_VERSION` 3: every kept Empire's outer sea is laid anew on first load.

### Pictures (`docs/studio/areas/world/pictures/`)
- The whole chart: `10b-before-chart.png`, `10b-after-chart.png`. The Stacks from above: `10b-before-stacks-above.png`,
  `10b-after-stacks-above.png`. Grey Court and its rivers from above: `10b-after-grey-court-rivers-above.png`.
- At the helm, built game (1440 × 900): Stacks `10b-helm-before-stacks.png` / `10b-helm-after-stacks.png`; tower
  `10b-helm-before-tower.png` (24 columns, 5 storeys, cut-flat stack with pools) / `10b-helm-after-tower-reach.png` (18
  columns) and `10b-helm-after-tower-reach-zoomed-out.png`; snowy range `10b-helm-before-grey-court.png` /
  `10b-helm-after-grey-court.png` and `10b-helm-after-snowy-range.png`; river `10b-helm-after-river-valley.png`;
  highlands `10b-helm-before-highlands.png` / `10b-helm-after-highlands.png` (crooked sound, snow, two lookouts reading).
Honest reading: the Stacks are the big win, a real Ha Long field of sheer green-topped towers at the helm; from above
they still read as many separate blobs. Snow reads clearly on the Grey Court and in the highlands, but from the helm's
low eye a range is mostly cliff faces, so it is a white crown, not a snowfield. The river reads as a river running into
its valley; where the valley is high its upper end is a gorge. The lookout reads well in the highlands and zoomed out;
at 18 columns in the fighting helm's default framing the tall tower's top (brazier, banner) runs off the top of the
frame: the castle, hand and pins read, the flame does not (see Asks 1). Mountains are still the game's terraces: broad
domes of steps, not sharp ridges.

### Scenes
New: `?empire=new&ready=river-valley` (off the Grey Court's west river, bow up it), `ready=snowy-range` (cold water off
the Grey Court, bow to the Court Tower), `ready=tower-reach` (galleon 18 columns off the Needle's lookout). Tested as the
shell opens them (`lands.test.ts`, `towers.test.ts`). Existing ones unchanged.

### Numbers
- Free digest `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged; `tools/free-graph.test.ts` passes.
- `make()` (node, in the worker in the game): 346-395 ms (World 10: 300-345).
- Built, `--quality 0`, same machine back to back (base = merge-base `96fe2b37` built):

| | open-sea first frame | colossus | highlands | stacks | steady median | draw ms open-sea / highlands |
|---|---|---|---|---|---|---|
| before | 4.40 / 4.25 / 4.44 s | 4.18 s | 4.82 s | 5.52 / 4.72 s | 16.7 all | 3.4 / 7.8 |
| after | 4.80 / 4.34 / 4.93 s | 4.20 s | 4.71 s | 4.38 / 4.73 s | 16.7 all | 3.2 / 7.5 |

  Open-sea's start is about 0.3 s slower on average (within the ±0.6 s swing, but the same way each pair); likely the
  river field over the whole map at the start (Platform 22's item 3) and the bigger geography.
- Memory at ×2 (`page-memory`, 40 s, live heap after a collection / graphics peak): highlands 198 → 199 MB / 683 → 696
  MB; stacks 157 → 157 MB / 717 → 614 MB; open-sea 166 → 171 MB / 570 → 565 MB. Peak heap and resident swing more
  between runs than between builds.
- `npm run perf:edit`: over budget on both builds alike (town all 171-219 ms base, 176-203 mine; chains 156-170 base,
  168-205 mine): not this order's (Asks 4).

### Tests run (pass)
`src/world/big/geography/` (geography, reach), `src/life/lights/fighting/towers/` (laid, hittable, scenes incl.
tower-reach), `src/life/lights/lands/` (incl. snowy-range, river-valley), `no-throw/001-010`, `opening/before`,
`save-before-09`, `save-shape5`, `regions/places`, `empire-world`, `chart`, `near-keep`, `render/worldmap`,
`render/worldmap-near`, `app/ready/scene`, `places/places`, `places/scenes`, `tools/free-graph`; typecheck; eslint on
every changed file. No fingerprint re-taken.

### Traps
- The near mesh's `MAX_LEVEL` was the real cause of "flat plateaus with pools": anything over 10 in the Empire was cut.
- A lookout's land is drowned the World 10 way within ~20 columns of it (`keepOut`'s `now`): move a tower in
  `towers.ts` and its headland changes shape.
- `places/scenes.test.ts` "the places the rules see" failed on lights/main already (the rules list a lookout's marks at
  the recipe's heights, World 11's trap); the test now compares a lookout's marks without heights.
- Scene shots: the fighting helm ignores the cursor's height (it aims), so `look.mjs --tilt` does not lift the view there.

### Not done
- Mountains are still broad stepped domes at the helm (the terrace drawing); sharper ridges would need a ridge-dominant
  profile at the crests: a later World order if Derek wants it.
- Rivers only in hill and lowland valleys at sea level: no water can stand above level 0, so mountain valleys stay dry
  (fjords at their mouths).
- The tower's flame at 18 columns in the default fighting framing (Asks 1).

### Asks
1. Fighting (helm camera): at a fighting helm a tower 18 columns ahead sits at the top of the frame and its top (brazier,
   banner) runs off it; a little more look-ahead, or lifting the view while a seen tower is near, would let it read.
2. Platform 22: one constant of yours changed (`terrain.gen.ts` `MAX_LEVEL` 16). Levels 11-16 are now drawn near her
   (highlands graphics +13 MB at ×2). The river field now has 8 more rivers over the chart: your lazy river field would
   take back the open-sea start (+~0.3 s).
3. At merge: every kept Empire's outer sea is laid anew (geography version 3; lookout recipe version 3).
4. Platform: `npm run perf:edit` is ~3-4× over budget on lights/main itself (same on base and branch).
