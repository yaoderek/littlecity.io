# Look — running note

## Ships part the cloud (`20438aa1`, 2026-12-10)

Explored water `VEIL_WATER` 0.035 (water: the point at the sea's level in the composite, `tm.a` below the coast
on the map), moonlit at night; explored land `VEIL_DAY` 0.22 / `VEIL_NIGHT` 0.40. Ships' clearings
`uMistLamps[4]` (`mistLampSeen`, billowed): the boat `LAMP_REACH` 16, `view.setLamps([{ x, z, heading, reach }])`
for up to three more (reach 8 by default); `setLamp` keeps the boat. `SEEN_EASE` 0.4. World edge band: `EDGE_SOFT`
2.5 and a smaller wobble (fully open about 5 columns in). Pictures `.context/map2/part-a`, `-b`, `-c` (`part.mjs`);
`view.mistDebug(x, z)` reads the explored channel. Found on the way: the boat's track is only marked explored when
she sails in real time (stepping `voyage.step` quickly leaves gaps): Voyage's to look at.

## Weather over the cloud; the cloud follows the year (2026-12-09)

- **Rain and snow fell only over the island's 48 columns** (`shaders/weather.ts` kept particles to 0..49; also the
  fly-mode square in `precip.ts`): on the one world they fell nowhere the player looked. Now `uWorld` / `world`
  (48 as ever in Free build). In The Lights they are a touch bolder (`bold`: width ×1.2, ink ×1.15).
- `cloudAt(time, sky)`: rain darkens and cools it (`RAIN`), a storm broods (`STORM`; at night it deepens instead),
  lightning lights it, snow whitens it toward a cool blue a step under the snow; seasons multiply a cast (spring
  rosy, autumn amber, winter cool; the festival's rim lamplight gold). `uMistSky`: the wind carries the banks
  (`mistBillow`, faster in rain and gusts), fog thickens the veil (+0.22) and widens the border about its middle.
- Night keys lowered (#454c80 / #2a2f5a) so the lit town is not a dark hole in a brighter cloud.
- Settled snow lies on land under the veil already (the surface draws it everywhere); under the whole cloud it is
  hidden. Not done: anything in the main surface shader (the Windows shader freeze).
- Pictures `.context/map2/weather-a`, `-b`, `-c` (sheets `sheet-weather.jpg`, `sheet-seasons.jpg`,
  `sheet-helm.jpg`); `weather.mjs`, `raindbg.mjs`. The final bold was eased after the last look and not looked at.

## Warm cloud, not grey (`fdf4dcf3`, 2026-12-09)

Derek: the grey "was kind of aggressive and scary ... I wanted MORE cast"; reference Sky. `render/cloud.ts cloudAt`
gives the cloud's lit, shade and rim colours for the time of day (eased where the page's grade eases), whitened
by snow, greyed only by a storm (rain × cover); the view sets `uCloudLit/uCloudShade/uCloudRim` each frame;
`MIST_GLSL mistTone(mott)` replaces `mistGrey`. Day #fbf1e3 / #d8d6ea, dusk #f6d0aa / #c7a2bb, night #58609a /
#343a6e, dawn #f6dad2 / #c6bfdc. `VEIL_DAY` 0.30. Unexplored hints its land as ±4% of the cloud's own tone. The
banks (`mistRound`, `mistBillow`) and their tests unchanged. Pictures `.context/map2/warm-a`, `warm-b` (beside
`grey-a`). 16.7 ms median at the landing and the helm; Free build 25 pictures identical; nav-check map 7 of 7.

## Explored ground and the grey, cloudy mist (branch `lights/1-map`, 2026-12-09, after the Stage 3 join)

Commits `b7327b6c` "Look: explored land and sea show through" and `61fce637` "Look: true grey mist, banks of
cloud". Pictures in `.context/map2/`: explore-before/ (trunk), explore-after/ (the veil), grey-a/ (the grey and
the banks); `explore.mjs` there (seed 7, chapter 3: two houses at the fire's edge, the boat ~55 columns out of the
cove, 3D, map, helm, day/dusk/night, frame times).

