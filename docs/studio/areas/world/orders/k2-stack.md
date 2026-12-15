# World card K2: sea stack and arch (`stack`)

Branch `studio/world/k2-stack`, from `lights/main` b4006914. Port 5385.

**Order** (the director's brief, short): pillars of rock 6 to 14 across, land up to 14, sheer; variant 1 two stacks
joined by a natural arch she sails under, at least 12 levels clear; the birds' white on the tops as stone pieces; a
far draw seen from far off; `ready=place-stack` at her helm facing the arch; Sky-warm, never grey, layered sandstone,
a little green on top, a clean curve on the arch; one arch pair in the Greenwood on the road out of the near sea;
nothing new to pay while sailing; pictures `place-stack.png`, `under-the-arch.png`, `stack-far.png`; Free line kept;
old saves load; nine languages.

## Result

**Done**
- `src/life/lights/places/stack/`: the recipe (`stack.place.ts`, version 1), variant 0 one stack 12 across and a
  stump, variant 1 two stacks (9 and 8 across) and the arch, a 7-wide passage of open water under it, its underside
  12 at the faces rising to 15, its top flat at 16; sandstone in two warm tones of the stone ramp, a level each; pines
  on the green tops; the birds' white (stone 0) on the rims and the arch's top. Nothing under the arch grows a post:
  each column's lowest stone has a standing neighbour (S2 brackets), tested.
- The **Gull Arch** in the Greenwood at (314, 150), turned so the passage runs east-west on the way from the start
  toward the World Tree (one line in `greenwood.region.ts`).
- **Far draw** (`stack.show.ts`): from the helm, a stack under mist stands over the cloud as one flat warm shape (two
  pillars and the arch, a sandstone wash and a soft pencil line, its foot lost in the cloud), drawn through the helm's
  eye on a canvas in the sea layer, as Sea's far towers are; out to 240 columns, fading as she nears or the water
  clears. One path a stack.
- **Under the arch**: a said-line once a visit, "Under the Gull Arch. The water goes still, and gulls call from the
  rock overhead." (`stack.under`, nine languages; the name `greenwood.gull-arch` in nine).
- **Scenes**: `place-stack` (40 off on the passage's line, her bow through it, the whole arch in view),
  `stack-under` (at its mouth), `stack-far` (about 130 off toward home, her own water lit so she takes no water, the
  arch in the mist).

**Pictures** (1440 × 900, 1x, the built game under `vite preview`, `.context/world-k2/` in the worktree, each opened):
`place-stack.png`, `under-the-arch.png`, `stack-far.png` (the far shape over the warm mist, beside the World Tree's),
and `arch-side.png` (off the helm, side on: the two stacks, the banded arch, her boat under it).

**Not done, or done differently**
- **Land is 10 high, not 14.** The ground's mesh draws no level over 10 (`src/gen/terrain/terrain.gen.ts`
  `MAX_LEVEL = 10`): land of 14 was drawn at 10 with its pines and white stones floating four levels over it (seen in
  the first build). So the stacks are 10, and the arch rises from a stone shoulder on each stack's inner edge.
- **The arch is stone, not land, and its top is flat.** Marble in one tone merges into one tall mass, which the rules
  dress as a castle keep (R-M03: battlements, arrow slits), and a top stepped a level a column is dressed as a grand
  stair (R-M04); both seen. Two tones a level each keep every level its own mass: it reads as layered rock. The curve
  is the underside's, stepped a level a column.
- **3 deep, not 4:** an ordinary place is under 150 pieces (`regions/places.test.ts`); the Gull Arch is under that.
- **`under-the-arch.png`** shows the passage from its mouth, the stacks either side; the arch itself is above the
  helm's frame there (the headless page cannot turn the helm's view up). `arch-side.png` shows it over her boat.
- A second shared file: the place's name in `regions/greenwood.lines.ts` (the places test needs a name per place).

**Tests** (`tools/turn.sh heavy`, targeted): `src/life/lights/places/stack` (recipe, scenes on seed 7: the hull fits
the whole passage line), `src/world/big/regions` (places), `save-shape5`, `life/lights/places/places.test.ts`,
`i18n/content.test.ts`: all pass. eslint clean on my files; tsc clean.

**Free line**: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` before and after.

**Speed** (`tools/empire-speed.mjs --scenes open-sea --quality 0`, built, base b4006914 against this branch, one run
each beside other agents' browsers): first frame 5.53 s before, 5.63 s after; median 16.7 ms and p95 50.0 ms both;
frames over 50 ms 15 before, 19 after. Within the noise; nothing runs while sailing but one distance check a stack
and the far shape's one path when it shows.

**Asks**
- **Look/Platform:** land over 10 is drawn at 10 (`terrain.gen.ts` `MAX_LEVEL`), while World 07's `land()` lets a
  place go to 16 and the world holds some 16-high land now: whatever stands on it floats. Raise `MAX_LEVEL` to 16, or
  clamp `land()` to 10. Then the stacks can be the card's 14 of land.
- **Look:** a natural-rock look for marble masses (no keep, no stair) would let an arch be one smooth curve.
- The far shape is a canvas over the sea layer, not the mist's wonder uniform (`render/mist.ts`, not mine).
- The hermit and the map may name the Gull Arch among the Greenwood's places.
