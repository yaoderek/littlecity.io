# Sea 49: new area discovered

Derek, 2026-12-26: "my main player complaint is like it's really annoying to get gold […] finding no, not enough gold to make it worthwhile, and coming back." "it should just be like an intuitive mechanic, like lighting up an area, like discovering it […] new area discovered, haverstock, and like plus XYZ gold. Like, exploring should give you rewards. This will incentivize you to explore, because it'll unlock on your map."
"further away islands should pay more […] the early game close islands should pay like 500 and then as you get further away should pay more and more and more". "having more islands in your empire should actually increase the productivity of your gold generating buildings […] The bigger empire, the more money you should make." "We don't need to add like bespoke things, we need to make it like feel cohesive."

Measured (2026-12-26): half a minute straight out of home on the dev site: no gold, one island with nothing on it. All ordinary places of the first waters together: 350 gold, once. The second ship costs 600.

One mechanic, that explains itself the first time it happens. Empire only.

## 1. Areas (first, the waters round Haverstock and home; then the whole chart)
- The whole chart is divided into named areas: a handful of islands and the water between, about a minute's sail across, none left out, about 40 in all. Built from what is there (`src/world/big/regions`, `places.ts`, `towns.ts`, `wonders.ts`): use their names where they have them, plain old-sounding ones where not.
- **Sail into one and it is discovered, there and then.** No key, no menu, no lighthouse to work. The mist rolls off the whole area from her ship outward, its colours come up, lamps and windows light one after another, gulls go up; its name large and calm across the upper view: `New area discovered` / `Haverstock` / `+500 gold`; the coins pour to her count as the coin heap does (`src/life/lights/coins`); a short rise of music (`src/life/lights/sound/`). About three seconds, she sails on through it, nothing takes the view from her. In a fight it waits for the fight's end.
- **On the map** the area fills with colour and gets its name; undiscovered neighbours lie under cloud with a soft edge, so there is always a next one to want. "7 of 41 areas" at the map's corner, nowhere else.
- **Pay by distance from home**, one table in `src/empire/lights/sea/pay.ts` (WATER's stages): 500 near home, then about 1,200, 3,000, 8,000 and 20,000 in the farthest. Fit the later ones with the model so a trip out always feels worth the ship it took.
- **And the empire grows:** each area discovered makes every gold building at home pay more. This replaces what `REACH_PAYS` counts (towns and lights) or joins it: one rule, said one way ("12 areas: ×2.2"), on the building's tag and once under the name as she discovers it: `Your town earns more: 98 → 108 a minute`. A town that joins her and a lighthouse lit may still count for more than an area.

## 2. Things to find between
- **Gold on the water:** barrels, crates, a drifting rowboat, a sparkling shoal, a trail of coins that leads behind a rock or into a cove. She sails through and has it: coins, a sound, no key. Something in sight every 15 to 20 seconds of sailing in any water, more by coasts and in coves than in the open; worth by its water; it comes back after a while, never in sight. Use and join what is there (wreckage, driftwood, castaways, glints): one family, one look, one rule, and take out what then says the same thing twice.
- **Every island has one thing worth stopping for**, seen from the water by a sign of life (smoke, a flag, a light, a glint, someone waving): what the places already do (`src/empire/lights/places/places.rules.ts`): a chest, a hermit, a wreck, a village. An empty island gets one of these. Nothing new and special for one island alone.

## 3. The numbers
Extend `docs/studio/economy/model.py` and print the tables: aim for about 500 gold on a first trip of five minutes beside the first area's 500, the second ship at about 8 minutes, frigate about 30; the ironclad not under 2.5 h, last voyage not under 5. Prices, Blocks and raids do not change. If home's share gets over 60% late, lower the late earners as the README says.

## Rules
Old saves: every area she has already been in is discovered at the first opening, and pays her then in one sum (it will be a nice surprise), said once. Nine languages. Smooth: the mist's roll and the lamps no frame over 25 ms; phones too. Few tests: every column of the chart in one area, an area pays once, an old save.
Scenes: `new-area` (her first ship half a minute off Haverstock's area), `new-area-far` (a galleon by a rich one), `gold-on-the-water`.
Send part 1 with the near sea first, with a strip of pictures of the moment, before the rest of the chart. World 21 rebuilds the look of Haverstock's own land at the same time, Fighting 42 changes when raids come: not yours.

## Result
### Part 1, the near sea (2026-12-26, branch `yaoderek/sea-49-areas`)
- **Areas:** eight in the near sea (`src/world/big/areas.ts`): Home, each survivor town, the Red Sails' fort, the Great Lighthouse's ruin, and two islands with names of their own. Each island lies whole in one. (Part 2 lays the rest.)
- **The moment** (`src/life/lights/sea/areas/`): as ordered. "In a fight" is: somebody has fired at her in the last eight seconds, or a great fight is up. A foe only near does not hold it back (the first build waited for that, and she had sailed right past Haverstock).
- **Home's own area** opens as she first takes a helm: no name, no gold, and it is not counted in what makes the town earn more.
- **Pay:** `AREA` in `pay.ts`. The near sea's seven are of the first two waters.
- **Growth:** `REACH_PAYS.area` 0.1 an area, joined to 0.2 a town or a lighthouse. The tag says "2 areas, 1 town: ×1.4".
- **Map:** the name large over the area; a town, fort or house of the same name says it no more. "2 of 8 areas" at the corner of both maps.
- **Older saves:** an area of which 12% was seen counts as been in; all paid in one sum, said once, poured from her fire.
- A wreck or ruin in an opened area is drawn at once, but "Found!" comes only as she sails up to it.
- Scene `new-area`; pictures and frame times by `src/life/lights/sea/testing/new-area.mjs`.

### Parts 1 to 3, the whole chart and the numbers (2026-12-26)
- **Areas:** 45 in all, no column of the chart in none. Past the near sea they are laid by hand (`FAR` in `src/world/big/areas.ts`): a wonder's and a region's have the names they had, the rest plain old-sounding ones (Greycrown, Blackreach, Saltmere, Skerrywatch ...). An Empire on the oldest layout (landing 1 to 3) has its near sea alone.
- **Pay:** the director's rule: whatever boat gets there is paid in full at once: 500, 1,200, 2,000, 3,500, 6,000 by its water. 122,800 in all.
- **Older saves:** one that has part 1's areas already is looked through again for the outer ones: what she had been in is paid in one sum, said once.
- **Map:** a region's name is its area's now, written only once she has discovered it (it came up at the first glimpse before); in gold once the region is won. "Your town earns more" is darker, larger, on a soft pool of paper, and up in a quarter of a second.
- **Numbers:** the tables are in `docs/studio/economy/README.md`. The last voyage comes earlier than the aim (4.2 h in the model, not over 5); only prices or Blocks would move it.
- Scene `new-area-far`: a galleon off Skerrywatch, among the Stacks.
- **Gold on the water** (`src/life/lights/sea/afloat/`): barrels, crates, a rowboat adrift, a row of coins that leads round a shore to a crate. Sailed through, a thing is hers: its coins fly to the count, no key, no words. By the seed, more by coasts; something is in sight at any time but once in three hundred stretches of 24 seconds. Taken, it is back after eight minutes of play and only once she is 80 columns away. It took the place of the rafts that washed in and the driftwood log (whose one Block in five minutes is gone with it). Wreckage of a fight, castaways and the glint of a sunken find stay as they were; the sparkling shoal is the fishing's. Scene `gold-on-the-water`.
- **One thing on each ordinary island:** done as Sea 51 (`src/life/lights/sea/ashore`): below.

### Two mends (2026-12-27)
- **Paid only for water she sailed:** an older save's areas go by her own track, and nothing is counted before her first sail (`ruins` said "1 area you had already sailed" with her boat still broken).
- **Names on the maps** are laid together, by rank: none over another or over a mark.

## Result, the islands' one thing each (Sea 51, 2026-12-27, on World 23's islands)
- **Which:** `SUITS` in `ashore.rules.ts`, by what the island is and by the seed; the same thing is kept from standing twice within 90 columns where it can be. Seed 7, 112 islands: 18 chests, 18 wrecks, 4 hermits, 4 villages of two huts, and 68 that are only a sight (camp, flag, seals, whale's bones, old stones, an arch, a boat drawn up). The 20 without room have their wreck or chest just off the shore.
- **One press:** near it, E at the foot of the screen: a chest gives gold (`PAY.ashore`), a hermit a chart of an area not found yet (none left: a treasure map, then rockets or spears), a village two rockets or two spears. It comes to her as a wreck's thing does. A wreck cast up is one of the wrecks (Sea 50). Once each; it all stays to be seen.
- **Drawn over the islands, not built into them:** no save and no land changes. An Empire from before landing 13 has none. Where a player has built on the place, nothing is drawn or asked.
- Scenes `ashore-chest`, `ashore-hermit`, `ashore-village`, `ashore-bones` (`&stop=` any other, `&nth=`, `&afloat=0`).