- Three states: clear (full colour), explored (`g`, the field's seen) under a veil of `VEIL_DAY` 0.27 /
  `VEIL_NIGHT` 0.40 of the mist with colours muted 30%, unexplored the whole mist (`MIST_GLSL mistCover`, JS
  `mistCoverOf`). A seen-only mask change is patched where it changed (`seenPatch`, `maskChange`) and eased in over
  `SEEN_EASE` 0.5 s with texture update ranges (index `stepMistEase`); other changes go through the Stage 3
  `mistFieldPatch`.
- The mist's grey is neutral (`mistGrey`: lightness of the graded mist × 0.95, half at night, billows ±8%, the
  bank lit from above: underside −6%, top +5%; `gMistGlint` +7% along a spreading front). The warm rim is night
  only (firelight, 0.32). The border: `mistRound` (the far SDF averaged over a hexagon `EDGE_ROUND` 1.1), the mist
  on from `EDGE_IN` −0.75 to `EDGE_OUT` 0.95, `mistBillow` lobes ±`EDGE_WOBBLE` 0.22; tests hold the half-way
  within 0.75 of a column of the clear cells. The near-exact `mistNear` (texelFetch) is gone. `SEEN_SOFT` is 2.
- Numbers: 16.7 ms median at the landing and at the helm, before and after (p95 17.4–17.9). nav-check --only map
  7 of 7. Free build 25 `everything*` pictures byte-identical.
- Not done: the cloud "parting ahead of her" is the 0.5 s ease of newly seen ground plus her lamp's pool, no more;
  the night rim still reads as a soft warm halo round the whole territory.

## art-2 fix pass on the map, and the border (branch `lights/1-map`, 2026-12-09)

Pictures in `.context/map2/` (before/, after/, a1/ (helm by day, tap card), border-before/, border-after/,
free-after/); scripts there: `run.mjs` (chapter 3, seed 7: boat out, finds found; map, tap, m, prof, helm,
phone), `border.mjs` (two houses at the fire's edge, day and night).

- **The border (Derek):** no pencil ring round any light. `mist.ts mistField` now carries each column's clear
  bit (alpha) and its signed distance to the border of the clear columns (r, about 128, 16 steps a column).
  `MIST_GLSL mistAt` measures exactly to the clear columns' squares within a column of the border
  (`mistNear`, nine texel fetches) and sets `gMistEdge`; r comes back as clearness: 1 inside up to the
  border, the mist on over 0.6 of a column outside (`EDGE_IN`/`EDGE_OUT`), the outline drifting by up to
  `EDGE_WOBBLE` 0.12 (`uMistTime`). A wash's lip just outside (composite and map); the warm rim outside only.
  Tests: along rays and over a ragged edge everywhere, half-way within half a column of the border, with
  overlapping lights and the fire fed.
- **The map's land** (`worldmap.ts`, 8 px a column): coasts a cubic B-spline of land (corners round, alpha
  keeps it; the pass inks one wavering 1.5 px line at any zoom), shallow tone and foam, terraces with cliff
  earth south and east and an ink lip, crowns, a roof a building column in its structure's roof colour
  (`coverOf(..., structureAt)` gives `tone`). Repainted only in the changed rectangle (`dirtyRect`, update
  ranges on the texture), 16 rows a frame.
