# Look (Stage 0) — running note

Branch `empire/calm` (merged `feat/empire` and `empire/oneworld`). Owns `src/render/**`.

## Done

- Sea clutter gone for good (crates, barrels, bottles, sacks, rocks, gulls over shoals, whales, serpents,
  fog banks: none made, none drawn; `thingsOf` gives an empty sea, the rules for a later wreck or bottle
  kept). The town's clouds are not shown in Empire (`src/life/sky/cloud.behaviour.ts`, behind `empireOf`).
- `tools/sea-flicker.mjs`: real time, 90 frames read back as drawn, 1x and 2x, sharp and rough levels,
  still at four zooms, slow pans (compensated a whole pixel at a time) and a slow zoom. Scores blinking
  pixels (A B A B) a million; the heat map also shows reversals (red, includes real movement). Now aimed
  at the one world (`--q`, default `size=256&seed=5&towns=4&mist=1`).
- The mist: `view.setMist(mask | null)` (render/api.ts). `render/mist.ts` makes a soft field from the mask
  (clear, seen, lamplight spill); the composite (`LIGHT_MIST`, only while a mask is set) lays one still
  grey over everything no light reaches, land, sea and past the world's edge alike, seen ground in pencil
  through it, a warm lamplight glow where the light ends (stronger at night); smoke, beams and spray
  drawn over the page fade into it too. With `null` the shaders compile exactly as before.
- `?size=256&mist=1` lays a stand-in mist (clear within 30 columns of the first view's middle) so it can
  be seen before the Light owner's mask exists (`src/app/main.ts`, three lines: Engine, please keep or
  replace with the real mask).
- `tools/look.mjs`: one short look (poses close to world, times of day, fly).

- The flat map at far zoom (`render/worldmap.ts`, `worldmap-pass.ts`): from three regions across the camera
  rises north up and the world cross-fades into a drawn chart (clear in colour with inked coasts, seen in
  pencil, the unknown parchment under cloud, the player's lights as warm suns; no red ring). Under a full
  map the 3D world is not drawn. `setMist` takes an optional `lights` for the marks.
- `nav-check` (39 of 39) and `fly-check` (no failures) on the one world. H now glides home there
  (`src/ui/nav.ts`); a piece held over a tree on land not yet open no longer throws every frame and stops
  the game (`src/ui/actions.ts`, `treeSwap` / `clearingTree`).
- Free build: 79 pictures (everything*, grown-town-1*, grown-harbour*) identical to `empire/oneworld`'s,
  pixel for pixel.

## Next

- The sea-flicker score to zero: what still blinks over the water is the town's own life (smoke trails
  drifting out over the mist, oars, gulls) and the shore's pencil while panning. Not the sea or the mist.
- The flat map: towns' banners, ships on their routes, nations' colours (later stages).
- Engine: replace the `?mist=1` stand-in with the Light owner's mask (`view.setMist({ size, bytes, version,
  lights })`).

## Numbers (2026-12-09, this Mac, headless, 1440 x 900)

- Frame time with the mist, 1x: 16.7 ms median at every zoom, close to the whole world (60 fps).
- sea-flicker (`.context/empire-calm/ow-after`), sea-and-mist pixels blinking a million, still camera:
  1x sharp 26 to 71, 1x rough 103 to 233, 2x sharp 26 to 98, 2x rough 93 to 175; pans 108 to 1768;
  slow zoom 3,231 to 8,579 (a zoom is not compensated: moving texture counts). Whole picture 81 to 395
  still. On the lattice before the clean-up (`.context/empire-calm/before-rainy`, reversing per mille):
  three regions across 68 (rain over the island), gull flocks and bobbing things red everywhere.
