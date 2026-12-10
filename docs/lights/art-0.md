# Art director, Stage 0: the world, with nothing in it

**Verdict: redo.** Four of the six lines are below 4. The sea is calm and the pencilled land is
lovely, but the world ends in a ruled line beside the landing, the light arrives with no motion at
all, the map is an empty beige screen, and at night the light is the darkest thing in the picture.

Looked at on `lights/main`, 5f2e2a43 to 16984e83 (the branch moved while I looked; nothing under
`src/render` changed, and the opening view on seed 7 is the same picture before and after). Seeds 7,
3 and 11, at 1440×900 at 1x on the real graphics card, and once at 390×844 with touch. 286 pictures
in `.context/art-0/` (not committed); every file named below is in that folder.

The three pictures that best show the state of things:

- `grow-11-lighthouse-low.png`: the first lighthouse, seen from a low angle. The world is a tray.
- `map-whole-world.png`: the whole world on the map.
- `seen-03-close.png`: an island seen through the mist in pencil. This one is right.

## Scores

| Line | Score |
|---|---|
| Reads at a glance (whole-map view; day, dusk, night) | **2** |
| Calm | **3** |
| Line and colour | **2** |
| Family | **4** |
| Commits to its theme | **3** |
| Motion | **2** |

**Reads at a glance: 2.** The far view is a coloured blob about 100 pixels across in the middle of
1440×900 of blotched beige (`s7-zoom-0_08-day.png`, `map-whole-world.png`). Clear, seen and unknown
can be told apart (colour, hatched pencil, bare parchment), and that part works. Nothing else does:
the world has no drawn limit, so its size and the landing's place in it (a corner) cannot be read;
the camera centres on the landing, so the map looks like a small island in the middle of nothing;
the lighthouse and the houses are not marked; where the light reaches the world's edge the blob is
simply cut straight (`sheet-fade.png`, right-hand tiles). It reads as an empty beige screen. It is the
same picture by day, dusk and night, which is fine for a chart, but see fix 12 for the way in.

**Calm: 3.** The thing that stopped the project is fixed: 60 frames in a row with the camera still and
the clock running, at four zooms by day and one low angle at night, show no flicker in the sea, the
shore, the mist or the light's edge (numbers below). The mist does not change by one level. What
keeps this from a 4 is popping: the mist jumps to its new shape in a single frame on every placement,
the lighthouse freezes the page for 293 ms as it lands, and the first press of M freezes it for
303 ms. One unconfirmed shimmer on the visiting ship's hull at night (fix 14).

**Line and colour: 2.** The world's edge is a ruled ink line and a striped slab, 20 columns from the
landing, visible in the opening view on two seeds of three. Past it the light shows bare paper by day
and a wedge of starry sky at night. The mist is a blank sheet that often fills the whole screen, and
its only texture is fixed to the screen. Dusk mist is brown. The light's edge is a clean, smooth
gradient with no banding (`crop-edge-day-4x.png`), but nothing is drawn there: the design asks for a
ring. The pencil work on seen land is the best new drawing in the stage.

**Family: 4.** Everything inside the light is Free build itself and sits beside `plain-day.png` and
`plain-night.png` as the same hand. The grey wash of the mist belongs on the same paper. The pencilled
islands look like the same artist's under-drawing. The slab edge is Free build's own diorama base,
which is exactly why it is wrong here (fix 1). Plain-game interface bits are listed in fix 15, not
scored, as told.

**Commits to its theme: 3.** The mist fills what the eye sees of it, fully. The light, the other half
of the title, does not: the landing's fire is not drawn, so the clearing is lit by nothing; by day the
edge of the empire is an airbrushed fade; at night there is no warmth anywhere until a house is built,
and the lit sea is darker than the mist round it.

**Motion: 2.** Lighting a lighthouse is the biggest thing a player can do in this stage, and it is a
jump cut after a freeze (`sheet-lighthouse-moment.png`). A house's light arrives the same way. The
good motion is all inherited or in the camera: the M glide, the day cross-fade, the wavelets, the
lighthouse beam.