- **Marks** (`mapmarks.ts`): Canvas2D atlas, quads in pixels over the map: home, a light, wreck, ruin, dead and
  lit beacon, fir, the goal's warm star, the boat turned to her heading (`view.setLamp`); find names beside
  (the mask's `marks[].name`, from `src/ui/lights/finds.ts marks()`); finds within 20 px merge with a count; a
  picked-clean wreck faint. `view.markAt(x, y)`; `src/ui/nav.ts` sends a tap as `lc-map-mark` and
  `finds.ts` opens the card ("Sail there" checked by a real click).
- **The boat's lamp** is no longer a light in the field (main.ts `setBoat` → `view.setLamp`): a soft pool
  (`uMistLamp`, reach 4.5, 70%) moving with her every frame, no border, nothing on the map but her mark.
- M glides (0.7 s, eased) and the change runs as the zoom passes the line: no jump; the way back draws the
  world first at the closer zoom: frame gaps all 15–20 ms measured. A fed fire spreads over 3 s
  (`SPREAD_FIRE`, or a light's own `spread`); great lights 2.5 s. A pale sky over the mist by day at sea
  (PERSP); in winter the mist a step cooler than the snow.
- Checks: nav-check --only map 7 of 7; fly-check fromMap no failures; Free build 25 `everything*` pictures
  byte-identical to the pre-change base.

Not done: hover names (names always show); shoals and bottles have no marks (Finds draws them first); the
first full paint of the map (2 s at 16 rows a frame) blocks once if the map is asked for in the first seconds.

## The far-zoom map reworked (branch `lights/1-map`, 2026-12-09)

Derek: "I don't like that it's enclosed border, it doesn't feel like a video game" and "the transition ...
varies on speed". Pictures in `.context/map/` (before/, after/, grown/ a grown world under the stand-in
mist, free-before/ free-after/); `look.mjs` there is the one short look (map, strip, fps, phone, finds).

Done:
- The map is the world from straight above, edge to edge: no border, rose, scale bar or parchment margin
  (the rose and `roseAt` are gone; the HUD compass stays). `worldmap.ts` paints the land whole in the
  game's palette (terraces a step toward `grassHigh`, contour lines at each step, sand, rock, the sea pale
  at the coast and deeper out, rivers, treetops, a pitched roof a building column, paths, fields), 6 px a
  column, 24 rows a frame (about 2 ms), and only when the shape changes (`coverOf(shape.kinds, floors)`).
  `worldmap-pass.ts` lays the 3D view's own mist over it (the same field and its spreading front, grey,
  mottle, lamplight rim and broken edge line, seen land faint in graphite; past the edge, mist), graded
  with the page's uniforms (shared objects). Marks in screen pixels: home a house, each great light a lit
  lamp, each find a pin once seen (`MistMask.finds`, new), the goal a faint star (warm by night).
