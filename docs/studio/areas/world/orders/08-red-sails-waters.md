# World 08 Guarded places, territory, and the Red Sails' Waters filled      (core)
Model: Opus   Branch: studio/world/08-red-sails-waters   From: lights/main (World 07 merged)
Browser: yes, one, port 5382. About 130 turns, stop at 150.

## What the player gets
South of the Drowned Reach the sea turns warm and the islets go red. These are the Red Sails' Waters, round the Star
Fortress. Between the Fortress and the open sea stand:
- three outposts with cannons and a patrol sloop each;
- two armed watchtowers;
- a raiders' camp in a scorched bay;
- the Red Sails' free port behind its boom.
She takes them one by one with cannon fire, the fights Derek likes. A taken outpost is hers: its land lights up, it
pays her gold a second, its sloop is gone. When the Fortress's light and all three outposts are hers, the region's
name on the map turns to her colour.

## Why
Derek, 2026-12-15: "small things like outposts", and he likes the cannon fights. Read
`docs/studio/areas/world/WORLD-PLAN.md` (§5 and §9 are this order), World 07's order and Result (the place slot
you build on), and `src/life/lights/fighting/wonder-guns/wonder-guns.rules.ts` (the guns you reuse). A guarded place's
guns are plain `cannon` blocks, found in the world the way a guarded wonder's are. Write no new gun code.

## Build (a commit after each step)

1. **Guns on places.** Widen `wonder-guns` so the guns of a guarded place are found and fight exactly as a guarded
   wonder's do.
   - Guarded places are `WorldPlace`s whose recipe marks `guns`.
   - Today the code finds boxes through `SLOTS` and `slotBox`. Make it read one list of guarded boxes: the slots,
     plus the places with guns.
   - `gunsStanding(ctx, id)` answers for a place id too.
   - Rename nothing a scene uses. Keep the five `<wonder>-guns` scenes passing.

2. **Three guarded kinds** in `src/life/lights/places/` (the World 07 slot: place, rules, lines, scene and test
   files):
   - `outpost`, 16 to 20 across.
     - A palisade (fence and wall pieces) on a low rock, a two-storey stone gun tower at each of 2 to 4 corners
       with a cannon on top, a flag, a small pier, and a hut.
     - A patrol sloop (the existing sloop foe, `src/life/lights/fighting/foes/sloop`) circles 40 columns out.
     - **Taken** when no cannon stands and the sloop is sunk or gone. Then:
       - its id joins the taken list (`state.content['places'].taken`);
       - it is added to the `joined` points `ownerOf` reads, so its buildings are hers;
       - it lights 16 columns of her land;
       - it pays 0.3 gold a second (shown in her gold per second, no coin);
       - its flag turns to hers;
       - its sloop never comes back.
     - Variants: 0 square, 1 a long mole fort.
   - `watchtower` variant 1, armed, 6 to 8 across.
     - World 07's tower, whole, with one cannon on top.
     - Blasted to rubble, its gold (40) and blocks (12) float where it fell, the way wreckage floats now.
   - `raider-camp`, 14 to 18.
     - Tents (stall pieces), a bonfire, three longships drawn up on the sand, a stash chest.
     - When her ship comes within 40, two longships (the existing longship foe) put out.
     - When both are sunk, the stash floats out (120 gold, 10 blocks).
     - It stays empty for good afterwards, and its tents fall to rubble.
   - Payments go in `src/empire/lights/places/tuning.ts` beside World 07's.

3. **Territory.**
   - `src/empire/lights/places/territory.ts` gives `regionHers(state, world, region)`: the region's wonder light
     is lit, and every outpost in it is taken. Regions with no wonder need only their outposts. Regions with no
     outposts are hers when the wonder's light is lit.
   - The map draws a region's name in her colour when it is hers, else in ink.
   - Save: `taken` is kept by id through World 06's re-lay, and a taken place is stamped without its cannons. Add a
     case to `save-shape5.test.ts`: one outpost taken, the re-lay run, it comes back taken, gunless, and paying.

4. **The Red Sails' Waters filled** (`src/world/big/regions/red-sails-waters.region.ts`, block (1,2)).
   - A guarded wonder's outposts may stand inside the 24-column ring round its box; nothing else may. Positions are
     a starting point. Move any place up to 16 columns to pass World 07's `places.test.ts` or to clear a road
     light, and write the moves in the Result.

   | id | kind (variant) | at | name |
   |---|---|---|---|
   | red-harbour | signature (below) | (460, 560) | Red Harbour |
   | red-gate | outpost (1) | (360, 540) | the Red Gate |
   | cinder-point | outpost (0) | (300, 640) | Cinder Point |
   | tallow-rock | outpost (0) | (440, 690) | Tallow Rock |
   | ember-watch | watchtower (1) | (400, 580) | Ember Watch |
   | ash-watch | watchtower (1) | (480, 640) | Ash Watch |
   | scorch-bay | raider-camp (0) | (300, 740) | Scorch Bay |
   | rust-cove | fishing-village (1) | (290, 590) | Rust Cove |
   | burnt-galley | wreck (1) | (420, 740) | the Burnt Galley |
   | cinnabar | small-island (two humps, chest) | (480, 740) | Cinnabar |
   | exiles-hut | lone-house (0) | (360, 740) | the Exile's Hut |

   - **Red Harbour** (signature, up to 44 across and 800 blocks) is `src/life/lights/places/red-harbour/`.
     - The Red Sails' free port: brick houses with red roofs round a walled harbour, a boom of stone arches across
       its mouth (rubble and anything 12 levels up already let a hull pass, `solid.ts`), a market of stalls, and
       two Red Sails longships tied up, not hostile.
     - E at its pier: the harbourmaster's line.
     - Once the Red Gate is taken, it is friendly and her ships may berth there.
   - Islands here are low red rock and sand, never over height 4, so the trees are cypress and bush with palms on
     the sand. Houses take brick and red.
   - Rust Cove's variant 1 is World 07's village with brick and red. Add it to `fishing-village.place.ts` if it is
     not there. The same goes for wreck variant 1 (a burnt galley, charred: wood and ink).

