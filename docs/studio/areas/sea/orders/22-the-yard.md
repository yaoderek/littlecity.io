# 22 the yard            (core, by eye)
Model: Opus   Branch: studio/sea/22-the-yard   From: lights/main at de6aeb98 or later
Worktree: prague/.context/wt-studio-sea22. Browser: yes, port 5382. About 130 turns: stop at 150 at a clean commit.

## Why
Derek, 2026-12-15: "make the building your combat ships experience better or building your exploration ships
better". He likes exploring and the cannon fights. Today the yard is a text list: a name, a price, a line and a Build
button. The player can't see what she is choosing between, and nothing marks the moment a ship is done.

## What the player gets (the design is decided; the details are the builder's)
1. **Two clear choices.** The yard's card has two rows: Explore and Fight.
   - Explore: skiff, then the new **pathfinder**.
   - Fight: longship-class or cog as they are now, galleon, then the new **frigate**.
   - Each ship shows a small drawing of her real hull, her price, and three plain bars: Speed, Guns, Sight (her
     lamp's reach). The difference shows at a glance. Pencilled with what she lacks if the slip can't take her yet,
     as now.
   - Match the existing card sizes (the welcome or trader card); never scale up.
2. **The pathfinder** (world/CARDS.md S-pathfinder): top 2.8, turn 46, lamp 220, 2 guns, 1,800 gold, 45 s, slip 6.
   A long, light hull with a tall single mast and a lantern at the bow, unlike the cog or galleon at a glance. Her
   lamp lights the sea round her wider: exploring further is the point.
3. **The frigate** (world/CARDS.md F-frigate): top 2.4, turn 40, lamp 100, 8 guns, 2,400 gold, 60 s, slip 8. A low,
   dark, broad hull with two gun decks showing. She handles better than the galleon in a fight: turns faster, fires
   sooner. A sim test shows a frigate beats a galleon one on one most of the time.
4. **The build you can watch.** On the slip she goes through keel, ribs, planks and mast. The yard's card shows the
   time left as words ("ribs going up · 20 s"), not a bar. A dust or wood-chip puff shows at each stage, Sky-warm.
5. **The launch.** When she is done, she slides down the slip and splashes. Her name shows on a cream plate (her
   name from a short list per kind through t()), and the coin and cheer sound if one exists. One said-line at the
   bottom gives her name and "Take her helm?", with E or a click to take it. The camera never moves by itself.
6. **Taking her helm.** From a ship's card, or E beside her at the pier, she can take the helm of any idle ship of
   hers. Her old ship goes to its berth or follows in the fleet as now. If this exists for some kinds already (the
   skiff's "Take the helm"), make it work for every kind.
7. **Scenes:** `ready=yard` (the yard's card open, the gold to buy any one), `ready=yard-launch` (a pathfinder 5 s
   from launching), `ready=pathfinder` (at her helm in the open sea) and `ready=frigate-duel` (a frigate against a
   galleon-class foe).

## Done when
- Lines: every new word goes through t() or *.lines.ts in all nine languages, in the same commit: names, bars,
  stages, the said-line and the guide entries for both ships (src/guide/entries.ts, as the others do).
- Save: old saves load with their ships and slips unchanged; new kinds need no migration. Free digest stays
  78d81893f0ac28b8e2fbbaa8dc179c134e945fb1 before and after.
- Pictures at 1440 × 900 in `.context/sea-22/`, each opened and looked at: yard-card.png, launch.png,
  pathfinder-helm.png, frigate-duel.png, and the two hulls side by side with the cog and galleon (hulls.png).
  Overlaps checked at 1x.
- Tests: shipyard.test, src/life/ships, the fighting sim for the frigate, guide.test, eslint and typecheck.
- Speed: no new cost while sailing. Measured with `tools/empire-speed.mjs --scenes open-sea` before and after.

## Yours to touch
`src/ui/lights/shipyard.ts` and `.css`, the ships' rules and tuning (`SHIPS`, `LAMP`, `CRAFT`, the guns'),
`src/life/lights/ships/**`, `src/life/ships/**` and `src/parts/actors/ships/**` (the hulls), `src/style/shipyard.ts`,
`src/guide/entries.ts`, the ships' lines, new scenes. Small changes to `src/app/main.ts` only.

Stay off (parallel work): World 07 owns `src/world/big/places.ts`, `regions/**`, `src/life/lights/places/**` and
`src/empire/lights/places/**`. A Platform order may touch `src/app/lights-ready.ts` and `src/resolve/**`.

## Read
`docs/studio/STUDIO.md` §3, `docs/studio/HOW-TO-WORK.md`, `src/ui/lights/shipyard.ts` and `.css`, `SHIPS` in
`src/empire/lights/tuning.ts`, `src/life/ships/**` (how the yard draws a ship on the slip), `src/style/shipyard.ts`,
the "Asks to other areas" part of `docs/studio/areas/world/CARDS.md` (S-pathfinder, F-frigate).

## Result   (the builder fills this in, then stops)

**Done** (commits a5e290ee and the one after it on `studio/sea/22-the-yard`):
- **The yard card** (`src/ui/lights/shipyard.ts`, `.css`) has two rows, Explore (skiff, pathfinder) and Fight (cog, galleon, frigate).
  - Each ship shows her hull drawn, her price on her Build button, and Speed, Guns and Sight bars (`shipBars`: guns are guns a minute).
  - A ship the slip can't take is pencilled (dashed hull, dotted bars) with "Needs a longer slip".
  - While a ship is building, the card says the stage in words and the seconds left (`slipLine`).
  - The card keeps the trader card's width. Only the body's max height grew (240 to 440px) so all five rows show without scrolling.
- **Pathfinder and frigate** are in SHIPS, CRAFT, LAMP and SHIP_WAR at the order's numbers, with their own hulls and rigs.
  - The pathfinder is long and low, with one tall mast and a bow lantern.
  - The frigate is dark, with two rows of ports.
  - The frigate's edge is `quick` (her reload is 0.6 of the others') plus her faster turn.
  - Sim: `src/life/lights/fighting/foes/warship/warship.test.ts`, 60 seeds, a ship against a man-o'-war (a new galleon-class foe). The frigate won 100% and the galleon 60%. The test asks for more than 80% and more than the galleon.