- The change is timed (`sea/plan.ts`: `stepMap`, `snapMap`, `MAP_SECONDS` 0.6, `MAP_BAND` 1.25): the map
  comes in below `mapEnter` = flatStart / 1.25 (1440x900: zoom 0.427, about 180 columns across) and goes
  out above `mapLeave` = flatStart (0.533, 144 columns: the interface's own line for stepping back).
  Under way it ignores the zoom; the turn (pitch to 90, north up) leads the cross-fade as before. A cut
  (`setCamera`) snaps it; glides and pinches use the new `view.nav.put` (not a cut). `view.nav.map()`
  tells its state; `view.nav.hold(x, y)` keeps the ground under the pointer through a change a zoom
  started. `src/ui/nav.ts`: scrolls during a change are queued and applied when it ends; M aims at
  `mapZoom` (enter × 0.5) or back to where the view was, and runs the same change; `charting` is true
  while the map shows or is coming or going.
- Tests: `sea/plan.test.ts` (band, fixed time slow or fast, no restart mid-way, jitter at either line,
  frame rate), `worldmap.test.ts`. nav-check 42 of 42 (new: same time fast/slow wheel 0.58 s / 0.59 s, no
  flutter under a jittering wheel); fly-check no failures (now asserts landing on the map from the map).
- Numbers: 60 fps on the map (16.7 ms median, 18.1 p95, one draw call); Free build 79 pictures
  (everything*, grown-town-1*, grown-harbour*) identical byte for byte.

Next / not happy with:
- The Engine should pass the finds in `setMist` (`finds: [{ x, z }]`, src/app/main.ts); until then no pins.
- Coasts follow the world's square columns (bilinear, so diagonals are cut straight, but long stairs show).
- One-column houses are small squares at the widest zoom; towns' banners, ships, nations' colours: later.
- Repainting after every placed block costs ~2 ms a frame for a second; could wait until the map is near.

## Art director's fix pass on Stage 0 (branch `lights/0-look-fix`, 2026-12-09)

Pictures: `.context/look-fix/` (fix1-world-edge, fix1-fly-edge, fix2-spread-day/-night, fix3-12-map,
fix4-night, fix6-edge-day-2x, fix9-dusk, fix10-night-seen-land). Scripts there: `look.mjs` (one short look:
home, low, spread, map, mkey), `prof.mjs` (profiles placing a lighthouse and the first M), `dock.js`.

Done (art-0's numbers):
- 1 the world's edge: `mist.ts edgeOpen` keeps the last ~1.5 columns always under mist and lets it thin
  over 8 more along a wandering bank; past the edge `mistAt` gives zero (mist as deep as it gets). No slab
  side, no ruled line, no bare paper or starry wedge, in the builder's view, fly mode or the map.
  NOTE for the Engine: land within ~10 columns of the world's edge never clears fully.
- 2 the light spreads: the view keeps the field before and after a change (`tMistOld`, `tMist`) and the
  shaders blend them behind a round front from the lamp that changed (`revealOf`, `frontAt`, `MIST_GLSL`):
  1.5 s for a great light, 0.5 s a small one, eased out; a loss closes in toward the lamp. A change
  mid-spread starts from where it had got to (`blendField`). Needs `lights` in `setMist` (now passed by
  `src/app/main.ts` from `LightsRun.lights`, a getter added in `src/app/lights.ts`).
- 3 the map: a ruled double border graduated every 10 columns, a compass rose and a 50-column scale bar in
  the corner away from home and the goal, the unknown as cloud with pencilled billows and hatching, marks
  at a size in pixels (home a little house, each great light a sun, the capital a faint star with a dotted
  bearing from home). The camera keeps the world on screen far out (`camera.ts clampPose`, one world only):
  at the widest view the whole world is framed, the landing in its corner.
- 4 night: the mist is near-neutral and about half its day lightness (#303135 against lit sea #29335e);
  the rim is lamp-yellow, strongest at the edge, gone in a few columns.
- 6 (art-0's "5, your half") the light's edge by day: one faint broken pencil line at the half-way of the
  gradient (a pixel wide at any zoom, still), plus a faint warm wash just past it.
- 7 the mist's mottle is the world's (3x stronger, fading before it aliases) and the paper's mottling in
  the mist pans with the ground (`fw`). Still when the camera is still.
- 9 dusk mist a cool grey (#9f9899, was #ab9f99). 10 seen land at night keeps the day's relation (no dark
  boxes). 11 the chart is painted 48 rows a frame whenever the mask changes and its shader compiled ahead.
  12 the chart at night under a night tint. 13 outlines fade ahead of the colour in the mist. 15 the
  refused ghost does not show over the unknown; Empire's moon moved clear of the people strip.
- 14: a visiting ship waits past the world's edge, now under full mist: its hull is not seen at all. What
  still blinks at night near a quay is two moored rowing boats bobbing (life's, real motion).

The two freezes:
- Lighthouse: not reproduced at 293 ms here (58 to 79 ms, the same as placing a fence: the town's own
  rebuild). The mist's share was the field (7 ms, now ~4 with a faster blur) on the placing frame; the
  chart's repaint is now spread over frames.
- First M: the chart (1024 x 1024) was painted in one frame when the map first faded in (~120 ms here)
  plus the chart shader's first compile; gone. What is left at the key press is the sound's first
  gesture making its AudioContext (88 + 18 ms here, src/sound: not mine; it happens on any first key).

Numbers: nav-check 40 of 40; fly-check no failures; sea-flicker (`lookfix-ship-night`, seed 7 at night,
1x sharp) sea and mist blinking 0 to 61 ppm still, 181 to 337 pans, 5397 slow zoom; with a quay and boats
moored, 31 to 110 ppm except close and wide (1522, 993: two bobbing rowing boats). Free build: 25
`everything*` pictures identical pixel for pixel before and after.

Asked of others (not in `src/render`):
- Interface: a small mark at the screen's edge pointing home when the clearing is off screen (fix 7);
  the plain-game bits in a story mode (fix 15: GitHub mark, coffee, the Shift + scroll bubble, "Home island").
- Fly (src/fly): holding W from the arrival pose dives into the ground (fix 15).
- Nav / app: the phone's home view cuts the island off at the left (fix 15).
- Sound: the first key or click builds the AudioContext in that frame (~100 ms here); worth doing on idle.
- Engine: landing 40+ columns in (fix 1), and no buildable land within ~10 columns of the edge.
- Orchestrator: fix 8 (the fire reaches the whole landing island) is a world number.
- Town: the landing's fire (fix 5).

## Stage 0 (earlier)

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