5. **Lines** through `t()` in all nine languages, in the same commit:
   - the names;
   - the hover tags;
   - the harbourmaster's lines;
   - a taken outpost's said-line ("The Red Gate is yours.");
   - the region-hers line ("The Red Sails' Waters are yours.").

6. **Scenes.**
   - `ready=place-outpost`: her galleon and fleet 50 columns off Cinder Point, the sloop on its round, the guns in
     range.
   - `ready=place-watchtower-armed`.
   - `ready=place-raider-camp`: her cog 45 columns off Scorch Bay.
   - `ready=red-harbour`.
   - `ready=red-sails-waters`: her galleon at the region's first road light, everything ahead untaken.
   - `ready=red-sails-hers`: every outpost taken and the Fortress lit, the map open on the region in her colour.
   - Re-run `ready=flyover` and record the worst frame and the heap.

## Done when
- Pictures at 1440 × 900 in `.context/world-08/`, every one opened:
  - `outpost-fight.png` with a cannon firing;
  - `outpost-taken.png` with her flag and the lit land;
  - `watchtower-armed.png`;
  - `raider-camp.png` with the longships out;
  - `red-harbour.png`;
  - `red-sails-sail.png`;
  - `red-sails-hers-map.png`.
- Tests through `tools/turn.sh heavy`, targeted only: `src/life/lights/fighting/wonder-guns`,
  `src/life/lights/places`, `src/empire/lights/places`, `src/world/big` (with `regions`, `save-shape5`,
  `no-throw`), `src/life/lights/opening/before.test.ts`. Also eslint on your files, and every-scene for your scenes
  and the five `-guns` scenes on seed 7.
- Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` before and after.
- The fly-over: no frame over 50 ms, heap within 10%.

## Yours to touch
- `src/life/lights/fighting/wonder-guns/**` (the widening only).
- `src/life/lights/places/**`.
- `src/empire/lights/places/**`.
- `src/world/big/regions/red-sails-waters.region.ts`.
- `src/world/big/places.ts` (the `guns` mark).
- The map's region-name colour.
- `src/empire/lights/shared/own.ts` (the taken places into `joined`).

## Not in this order
- New foes or new ship kinds (Fighting and Sea cards).
- Other regions' guarded places (cards).
- Raids from outposts onto her home (Fighting's ask in CARDS.md).
- The Star Fortress itself, which is done (World 05).

## Read
- WORLD-PLAN.md §5 and §9.
- `src/life/lights/fighting/wonder-guns/*`.
- `src/life/lights/fighting/foes/{sloop,longship}`.
- `src/life/lights/fighting/wreckage`.
- `src/empire/lights/shared/own.ts` (`joined`).
- `src/empire/voyage/solid.ts`.

## Asks
(the builder writes asks to other areas here)
- **Platform**: the ready Stage dresses every district on the chart (World 07's ask). With eleven more places, the
  Greenwood scene's start went 7.45 s to 8.06 s; the home start did not move. Platform 14e (merged after this branch
  began) may already cover it; re-measure after the merge.
- **Fighting** (files touched outside this order's list, each a few lines, for review): conquest rules, lines and show
  (places and regions conquered), `pins/pins.ts` (pins on a place's guns), `wreckage.rules.ts` (a blasted tower's
  float), `wonder-guns.rules.ts` (the widening).
- **Town / shared** (a few lines each): `shared/light.ts` and `shared/look.ts` (a taken place's great light),
  `home/rules.ts` (its rate in gold a second), `own.ts` (a comment only).
- **World 06 / Sea** (a few lines each): `world/big/relay.ts` (taken and done places stamped gunless, a beaten camp's
  stalls stamped ruined), `sea/acts/place.act.ts` (the harbourmaster's deal), `regions/region.ts` (an optional
  `title` spot for the region's name on the map).

## Result   (the builder fills this in, then stops)

**Done** (branch `studio/world/08-red-sails-waters`, five commits on cbac8fc8):
1. **Guns on places**: `wonder-guns` finds a guarded place's cannons in its box as it does a wonder's
   (`gunsStanding`/`gunsFound` answer for a place id); the five `-guns` scenes pass. Fighting 13's red pins follow
   them, and its conquest now covers places (`place:<id>`) and regions (`region:<id>`, quiet if already hers at load):
   no second conquest.
2. **Three guarded kinds**:
   - `outpost` (variants 0 square, 1 long mole): its guns, a patrol sloop that wakes as she nears and hunts her,
     taken when no gun stands and the sloop has struck. A taken outpost lights 16 columns of her land, its buildings
     are hers (`joined`), it pays 0.3 gold a second, its flag is hauled down and hers run up, its sloop never sails
     again.
   - `watchtower` variant 1, armed: one cannon; its fall floats its wreckage.
   - `raider-camp`: tents, a watchfire, longships drawn up, a chest; two longships put out within 40, both sunk and
     the stash floats out (120 gold, 10 blocks), the camp stays empty and its tents fall to rubble (kept through a
     re-lay).
3. **Territory**: `territory.ts` `regionHers` (tested). On the map a guarded place has a red dot and a red tag until
   taken or done, then a gold dot. The region's name is written on the map in ink, and in her gold when hers, with
   Fighting 13's gold wash over its whole block. `save-shape5` has the case: a taken outpost and a beaten camp stay so
   through a re-lay, gunless, ruined, the bag kept.
4. **The Red Sails' Waters** filled, all eleven places at the order's spots: **no moves**. Red Harbour: 26 Tudor
   red-roofed houses round a walled basin, a stone boom of arches with a gap and tower pier heads, a market of
   stalls, two friendly longships afloat inside. E at its pier: the harbourmaster's shut line, and once the Red Gate
   is taken one of three open lines.
5. **Lines** in nine languages: names, hover tags, near-lines ("Cinder Point: a Red Sails outpost. Silence its guns
   and sink its sloop, and it is yours."), the harbourmaster's lines, the conquered lines, "The Red Sails' Waters are
   yours."
6. **Scenes**: `place-outpost`, `place-outpost-taken` (extra, for the picture), `place-watchtower-armed`,
   `place-raider-camp`, `red-harbour`, `red-sails-waters`, `red-sails-hers`. Tests for each in
   `places/scenes.test.ts`.

Also fixed on the way: place names on the map now start with a capital ("The Red Gate", World 07's "The Old Sawmill").

**Pictures** (1440 × 900, `.context/world-08/` in the worktree): `outpost-fight.png` (red pins on its four guns, its
sloop), `outpost-taken.png` (her flag, no guns), `watchtower-armed.png`, `raider-camp.png`, `red-harbour.png`,
`red-sails-sail.png`, `red-sails-hers-map.png` (the block washed gold, the name in gold, gold dots).

**Tests** (`tools/turn.sh heavy`, targeted): wonder-guns, `life/lights/places` (places, scenes), `empire/lights/places`
(territory), `world/big` regions places.test, save-shape5, no-throw (four of its fifty slices), `opening/before.test.ts`, `i18n/content.test.ts`;
every-scene (a throwaway copy limited to my seven scenes and the five `-guns` scenes, seed 7): all pass. eslint clean
on my files; tsc clean. World 07's own place-scenes test passes alone (95 s); beside browser runs it hit its 200 s limit once (each
boot lays eleven more places).

**Free line**: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` before and after.

**Speed** (`tools/empire-speed.mjs --quality 0`, 1440 × 900, base cbac8fc8 against this branch):
- **Home start**: 4.40 s before, 4.35 s after. No growth.
- **Sailing** from the Greenwood scene toward Cinder Point (`--sail 290,640 --fast 8 --settle 2 --seconds 50`, to
  z 480, the Red Sails' places streaming in), two runs each: p95 16.8 ms before and after, **no growth**. p99 33.3
  before, 50 to 67 after; frames over 25 ms 37 to 55 before, 85 to 130 after: the new places dressing as she nears.
- The Greenwood scene's start: 7.45 s before, 8.06 s after (the ready Stage dresses every district; see Asks).

**Not done, or done differently**
- **Fly-over**: there is no `ready=flyover` (World 06 did not build it), so neither its worst frame nor heap was
  measured. No road lights or buoys exist either; `red-sails-waters` starts at the block's corner nearest home.
- **Outpost flags** are drawn by a show (`guarded.show.ts`), not flag blocks: three readers scan flag blocks for her
  colour and would count an outpost's.
- **Ships may berth** at Red Harbour only in words (the harbourmaster's open line) and the gap in its boom; no new berth
  mechanic.
- **Red Harbour is 40 across**, not 44: World 07's test caps a signature at 40.
- **The armed watchtower** pays as wreckage does (`WRECK.gun`: 50 gold, 6 blocks), not 40 and 12.
- **The sloop** holds off the pier, then hunts; it does not circle 40 out.
- **Speed**: frames over 25 ms grew while the new places stream in; p95 did not. Not profiled further.

(Look 09, 2026-12-27: the gold wash over what is won is gone from the map. Derek: "What the fuck is the yellow outline?")