### The sea, measured

Pixels in a million, 60 consecutive frames, camera still, seed 7. "Moved" is a change of 4 levels or
more; "blinked" is A B A B frame to frame.

| View | Moved | Blinked | Where the blinks are |
|---|---|---|---|
| Close (zoom 5), day | 58,475 | 65 | a gull crossing, sheep, grass tufts; none in the water |
| Near (zoom 2.2), day | 37,417 | 59 | the same gull over the beach (`still-near-hot0.png`) |
| Wide (zoom 0.8), day | 7,711 | 15 | sheep; none in the water or the mist |
| Low angle (pitch 12), night | 24,299 | 35 | reeds and tufts on the island |
| Map (zoom 0.2), day | 0 | 0 | nothing changes at all |

What moves in the water is the wavelets and the shore foam, drifting smoothly (yellow in
`still-close-heat.png`, `still-wide-heat.png`). Frame gaps averaged 16.5 to 16.9 ms. A slow pan along
the light's edge showed no crawl (`crop-pan-4x.png`).

## Fix list, most important first

1. **The world ends in a ruled line and a slab, beside the landing.** The landing's fire is at
   (31, 21) on seed 7 and (29, 22) on seed 11, and reaches 16 columns, so the opening view already
   shows a hard diagonal line through the mist at the top right, with a warmer, lighter paper past it
   (`s7-home-day.png`, `s11-home-day.png`, `crop-world-edge-home.png`, `s7-edge3-day.png`). From a low
   angle the slab's side shows through the mist as a grey-blue band over a tan band
   (`s7-low-b-day.png`, `crop-lowb-bands.png`). One lighthouse (reach 22) clears the corner outright:
   the sea becomes a blue table with a rounded, inked corner, a blue edge and two earth layers under it
   (`grow-08-lighthouse-wide.png`, `grow-11-lighthouse-low.png`, `edge-low-day.png`,
   `edge-corner-day.png`). At night the cleared part past the edge is a wedge of starry sky inside the
   mist (`grow-12-night-wide.png`, `ship-night-wide.png`, `crop-night-ring.png` left). In fly mode the
   edge is an ink line across the sea (`sheet-fly-a.png`, first three tiles).
   *Right:* the player never sees an edge. The sea and its wavelets run on past the last column to the
   horizon, with no outline, no slab side and no change of paper; the mist never clears past the last
   column, whatever light reaches it; and the landing sits far enough in (40 columns or more from
   every edge, the Engine owner's side) that the first two lighthouses cannot reach it. The shader's
   own comment says "the world's edge itself is never seen"; it is, in the first second.

2. **The light arrives with no motion.** Placing the lighthouse: frames 16, 17, 16 ms, then 41 ms,
   then 293 ms, and the next frame has the whole new clearing (`sheet-lighthouse-moment.png`, frames
   2 to 39, kept singly as `moment-lighthouse-f02.jpg` to `moment-lighthouse-f39.jpg`: tile 1 is
   before, tile 2 onward is final). A house does the
   same without the freeze (`sheet-house-moment.png`).
   *Right:* the light spreads outward from the new lamp. For a lighthouse, about 1.5 seconds, easing
   out, the edge travelling as a soft front with the pencilled land colouring in as it passes; for a
   house, about 0.5 seconds. No frame over 20 ms: the field for the new mask is worked out off the
   placing frame, or the old and new fields are blended on the card. The edge must stay as clean while
   it moves as it is at rest.

3. **The map is an empty beige screen.** `s7-zoom-0_22-day.png`, `s7-zoom-0_08-day.png`,
   `map-whole-world.png`, the right-hand tiles of `sheet-fade.png`, and the phone
   (`phone-04-map.png`).
   *Right:* a chart of a world mostly unknown, which is a different thing from a blank. The world's
   limit drawn as a chart's border (a ruled double line, a compass rose, a scale bar in columns), so
   its size is plain; at the farthest zoom the whole world framed, with the landing where it really
   is, in its corner; the unknown as drawn cloud or wave hatching rather than bare parchment; a mark
   for home, a mark for each lighthouse, and the Great Lighthouse's far corner hinted (a faint star or
   a dotted bearing) so there is somewhere to be going. The clear, seen and unknown treatment that
   exists is good and stays.

