# Home 14 The opening shot, to the bar of Little City      (core, Fable)
Branch: `studio/home/14-opening`   Worktree: `prague/.context/wt-studio-home14`   From: lights/main (latest)   Port 5391.
Model: **Fable 5.2** (Derek's call for quality-critical art). No turn cap. Commit as you go, no attribution lines.

## Derek, 2026-12-16 (his words, after Home 13)
"The intro looks actually terrible. The swells look so bad, like a PNG that just shows behind the boat. Hold yourself to a
high quality bar … this is the first shot of the game and you gave me something that looks like dog shit. The perspective
is all wrong. The swell looks like trash. There's a random rude speed-up. It doesn't look like natural motion at all. It
doesn't look like a boat being tossed around by the waves at all." And: "This is not the bar of quality the rest of Little
City is. It's unacceptable."

The director's own look at Home 13 (`prague/.context/director-notes/intro-now-5s.png`): the "waves" are flat white crest
strips laid on the water beside the boat; the sea itself does not move with them; the boat sits flat; nothing reads as a
swell. Home 13's Result (`docs/studio/areas/home/orders/13-the-storm-opening-polished.md`) describes how it was built;
treat that approach (separate wave meshes) as the thing that failed.

## The bar
The rest of Little City: its water (the surface shader's waves, foam, shore lines), its boats bobbing in harbour, its
fire, its storm and rain, its people. Put every frame of your shot beside those at full size (1440 × 900, 1x); if a frame
would look out of place in the Free game, it is not done.

## What the player gets
A 10–14 s opening at night in a storm that looks like the game's best moment:
1. **A sea that moves.** The swells are the water itself: the sea surface rises and falls in long, rolling swells (in the
   Empire-only surface path: displace/shade the water so a swell is a real moving ridge of the same water, its crest
   whitening into foam as it steepens, its back darker; no separate sprite strips), rolling toward the shore.
2. **A boat tossed by them, physically.** Her pitch, roll and heave come from the water under her bow, middle and stern
   every frame (buoyancy-like), never keyframed hops; on a swell's face she climbs bow-up, over the crest she pitches
   down and surfs; speed changes only as the water pushes her: no sudden speed-up.
3. **The landfall as one natural event.** The last big swell lifts her and carries her into the shallows; it breaks
   around her in foam, she grounds, heels, the next wash pushes her further up, the water draws back. Watchable from a
   steady, well-composed camera that keeps her and the shore in frame with a sensible perspective (a low three-quarter
   view from the sea side so the swells read as rising, or whatever composes best: judge by the frames).
4. Keep Home 13's forked lightning if it holds up next to everything else (or improve it), the skip that blends into
   morning, the hand-over to play, the length; Free build untouched.

## How to work
1. First study and picture what the Free game already does well with water and boats; write down in your Result what you
   reuse. 2. Prototype the swell on open water alone until it looks right in full-size frames and a real-speed recording
   (frames every 1/30 s), then the boat on it, then the landfall. 3. Compare every step to the Free game's water side by
   side. 4. Only then merge them into the film.

## Hard requirements
Free build unchanged (`node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893…`; Free shaders' output
unchanged; anything new behind the Empire-only define), `tools/free-graph.test.ts` passes. Seeds 7, 1, 12 and the harbour
landing (World 12, landing 6, `landing.bay`: bring her in through the bay's mouth if World 12 has merged). Full-size
frames (not only sheets) and a real-speed frame sequence in `.context/home-14/`, opened; a side-by-side of your swell next
to the Free game's water. Frames under 16 ms of JS during the film. Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Read `docs/studio/HOW-TO-WORK.md` and `STUDIO.md` §3 first. Write the Result.

## Result   (the builder fills this in, then stops)

Built on `studio/home/14-opening` (2026-12-16), 3 commits after the order. Pictures are in `.context/home-14/` of the
worktree (1440 × 900, the built game served from `.context/home-14/dist-now`; held with `&openingAt=`, stepped with
`__lcOpening.seek(t)`).

**What I studied in the Free game and reuse.** Its water is flat colour in steps (the pale shallows, the pencilled
shelf), thin white strokes (the shore's foam rings, the small wave dashes), and ink only where forms meet; its boats are
crisp inked hulls that heave, roll and pitch a little. So the storm's sea is drawn with exactly those means and nothing
new: the sea's own colours (`uSea`, `uSeaDeep`, `uShallow`, `uFoam`) in flat ribbons with wandering edges, pencil along
the crests, white water in the foam pattern's manner (white with the sea showing in holes), the sea's own small marks and
rain rings still riding the surface. `side-by-side-day.png` puts the same sea, held by day, beside the Free harbour.

**What the film is now (14 s).**
- **The sea is the wave** (`src/render/shaders/storm.ts`, `src/render/sea-storm.ts`). No wave mesh. The sea's own sheet
  (gridded four to a column) is lifted in the vertex stage by one function of place and the film's clock: three trains
  of swell with peaked crests and steeper faces, in sets, rolling in to the landing at 4.2 columns a second, and a great
  wave with a long back and a steep face. So a swell is a real ridge of the same water: it hides what is behind it, the
  ink finds its edge, the bank's waterline rises and falls. The fragment stage shades it in the sea's own flat tones (back
  paler toward the crest, face deeper), pencils the crests, breaks some into a sliver of white with foam trailing behind,
  and lays white water round her hull, off the strand, and up the sand (on the ground itself, behind a white lip, thinning
  to lace and leaving the sand wet). All of it behind `SEA_DEPTH` (the Empire's materials), nothing told nothing drawn.
- **She floats on it** (`opening/voyage.ts`, pure). The same sums in TypeScript. Her hull is held at bow, middle and
  stern by the water there or the ground there, on springs; her way is her sail's pull, drag, and the slope of the water
  under her. Nothing says "now faster": she slows climbing a swell's back and runs down its face; the great wave lifts her
  stern, she runs down its face and is carried at its speed (her speed never changes more than 0.3 columns a second in a
  frame: `voyage.test.ts`, seeds 1, 7, 12, 23). It breaks at the water's edge with her, she grounds, slews and heels as
  it drains, the mast goes over; the next wash floats her a moment and pushes her up to exactly how the wreck lies.
- **The landfall's people and things.** Her crates and timbers come into sight one after another as the white water
  passes over them (they popped in at the swap). The two step out over her side once the first wash has drained and are
  then the landing's own two, hurrying to the fire (they appeared on the sand from nowhere). The hull she was becomes
  the wreck at 10.8 s, lying identically.
- **The view.** Low from the sea off her quarter (pitch 17, 62° off astern), steady, following her average place; it
  comes up and round to the town only from 9.9 s. Lightning, the skip, the hand-over: Home 13's, kept (they hold up).
- **Also.** Whatever lies at the sea's level rides the swell (the movers' material, `SEA_FLOAT`); what lay under the sea
  stays under it in a trough; the composite knows a lifted swell is still water (it shaded crests as land).

**Pictures.**
- The whole film, every 0.25 s, full size: `final-s7/` (sheet `final-s7-sheet.png`). Seeds 1 and 12: `s1/`, `s12/`
  (`s1-sheet.png`, `s12-sheet.png`). All three are the harbour landing (landing 6 is every new Empire's): she comes up
  the bay from its mouth.
- Real speed, every 1/30 s, full size: `seq-sea/` (1.5 to 3.5 s), `seq-take/` (4.3 to 5.8 s), `seq-land/` (6.4 to 8.4 s),
  `seq-wash/` (8.6 to 10.9 s), each with a `-sheet.png`.
- Beside the Free game: `side-by-side-day.png`, `side-by-side-storm.png`. Before and after: `before-after-3s.png`,
  `before-after-6s.png` (`before-s7/` is Home 13's film). The skip: `hurry-sheet.png`.
- Good single frames: `final-s7/s7-008-2.250.png` … `s7-009-2.500.png` (a bolt over the swell),
  `seq-take/take-030-5.300.png` (on the great wave's face), `seq-land/land-018-7.000.png` (the break round her).
- Note: in held pictures past 9 s the fire is lit early (the two's walk runs in real time while a sequence is taken).

**Cost.** Real time, seed 7, `__lc.costs()` (life + drawing): median 2.6 to 3.4 ms, p95 about 10 ms, 5 to 8 frames of
about 740 over 16 ms on a quiet machine (Home 13's film the same way: 10 to 19). **Not met: every frame under 16 ms.**
The frames over are the renderer's own as the view travels (10 to 45 ms of drawing, in both films) and one life frame of
about 23 ms near 12.1 s that the old film also had; none is the storm's own work (her hull and the two aboard are now
things of the air, so nothing grounded moves and the grounding is not redrawn). The numbers swing a lot when another
agent has a browser open (one run: 24 over).

**Tests run.** `vitest --project unit src/life/lights/opening src/life/lights/landfall src/life/lights/sea/hostile
tools/free-graph.test.ts src/render/slots.test.ts src/app/ready/scene.test.ts src/app/lights.test.ts
src/life/lights/beach.test.ts`: 80 pass (new `voyage.test.ts`; `course.test.ts` clock tests rewritten; `surge.ts` and its
test deleted). Typecheck clean, eslint clean on what I touched, Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.
`src/ui/lights/lights.e2e.test.ts` run once: the opening part passes (storm, ashore, House in hand, dawn); it fails
2 of 2 later at the goal-line check after the first house (line 101), as Home 13 reported on the trunk. `perf:edit` and
the every-scene suite not run.

**Touched outside `opening/`** (the order asks for the Empire-only surface path): `src/render/shaders/storm.ts` and
`src/render/sea-storm.ts` (new), hooks in `src/render/shaders/surface.ts` (each inside `#ifdef SEA_DEPTH` or
`SEA_FLOAT`), one line in `shaders/composite.ts` (inside `LIGHT_MIST`), uniforms in `src/render/index.ts`, and
`src/life/lights/landfall.system.ts` (`wreck(shown, things)`, `comes()`, `ashore` starts the two at the hull's side).

**Traps.**
- `stormLift` exists twice (GLSL and TypeScript) and must stay alike; the numbers are shared (`STORM_SWELLS`,
  `STORM_GREAT`, `STORM_MEAN`), the sums are not.
- A root of a hair less than nothing at a trough's bottom lost a vertex and holed the sea (looked like flat grey
  triangles on the water): `stormWave` clamps.
- An instance's `base` is the scratch matrix it was spawned with when the caller reused one: not its place.
- The movers' material now carries `SEA_FLOAT` in the Empire; an instance whose fourth param is 0.5 floats by its own
  reckoning (her boat).

**Not done.**
- Every frame under 16 ms (above).
- No perspective eye: the view is the game's own orthographic one, low. I judged the frames good and the hand-over
  seamless; a perspective eye would need the mist looked at again.
- No spray of drops off her bow (the froth at her bow is in the water); rain in sheets is still `precip.ts`'s.
- The washes on the sand are painted on the ground (thin water, white lip, lace): they have no thickness of their own.
- Only the harbour landing was looked at (seeds 1, 7, 12); the tests also run seed 23. Older landing shapes not viewed.

**Asks.**
- Render owner: the drawing spikes while a view travels over the island (stream), and the life frame near 12.1 s.
- Render owner: a look at `SEA_FLOAT` on the movers' material and the one line in the composite, since both are shared.
- Whoever owns `lights.e2e.test.ts`: its goal-line check after the first house still fails on the trunk.
- Director: Derek has not seen this; it wants his eye at real speed before it is called the bar.