- **The build you can watch** (`src/life/lights/ships/yard.system.ts`):
  - keel, then ribs one by one, then planks strake by strake, then the mast.
  - A warm sawdust puff at each new stage.
- **The launch**:
  - She slides down the ways and splashes in, with two spouts and a wave.
  - Her name shows on a cream plate over her masthead for 6 s. There are four names per kind in `launch.lines.ts`, in nine languages.
  - A soft three-note chime plays. I found no coin or cheer sound to reuse, so I made it with the synth.
  - The line "<name> · Take her helm?" sits above the guide note and the tray; E or a click takes the helm (`launch-plate.ts`).
  - The camera is never moved.
- **The helm**: `ships.helm(id)` takes any idle ship of any kind.
  - The skiff keeps her own voyage; every other kind goes through the sea's voyage (`askHelm`, then `takeHelm`).
  - Every idle ship's card offers it, and the pier's E tag (08c) already does.
- **Scenes**:
  - `yard`: the card open, 5,000 gold.
  - `yard-launch`: a pathfinder on the yard of pieces, launching a few seconds after the scene opens.
  - `pathfinder`: at her helm out at sea.
  - `frigate-duel`: at her helm, a man-o'-war 16 ahead.
  - `hulls` (extra): cog, galleon, pathfinder and frigate at the yard.
- **Pictures** (1440×900, 1x, each one opened and checked) are in `.context/sea-22/`: yard-card.png, launch.png, pathfinder-helm.png, frigate-duel.png, hulls.png.
- **Tests** (all pass):
  - shipyard.test (new: rows, bars, slip line, helm offers)
  - `src/life/lights/ships`, `src/life/ships`, `src/parts/actors/ships`
  - `src/life/lights/fighting/fleet`, the warship sim
  - `src/i18n`, guide.test, `src/app/ready/scene.test.ts`
  - eslint on every changed file; tsc clean.
- **Free digest** is unchanged: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.
- **Speed**, open-sea, before vs after:
  - first frame 6.54 vs 6.42 s
  - median 16.7 vs 16.7 ms
  - p95 33.4 vs 33.4 ms
  - steady p95 16.8 vs 16.7 ms
  - draw 4.4 vs 3.9 ms
  - This is the same within noise.

**Not done**:
- **Guide entries** in `src/guide/entries.ts`: Empire entries must be proven by a block recipe and a guide picture, and guide.test pins the Empire list to cannon, sawpit, quarry and monument. A ship from the yard cannot be proven that way, so I added none (see Asks).
- **The sawdust puffs** are only in the code; no picture shows one, because they last about a second.

**Traps for the next builder**:
- The launch, plate and line play only on a **yard of pieces**. The base game's docks yard (the `launch` and `route` scenes) is drawn by its own chain.
- A yard of pieces is found by the life's geometry, so a Stage cannot build on it: `st.e.yards()` is empty there. `yard-launch` writes her into the save as building, at the key `findPieceYards` gives. The other scenes start `from: 'launch'` (the docks yard).
- A scene's ship clock starts at page boot. Loading takes about 10 s, so a written ship that is "5 s from launch" has launched before the first frame. That is why yard-launch uses 18 s.
- A scene's `up` runs on the first frame, before the yard is found. The yard scene retries for up to 4 s.

**Asks**:
- Studio or Guide: should the guide get a ships page (the pathfinder and frigate with their bars)? The guide's Empire entries are proven by block recipes, which ships can't meet. It needs a different kind of entry, or the `GuideHost.extra` page.
- Sea: idle ships moored close together each carry a "Take the helm" tag, and with four or more at one yard the tags overlap (see hulls.png). Berths spread wider, or one tag per yard that names the ships, would fix it.
- Look: the pathfinder scene opens at night, so her long lamp reads as a purple haze (pathfinder-helm.png). A daytime opening, or a picture of her lamp at dusk, would show her sight better.