4. **At night the light is a dark hole.** Measured on `s7-home-night.png`: mist #414465 (lightness
   71), lit sea #28325d (53). The mist is a third brighter than what the light reaches. The rim that
   is meant to glow is a chalky lilac band (#555b8b in `grow-15-night-far.png`,
   `s7-zoom-0_5-night.png`, `crop-night-ring.png`), cold, and it reads as a sandbar. Nothing warm is
   on screen until a house is built (`s7-low-night.png`).
   *Right:* at night the eye goes to the clearing first. The mist is the darkest tone in the picture
   and nearly without colour; the lit sea and land are a step lighter than it; the rim is warm (the
   lamp yellow of a house window, thinned), strongest right at the edge and gone within three or four
   columns. By day the mist may stay lighter than the sea, as now.

5. **The landing's fire is not drawn.** The clearing's light has no source: nothing stands at
   (31, 21) on seed 7 (`s7-closer-day.png` is centred on it).
   *Right:* a fire a player can see from the home view, with a little smoke by day and a warm pool on
   the ground at night, drawn by the hand that drew the lighthouse's lamp. It is the first thing in
   the story and the reason the clearing exists.

6. **The edge of the light is not drawn by day.** It is a smooth fade and nothing more
   (`s7-edge0-day.png`, `s7-edge2-day.png`, `crop-edge-day-4x.png`). The design says "it is drawn: a
   soft ring where the mist begins".
   *Right:* keep the gradient exactly as it is and add one drawn thing along it: a faint, broken
   pencil contour at the half-way line, or a thin warm wash just inside it, even all the way round,
   still, and following the light's true shape. The player should be able to point at where the empire
   stops.

7. **The mist is fixed to the screen, and is often the whole screen.** Two views 16 columns apart, and
   a third turned and zoomed, differ by less than 4 levels anywhere (`mist-a.png`, `mist-b.png`,
   `mist-c.png`): the blotches seen are the page's, and the world mottle in the mist shader
   (`mc *= 0.975 + 0.05 * mott`) is too faint to see. So a pan across the mist moves nothing, and the
   player cannot tell the view is moving or which way home is (`s3-far-away-in-mist.png`,
   `fly-07-deep-mist.png`, the mist panels of `sheet-s3.png`).
   *Right:* something still and faint laid on the world under the mist, so the ground slides when the
   view does: the mottle at three or four times its strength, or sparse pencil swell marks on unseen
   sea. Nothing animated. And when the clearing is off screen, one small mark at the screen's edge
   pointing home.

8. **Houses push the mist back where it cannot be seen.** The landing island is at most 15.5 columns
   from the fire on seed 7 and the fire reaches 16, so the whole island is clear from the start and
   every house's light falls on open sea: the pool of blue grows a little (`sheet-house-moment.png`,
   `grow-06-street.png`). The stage's own description, "placing houses near the edge of the light
   pushes the mist back", is true and invisible. For the orchestrator, since it is a number and a
   world shape, not a drawing.
   *Right:* the first houses uncover land. Either the fire reaches less than the island (10 or so),
   or the landing island is bigger than the fire's light, so that there is misted ground on the home
   island to win in the first minute.

9. **Dusk mist is brown.** #ab9f99 over the whole screen (`s7-home-dusk.png`, `dusk-low.png`,
   `sheet-seen-dusk.png`, the brown panel of `sheet-s3.png`). It reads as dust or a sandstorm.
   *Right:* a cool grey that takes a little of the dusk's pink at the top of its range, never darker
   or warmer than the lit sand.

