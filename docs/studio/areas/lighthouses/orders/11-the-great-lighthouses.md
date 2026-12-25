# Lighthouses 11: a great lighthouse is great, and stone
Derek, 2026-12-24: "the great lighthouses look visually kind of similar to the normal lighthouses. It'd be nice if they were slightly bigger … make them undestroyable, but have the shot explode on it. Right now cannon shots just pass through it."
1. **Shots stop on it.** Every ball, bomb, harpoon, broadside, hers or a foe's, hits any lighthouse where it stands and bursts there: flash, chips of stone, dust, a scorch that fades, a stone knock. It never falls and never loses pieces. The same for every other thing at sea a ball passes through today: list them (wonders, towers, arches, stacks, fort walls), and mend them by the drawn shape, not a box round it. Aim's arc ends there too.
2. **Told apart at a glance.** The chain's lighthouses (the goals) against an ordinary beacon or a lighthouse she builds herself: half as tall again or more, and another shape altogether, so nobody could mix them up at the far edge of sight: a broad stepped base in the sea, a proud lantern house, each of the chain with one bold feature of its own fitting its name and its water. The Great Lighthouse itself, the campaign's end, must stand above everything in the world and be seen from very far: look at it from 100, 250 and 500 columns and make it a landmark. Three designs as pictures at full size first, pick the best, then build. Judge beside the game's best wonders, not beside the old lights.
3. Dark and lit must both be beautiful: dead (weathered, dark lantern, birds), lit (a slow beam over the water by night, a glow by day). Its mark on the map follows its new shape. (The yellow lines between lights on the map are gone already.)
Hers to build in the Free game stay exactly as they are (digest). Old saves' lights keep their place; mooring, lighting and the shows in `src/life/lights/lighthouses` go on working. Frame time before and after, near and far. Rules: `docs/studio/WAVE-2026-12-22.md`.

## Result
**The Great Lighthouse** is a stepped Pharos, drawn over its own city: about 90 units from the sea to its tip, above everything in
the world. Seen whole from 200, 250 and 500 columns. On the line looked along at 500 the Floating Isles' flat shapes stand before it.
**The chain's three** are each another shape, 13 to 14 units tall: Firstlight, a red ribbon wound up it and a crown of gold rays; the
Fallen Tower, open arches over arches and a glass orb held in four horns; Wreckers' Rock, black and white, a wreck's ribs round it and
her bow through its wall. A town's mole and an old save's spare light are ordinary beacons. Each has its own mark on the map.

**Shots stop on them.** Hers, her fleet's and every foe's: balls, broadsides, bombs, harpoons, the missile. Flash, stone chips, dust, a
sooty mark that fades in 16 s, a stone knock. Aim and the mortar's circle end there. Nothing falls. What a ball passed through before:

| What | Now |
|---|---|
| The chain's lighthouses, town moles | stop every shot, by their drawn outline |
| The Red Fort's beacon, watchtower, longhouse, huts, palisade | the same |
| Sea stacks, arches, hills, block wonders, towers and walls (foes' and her fleet's balls only) | stop them, unharmed |
| The Colossus | its bones stop a shot, as before; its sculpted skin is a little wider |
| Flags, racks, gates, jetties, watchfires | still passed through |

A foe's gun high on a wall still fires over blocks and land, never through a lighthouse.

**The view.** The film of the Great Lighthouse now comes home to a helm already looking up at it, once. For that it is met 200 columns off,
not 130 (`first-sight.ts` `TALLER`). Nothing else moves the view.

**Saves.** Only the Great Lighthouse's own water is laid anew. What a player built on that island stays (`save-before-colossus.test.ts`).
A piece in the very middle is kept, but stands hidden inside the tower.

**Frame work** (ms of game + ms of drawing, median; both ran at 16.7 ms a frame):

| | before | after |
|---|---|---|
| 80 columns off | 2.9 + 2.4, 1.55 M triangles | 2.4 + 2.4, 1.05 M |
| 250 columns off | 2.8 + 2.3, 0.75 M | 2.8 + 1.7, 0.19 M |

One run each, headless, on a Mac shared with other work.

**Scenes:** `great-lighthouse` (`&off=80`), `great-lit&at=night`, `great-far` (`&off=500`), `film-great-lighthouse`, `light-first`, `light-tower`,
`light-duel`, `light-duel-won`, `light-map`. **Pictures:** `tools/light-game.mjs` (the game), `tools/light-look.mjs` (one tower alone).

**Weak, or not seen**
- Within about 200 columns the helm's highest view cannot take in the Great Lighthouse's top.
- Ivy is coarse; a dead tower's red is a little dull.
- The burst was seen on Firstlight from her gun. A foe's ball, the mortar and the Red Fort share it but were not pictured.
- The sound was not heard by ear.
