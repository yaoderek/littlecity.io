# Home 15 The opening shot from right behind her      (core)
Branch: `studio/home/15-behind`   Worktree: `prague/.context/wt-studio-home15`   From: lights/main (latest)   Port 5391.
Model: Fable 5.2.

## Derek, 2026-12-16 (his words, after Home 14)
"I like the opening shot, but it would be better from a different perspective, like maybe right behind the ship. It looks
good though, visually, it looks really great."

## What the player gets
The same opening (Home 14: the swell, the float, the wave and landfall, the lightning, 14 s) seen **from right behind her**:
a low chase view astern of the boat, looking past her stern and sail at the shore she is driven toward, riding with her
(the camera on its own soft spring so it follows her pitch and heave gently, never shaking or snapping), the swells
rising behind and lifting her, the great wave seen lifting her from behind and carrying her in; at the landfall it eases
up and round to a view of her grounded on the beach, then hands over to the builder's view as now. The game's view may be
orthographic: if a chase view needs the perspective eye (the helm's camera, `src/render` eye pose), use the eye for the
film and hand back smoothly; check the mist and the ink look right through it. Judge every frame full size and real-speed
sequences; keep Home 14's look.

## Every order of this batch
No hard turn cap; high quality bar; commit after each unit, no attribution lines. Read `docs/studio/HOW-TO-WORK.md`,
`STUDIO.md` §3, `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu`, 1440 × 900. Free build unchanged:
`node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`;
`tools/free-graph.test.ts` passes. Player lines in nine languages. Visual changes judged by full-size frames beside the
Free game's own (`little-city-quality-bar-visuals`). Targeted tests; typecheck via `tools/turn.sh heavy npm run -s
typecheck`. Other agents beside you in `prague/.context/wt-studio-*`: never touch their worktrees; small edits to shared
files said in the Result. Write the Result at the end of the order: what changed, numbers, scenes, pictures, not done, Asks.

## Result   (the builder, 2026-12-17)

Built on `studio/home/15-behind`, 3 commits after the order. Pictures are in `.context/home-15/` of the worktree
(1440 × 900, 1x, the **built** game served from `.context/home-15/dist`; held with `&openingAt=`, stepped with
`__lcOpening.seek(t)`; `play/` and `hurry/` are the film running at its own speed).

**What changed.** The same film (Home 14's sea, her float, the great wave, the landfall, the lightning, 14 s), seen
through the perspective eye (the helm's and fly mode's) from right behind her.
- **The chase** (`src/life/lights/opening/chase.ts`, new, pure). The eye stands on her own course 8 columns astern of
  her (so it is over water wherever she has been), 2.2 aside, 2.1 over the water, lens 38°, looking the way it goes so
  she sits a little off the middle with the shore beside her sail. It is a float of its own on the same sea: the water
  under it lifts it on a soft spring (told the water 0.45 s ahead, so it rises with a swell, not after it); it keeps
  its place astern on a spring along her course, and what it looks at follows her on another. It never comes nearer the
  water than 0.42, and never sinks so low that a crest between hides her rail (but it does not look over the crest at
  her very stern, nor climb more than 1.5 for her sake: an earlier try that did ended up looking down from the sky).
  So the great wave is seen rising between the eye and her, lifting her, her sail over its crest, carrying her in.
- **The landfall and the hand-over.** From 7.4 s the eye comes up and round (42% of the way toward the builder's
  heading) to a view of her on the strand, and from 10.3 s on out to the builder's own picture, the way a job's glide
  does (point slid, turned the short way, size by its log, lens by its tangent down to 0.5°). At 13.6 s the eye is
  given back for the builder's camera; the two frames either side are the same picture (`final-s7/s7-053-13.500.png`
  and `s7-054-13.750.png`). The whole view is one function of the film's clock, read from a table: a held moment is the
  same picture every time, and the skip plays the same path faster.
- **The clock waits for the eye.** The film's first frames under the night's veil now wait (6 s at most; about 0.1 to
  0.2 s measured) until the eye's shaders are made, so nothing of the first second is lost to a stall.
- **Things the low eye showed up, fixed.** Stars shone through the storm's cloud (never in the picture before): none
  while the storm's sea is told. The wash on a bank's face was drawn out into stripes and tall tongues (a face turned
  to a low eye, the sand beyond edge on): there it is a soft paler wet. Her fallen sail stood on edge across her like a
  board: its yard now swings round and the cloth lies over her side. The wreck taking the place of the hull she was is
  a visible change from close by (her rig, her rudder), so it now happens at 13.3 s, far off, not at 10.8 s.
- **A fault of the glide, fixed for everyone.** Through a narrow lens the eye stands hundreds of columns back, and the
  far-ink fade (by distance) took all the ink away, then gave it back at a blow when the builder's camera took over.
  It now fades by how far a thing looks, not how far it is (`shaders/composite.ts`, PERSP with LIGHT_MIST or INK_AWAY
  only; a lens of 40° or wider is as it was). The helm's glide in and out had the same pop.

**Pictures.**
- The whole film every 0.25 s, full size: `final-s7/` (sheets `final-s7-sheet.png`, `-sheet-24.png`, `-sheet-48.png`).
- Real speed, every 1/30 s, full size: `seq-sea/` (1.5 to 3.5 s), `seq-take/` (4.3 to 7.3 s), `seq-land/` (7.3 to
  10.3 s), `seq-out/` (10.3 to 13.9 s), each with a `-sheet.png`.
- Seeds 1 and 12, every 0.5 s: `s1/`, `s12/` (`s1-sheet.png`, `s12-sheet.png`). The skip, tapped at 5 s: `hurry/`,
  `hurry-sheet.png`. The film running by itself and the hand-over with the interface up: `play/`, `play/after.png`.
- Good single frames: `final-s7/s7-009-2.500.png` (a bolt off her bow),
  `seq-take/take-040-5.633.png` (on the great wave), `final-s7/s7-029-7.500.png` (aground, the lantern still lit).
- Note, as Home 14: in held pictures past 9 s the fire is lit early (the two walk in real time while a sequence is taken).

**Numbers.** The film run by itself in the built game, seed 7, a quiet machine: frame gaps median 17 ms, p95 31;
`__lc.costs()` over the last four seconds median 2.8 ms, p95 5.3, max 11.3, none over 16. With another agent's browser
open: gaps median 27, costs median 9, and Home 14's film built from the trunk measured the same way at the same time
gave median 26 and 8. So the eye costs no more than the old view that I can measure. **Not met, as before:** every
frame under 16 ms. Each run has one or two long frames (150 to 600 ms in a headless browser) at about 2 to 3.6 s and
again near 4.57 s; the trunk's film has them too (455 ms at 3.62 s, 118 ms at 4.56 s in its run). I did not find
their cause.

**Tests run.** `vitest --project unit src/life/lights/opening src/life/lights/landfall src/render/packed.test.ts
src/render/slots.test.ts src/render/eyecam.test.ts tools/free-graph.test.ts src/app/ready/scene.test.ts
src/app/lights.test.ts src/life/lights/beach.test.ts`: 89 pass (new `chase.test.ts`, 13: over the water and ground,
she in the picture and her rail in sight, no jump or jerk on seeds 1, 7, 12, 23, ends as the builder's picture).
`course.test.ts`: two lines changed (the wreck takes her place later than she comes to rest; within half a second of
the end). Typecheck clean, eslint clean on what I touched, Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.
`lights.e2e.test.ts`, `perf:edit` and the every-scene suite not run.

**Touched outside `opening/`** (shared files, small): `src/render/index.ts` (one line: no stars while the storm's sea
is told), `src/render/shaders/composite.ts` (one line: the far-ink fade by apparent distance, Empire's PERSP only),
`src/render/shaders/storm.ts` (the wash and the foam on a steep face; inside `SEA_DEPTH`).

**Traps.**
- A backtick in a comment inside a shader's template string ends the string: the page then never boots, with no error
  in the tool's output (it cost me two timed-out runs).
- A bank's face is not steep by its shape (rise over run about a third) and its normal says "up"; what makes it read
  as a wall is the low eye. `stormSteep` measures rise over run from the surface's own derivatives.
- `between()` blends orbits, not eyes: the builder's picture is an orbit whose point is 11.7 levels up in the air.
- The chase's side (which side of her wake) follows the builder's heading, so the move up to the beach carries on the
  way it already leans; it no longer follows the wind.

**Not done / to know.**
- Every frame under 16 ms (above).
- The foam's cells are sized for the old far view: close under the eye in the first seconds and at the landfall they
  are big (her wake's net, the white water's holes). I judged them good, in the game's hand; Derek may not.
- During the carry (5 to 6.6 s) the eye keeps pace with her, so the picture holds still but for the shore coming up
  and the water running under: steady, by choice. A little drift of the eye there might add life.
- Her hull is partly behind the great wave's crest while it carries her (her rail, the two and her sail show).
- The lantern going out with the mast is quick (0.3 s, Home 14's), and seen close it is a sudden dark.
- Far things the old view never showed are in the sky now: a far tower's top standing in the cloud (seed 7) and a warm glow
  high up (seed 1), which I take to be far wonders and their lights. I left them.
- Only the harbour landing, seeds 1, 7, 12 looked at (the tests also run 23). No phone-sized or 2x picture taken.
- The wreck's change at 13.3 s is still a change (small, far, as the view settles).

**Asks.**
- Render owner: a look at the composite's far-ink line (it changes the helm's glide too, for the better as I see it),
  and at the long frames near 2 to 3.6 s and 4.57 s of the film.
- Whoever owns the wreck's art (`src/parts/lights/landfall.ts`): if her storm hull and the wreck shared their rig
  (stump, yard, rags), the one could become the other in plain sight.
- Director: Derek has not seen this; it wants his eye at real speed (`?empire=new&ready=opening`).