10. **Dark boxes in the pencilled land at night.** The seen island's cliffs and inlets turn into
    hard-edged dark rectangles (`s7-low-night.png` around (570 to 630, 655 to 700) and (1010 to 1140,
    640 to 760); `crop-night-seen-blocks.png`, night beside day). By day the same shapes are faint
    pencil.
    *Right:* at night seen land keeps the day's relation: outlines and a light tone on the mist, no
    filled dark faces.

11. **First press of M freezes for 303 ms** (frame gaps 17, 16, 17, 303 in run 4), then glides well
    (`sheet-mkey.png`). *Right:* the chart is made ready before it is asked for.

12. **The way into the map at night passes through mud and ends in a flash.** Navy, then grey-lilac,
    then cream, over a zoom from 0.46 to 0.33 (`sheet-xfade-night.png`). The day version is good
    (`sheet-xfade-day.png`). *Right:* at night the chart is the same chart under a night tint (the
    parchment two or three steps darker and bluer), so the fade stays inside one range of tone.

13. **Living things in ink inside the mist.** Sheep and grass tufts on seen land are drawn at nearly
    full strength while the ground under them is pencil (`s7-low-day.png` at (955, 543) and
    (570, 588); `s7-edge1-day.png` bottom right). *Right:* under the mist they are pencil like the
    ground, or not there.

14. **Unconfirmed: the visiting ship's hull at night.** In one 60-frame capture at night about 600
    pixels of the ship's hull, parked at the world's corner, reversed four times or more, with some
    frame-to-frame blinks (`crop-townnight-top.png`, `crop-townnight-heat.png`). The ship was gone on
    the second try (`ship-night-wide.png`), so I could not get consecutive crops; it may have been
    under way. Point `tools/sea-flicker.mjs` at the ship at night before Gate 0.

15. **Smaller things.**
    - The refused ghost over unknown mist is a red frame hanging in grey with nothing under it
      (`grow-06-street.png` at (720, 95)). Over unseen sea it should sit on the water line, or not show.
    - Fly mode: holding W from the arrival pose dives into the ground and fills the screen with a
      blank cliff face (`fly-02-forward-5.png`, sixth tile of `sheet-fly-a.png`).
    - The moon sits against the people pill at the top right (`s7-home-night.png` at (1320, 110)).
    - Phone: the home view cuts the island off at the left edge (`phone-00-home-day.png`).
    - Plain-game bits that will look out of place in a story mode once the story is there: the GitHub
      mark and "Buy me a coffee" at the bottom right, the "Shift + scroll… bigger or smaller square"
      bubble that stays up over the tray, the home button's "Home island" label.

## What is good and must not be lost

- **The sea is calm.** No flicker at any zoom, by day or night; the wavelets and shore foam drift
  smoothly; nothing floats in it. This was the reason the project stopped, and it is fixed.
- **The mist does not move.** Not one level in 60 frames. Keep it that still when fix 7 gives it
  something on the world.
- **Seen land in pencil** (`seen-03-close.png`, `seen-01-ghost-in-mist.png`): pale washes, faint
  contour lines, the near shore coming into colour where the light touches it, the far side dying
  away. It looks like the artist's under-drawing waiting for paint. Do not make it stronger.
- **The gradient at the light's edge**: smooth, the paper's grain carried through it, no banding or
  steps at 4x, and the coast's ink line thinning to pencil as it crosses (`crop-edge-day-4x.png`).
- **The opening view by day** on seed 3 (`s3-home-day.png`): an island in a pool of blue on grey
  paper. That is the picture of the game.
- **The refusal**: the red ghost and the one line, "The mist is too thick to build here: bring a
  light closer." (`seen-02-refused.png`).
- **The day cross-fade and the M glide** (`sheet-xfade-day.png`, `sheet-mkey.png`): the island
  flattening onto the chart is smooth and reads.
- **A lit town at night inside the light** (`grow-13-night-close.png`): windows, the lamp, the beam.
  Free build's night, untouched.
- **The mist from inside in fly mode by day** (`sheet-fly-b.png`): a soft bank with the clearing as a
  bright pool below, and a seen island showing faintly through it.
