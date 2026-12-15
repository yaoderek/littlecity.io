# World card K1: reef and shoal

Branch `studio/world/k1-reef`, from lights/main b4006914. Place slot `reef` (World 07's pattern).

## Result

**Done.**

- `src/life/lights/places/reef/reef.place.ts` (`version = 1`) makes a seeded maze of warm rock just over the water,
  at height 1, with a few boulders at height 2. Three variants:
  - 0: 32 across, one bending way through;
  - 1: 36 across, two crossing ways;
  - 2: 32 across, two ways meeting at a pool in the middle. An old hull lies broken there on two rocks, made of dock
    pieces with her mast (a fence run) down along her. This is the one in three with a wreck.
- The ways are 6 columns wide. The rock is broken by these, all seeded:
  - cracks one column wide;
  - small pools ringed by rock;
  - dead-end inlets;
  - a fringe of single rocks;
  - sand bars on the lee half.
- It is land only, so her hull meets it as it meets any shore. `stepBoat` checks her short of it and lets her slide
  along it, with no damage. The sea shader's own shallows and foam run round every rock and up every crack, so the
  reef draws nothing of its own.
- The first time her boat is held against a reef's rock, a said-line comes once per reef per page
  (`reef.show.ts`, key `reef.aground`, nine languages): "Otter Reef: rock under her keel. No harm done, and there is
  a way through."
- One reef in the Greenwood: `otter-reef`, variant 2, at (356, 180), box x 340–372, z 164–196. It is 29 columns
  clear of the World Tree's box and 20 clear of the Old Sawmill.
- Scenes:
  - `ready=place-reef`: her boat about 28 off, at the first way's mouth, bow on, helm taken;
  - `ready=place-reef-through`, an extra one for the picture: her boat inside the first way, bow along it.

**Pictures** (1440 × 900, 1x, the built game, seed from the scene; all three opened and judged), in `.context/world-k1/`:

- `place-reef.png`, from the helm: two warm rock masses with the way between, the hull in the middle.
- `reef-from-above.png`: broken rock with pools, inlets and sand bars, a pale foam rim, and the wreck by the middle
  pool.
- `reef-way-through.png`: her boat in the way, with rock and boulders close on both sides and the wreck ahead.

**Tests**:

- `src/life/lights/places/reef/reef.test.ts`: 15 passed, 1 skipped (the layout dump). It checks:
  - size 20 to 40, heights, and rock or sand only;
  - every way takes her first boat and a cog end to end, and a galleon along its straights;
  - no other 3-wide way into the heart;
  - a wreck in exactly one variant;
  - her boat sailed at the rock never overlaps it and is checked;
  - on seeds 1 and 7, the stamped Greenwood reef's ways fit her boat on the real terrain.
- `scenes.test.ts` now covers `place-reef` and `place-reef-through` (her boat inside the box, hull clear).
- The targeted runs all pass: `src/life/lights/places` and `src/world/big/regions` (45 passed, 1 skipped), plus
  `src/world/big/save-shape5` and `src/i18n/content.test.ts` (78 passed).
- eslint on the changed files and `tsc --noEmit` are clean.

**Speed** (`tools/empire-speed.mjs --scenes open-sea --quality 0`, 8 s, the built game, before and after alternated):

| Build | First frame | Steady median | p95 | Over 50 ms |
|---|---|---|---|---|
| Trunk | 4.64 s | 16.7 ms | 33.4 ms | 9 |
| Trunk | 4.95 s | 16.7 ms | 33.4 ms | 8 |
| Branch | 5.24 s | 16.7 ms | 33.4 ms | 9 |
| Branch | 5.11 s | 16.7 ms | 50.0 ms | 15 |
| Branch | 4.84 s | 16.7 ms | 33.4 ms | 8 |

The branch is the same as trunk within the machine's noise. The reef streams by distance like every place and costs
nothing while sailing. At the reef itself the helm view ran at 23 to 26 ms mean.

**Free build**: `node tools/digest.mjs | grep -v '^empire\.' | shasum` stays
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

**Saves**: the recipe carries `version = 1`, and the place re-lay keeps her towns, as for every place
(save-shape5 passes).

**Traps**:

- Rock "just under the water" cannot be h 0, because h 0 is water. The reef is h 1 rock with thin cracks and sand
  bars, and the shader's shallow band and foam make the water among it pale and white-laced.
- In variant 2 the two ways meet at the pool and line up into one broad lane, so from above the reef reads as two
  broken masses either side of a channel. Variants 0 and 1 are more maze-like.
- The galleon (6 long) fits every straight but swings wide at the bends. The cog and her first boat take every way
  end to end.
- Reeds and green flecks from the world's dressing grow on the rock.

**Asks**:

- The place needed its name in `src/life/lights/places/regions/greenwood.lines.ts` (`greenwood.otter-reef`, nine
  languages), besides the one line in `greenwood.region.ts`. The places test requires a name for every place.
- A reef has no rules, so it has no E action or tag, per "text means clickable". The said-line covers running
  aground. If a reef should have something to find (salvage at the wreck), that is a follow-up card.

## K1b Result

**Done.** The reef now looks like a reef: low broken warm rock awash in clear turquoise water, with no plates, hay
bales or reeds. Commit `d432055b` on `studio/world/k1-reef`. Not merged.

- `reef.place.ts` (`version = 2`): all the land is rock at height 1, the lowest the terrain allows. The sand bars and
  the height-2 boulders are gone. Any water cell with three land sides, and any water the rim's flood can't reach,
  is filled. That stops the world's dressing from growing reeds and lily pads there. The ways stay 6 wide and their
  tests are unchanged. The wreck keeps her hull at the middle pool.
- `reef.look.ts` (new) draws one still mesh per reef from the world's heights in its box:
  - **Awash top:** pale turquoise at 0.83, just over the land, with the wet rock's own back breaking through in
    patches. Its rim pours off to the sea and whitens at the foot.
  - **Shallows:** a band of turquoise on the sea round the rock. Inside the reef it deepens to blue in the ways. It
    dips under the sea at its edge and uses the sea's ink id, so no line is drawn round it.
  - **Rock:** many low craggy heads (6 to 7 broken facets) in umber, rust, ochre and sandstone, wet and dark at the
    foot, each with a foam ring on the water. The rim, where her hull is stopped, is lined with heads, so what holds
    her is what she sees.
  - **Tall heads, gulls and coral:** a few tall jagged heads with shoulders, gulls on the three tallest (two on the
    tallest), and pink and orange coral on about 30% of rim cells.
- `reef.show.ts` builds the mesh the first time her boat comes within 150 columns of the reef's box and releases it
  past 190. The aground said-line is unchanged.

**Pictures** (1440 × 900, 1x, the built game; all three opened and judged), in `.context/world-k1/`:
- `place-reef.png`: from the helm, two low turquoise reef flats crowded with brown heads, three tall jagged heads,
  and the way between.
- `reef-from-above.png`: separate rocks and ridges in clear shallows, pale bands round them, and a deeper blue way
  through.
- `reef-way-through.png`: her boat in the blue way, with foam-ringed rocks on both sides and the wreck ahead.

**Tests:**
- Through `tools/turn.sh heavy`, `src/life/lights/places/reef`, `places/scenes.test.ts`, `places/places.test.ts` and
  `src/world/big/save-shape5` gave 38 passed and 1 skipped.
- `reef.test.ts` now asks for height 1 rock everywhere.
- A new test checks that the look stands on its rock: nothing above 0.86 is more than 0.5 from a solid column. It
  also checks that the mesh has between 1k and 200k vertices.
- eslint on `src/life/lights/places/reef` and `tsc --noEmit` are clean.

**Speed** (`tools/empire-speed.mjs --scenes open-sea --quality 0`, the built game):

| Build | First frame | Median | p95 | Steady p95 | Over 50 ms |
|---|---|---|---|---|---|
| K1 | 5.75 s | 16.7 ms | 49.9 ms | 33.4 ms | 13 |
| K1b | 5.51 s | 16.7 ms | 33.3 ms | 16.8 ms | 5 |

There is no new cost on the open sea, because the mesh is only built near a reef. Building one reef's look takes
about 58 ms in node on a broken test field, which makes about 180k vertices. That is one hitch, once, when she comes
within 150 columns.

**Free digest:** `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged.

**Traps:**
- The terrain's land top is 0.8 and the sea is at 0.4, so true awash rock can't be terrain. It is drawn over it,
  0.43 above the sea. From the helm the flats still read as slightly raised.
- The terrain's concave corners reach 0.21 into the empty cell. The look's edge wobble starts only past 0.25, or the
  land's pale top shows through.
- The sea's ink id is `new MeshBuilder({ ink: 'terrain' }).inkOf('sea')`. Without it, a dark line rings every
  sheet.

**Asks:**
- If reefs should sit truly awash, the terrain or the voyage needs a "rock at the waterline" solid that isn't land
  at h1. That would be a Platform card: it touches the terrain mesh and `solidOf`.
- From the helm a few thin dark ink strokes still show down the lip slope in places. They are probably the h1
  terrain's own edge, seen at a grazing angle.
- If more reefs are placed, the 58 ms build could move to idle time.
