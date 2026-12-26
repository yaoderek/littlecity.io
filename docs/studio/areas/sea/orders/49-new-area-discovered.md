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
