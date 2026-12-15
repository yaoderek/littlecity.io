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

## Result   (the builder fills this in, then stops)
