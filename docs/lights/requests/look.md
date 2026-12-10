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

## Next

- The flat map at far zoom on the one world (clear in colour, seen in pencil, unknown as parchment under
  cloud; no red ring; lights marked).
- `nav-check`, `fly-check` on the one world; frame times at every zoom.
- Free build pixel for pixel on three scenarios.

## Numbers

(see the sections below as runs come in)
