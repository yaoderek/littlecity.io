# Home 13 The storm opening, polished: a wave carries her ashore, real lightning      (core)
Branch: `studio/home/13-storm`   Worktree: `prague/.context/wt-studio-home13`   From: lights/main (latest)   Port 5391.
Model: Opus 5.5. No hard turn cap; the highest quality bar: this is the game's first impression. Commit as you go.
Beside you: Fighting 18 (kraken), Fighting 19 (shot effects: it may make shared splash/flash pieces: you may reuse them
once merged, don't edit them), Sea 27 (helm camera). Never touch their worktrees.

## Derek, 2026-12-16 (his words)
"The intro cutscene is very abrupt: you're sailing and then suddenly it jumps up and falls onto the shore. It's kind of
bad. Maybe have a wave push it onto shore; just make it more natural, make it look better. The lightning doesn't look very
good either. It's not actually lightning, it's genuinely just a red and white flash. If you could polish it up and make it
look better, it'd be much nicer, because this is kind of the visual hook to the game."

## What the player gets
1. **The wreck, told as one continuous move.** Her boat labours through a heavy sea (pitching and rolling over big swells,
   spray off the bow), the shore looming; a great wave rises behind her, lifts her, carries her surging forward and sets
   her down on the sand as it breaks and runs up the beach in foam; the wave draws back, leaving her heeled on the strand
   with the mast cracked, debris washing round. No jump, no fall from the sky: every frame follows from the last (the
   boat's motion driven by the water's surface, not keyframed hops). The camera holds a steady, readable framing and moves
   only smoothly (never a cut; the rule of the camera not moving by itself is for play, the film may move, but gently).
2. **Real lightning**: forked bolts drawn as jagged, branching strokes from the cloud to the sea or the headland (the
   game's ink-and-light manner: a bright core with a warm-white glow, the ink outline), lasting a few frames, the cloud
   behind lit from within, the whole scene's light jumping to a cold-bright for an instant and the shadows with it,
   thunder's delay shown by a second, softer flicker; never a full-screen red-and-white flash. Rain that leans with the
   wind, sheets of it.
3. **The whole storm reads as Sky-warm and beautiful even in the dark** (`docs/studio` look rules; Sky is the reference):
   deep plum and slate night, warm lantern on her boat, foam white.
4. Keep what works: the skip (a tap blends smoothly into the morning: Slice 04b), the length (about 12 s), the people
   walking on the sand after, the Missions starting after it. Old saves irrelevant.
5. Cheap: frames under 16 ms at ×1 during the film on the built game; no new full-screen pass beyond what the storm uses.

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3; Home 04b's and 05e's orders and Results (how the storm is the game's own
world); `src/life/lights/opening/` (storm.system, film, beats, course, boat), the water (`src/life/boats/afloat.ts`, the
surface shader's waves), the time-of-day light.

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. A frame sequence of the whole film (one frame
every 0.25 s, 48 frames) and close sequences of the wave landing her and of a lightning strike (frames every 1/30 s) from
the built game at 1440 × 900, before and after, in `.context/home-13/`; look at every frame for a jump, a hop or a flat
flash. `?empire=new&seed=7` and seeds 1, 12 (the strand differs). Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the Result.

## Result   (the builder fills this in, then stops)

Built on `studio/home/13-storm` (2026-12-16), 5 commits after the order. Everything is in `src/life/lights/opening/**`;
nothing else touched. Pictures are in `.context/home-13/` of the worktree (1440 × 900, the built game served from
`.context/home-13/dist`, held with `&openingAt=` and stepped with a new `__lcOpening.seek(t)` that exists only when held).

**What the film is now (12 s, same length, same hand-over).**
- **One continuous move** (`surge.ts`, pure). Her place along the course is one smooth curve (Hermite pieces; her speed
  never jumps: `surge.test.ts` checks every 1/120 s on seeds 1, 7, 12). 0 to 5 s she labours in; swells overtake her
  from astern, and her heave and pitch are the drawn swells' own surface under her bow, middle and stern. From 4 s a
  great wave rises astern, closes on her, and from 5 s she is on its face, carried faster and faster up the inlet. At 7 s
  it breaks at the water's edge: the crest leans forward and goes down into white water that runs up the strand (patches
  of one ink, so they run together into one sheet), carrying her on, slewing her round to lie as the wreck lies; she is
  set down on the sand at 7.45 s from exactly the pose she broke in (no hop, no fall from the sky), the mast cracks and
  goes over by 8.4 s, and then the hull she was is the wreck. The water draws back down the strand to 9.4 s, and four
  odds and ends (planks, a cask) come up where it broke, wash up and back, and sink in the creek as the morning comes.
  Spray off her bow as each swell lifts it, and while she rides the wave.
- **The waves are drawn in the sea's own hand** (`sea-art.ts`). A ridge whose body carries the sea's own ink id (so no
  line runs round its foot; only its ragged white crest and a few foam streaks are inked), coloured to match the sea as
  the night shows it, reaching bank to bank across the water (`banksOf`). Trap: the renderer turns normals by the
  instance matrix, not its inverse transpose, so a mesh scaled unevenly shades wrong; each wave is made at the size it
  is drawn at (four heights for the great wave, the nearest shown) with its normals taken back through that scale.
- **Real lightning.** Three forked bolts (2.35, 4.6, 6.2 s), each a jagged channel with forks, a white core in a
  warm-white glow, one ink line round the whole, standing in the world ahead of her and facing the view: a stroke, a
  dim flicker, the return stroke, gone (0.26 s). The ground at the foot is lit (warm-light slot 0, free until the fire is
  lit; given back after), the whole picture's light jumps cold-bright through the game's own lightning (amount 0.38, was
  0.7), and a softer flicker in the cloud follows 0.62 s later (the thunder's delay). The full-screen rose overlay
  (`opening-flash`) is gone.
- **The view.** A steady three-quarter view from astern (pitch 31, 34° off astern), following an average of her next
  0.6 s so it eases into her surge and never jerks; it turns to the town only once she is down (from 7.65 s). It stands on
  whichever side the wind blows across, so the rain is seen leaning (rain blown along the view fell straight down).
- **The night** is the one Home 04b/05b made (no new grade, no new full-screen pass), her lantern warm on the water.

**Pictures.**
- Whole film, 48 frames each, after: `after-s7/`, `after-s1/`, `after-s12/` (sheets `sheet-after-s7.png`, `-s1`,
  `-s12`); before: `before-s7/`, `before-s1/`, `before-s12/` (`sheet-before-s7-a.png`, `-b`, `sheet-before-s1.png`,
  `-s12`).
- The wave landing her, every 1/30 s, 6.6 to 8.6 s: `close-after-wave-s7/` (`sheet-close-after-wave.png`), before:
  `close-before-wave-s7/` (`sheet-close-before-wave.png`).
- A lightning strike, every 1/30 s: `close-after-bolt-s7/` (4.57 to 5.4 s, `sheet-close-after-bolt.png`), before:
  `close-before-bolt-s7/` (5.4 to 5.7 s, the old 5.5 s flash, `sheet-close-before-bolt.png`).
- I looked at every frame of the sheets: no jump, no hop, no flat flash in the after sequences. A good single frame:
  `after-s7/after-s7-021-5.250.png` (on the great wave's face, rain leaning), `close-after-bolt-s7/close-after-bolt-s7-004-4.700.png`.
- Note: held pictures past 7.6 s show the fire lit early (the settlers' walk runs in real time from `ashore()`); in real
  playback it catches later, as before.

**Cost.** The film's own work per frame is small (`__lc.costs()`, life + drawing, seed 7, real time): median 2.5 to
5.6 ms through the storm, the same as the old film measured the same way in the same session (`dist-before`): spikes of
20 to 50 ms around 4 to 6.5 s are in both, in the drawing, not in life, so not from this film's pieces (all of which are
airborne: their moves cost no grounding redraw). Frames under 16 ms is therefore NOT met at the p95 by either build; see
Asks.

**Tests run.** `vitest --project unit src/life/lights/opening src/life/lights/landfall src/app/lights.test.ts
tools/free-graph.test.ts` 63 pass (new `surge.test.ts`: smooth place and speed, the wave astern then under her then
broken at the edge, white water up and back, the swells; `course.test.ts` clock tests rewritten for the bolts, the
thunder, set down then mast; `film.test.ts` now 2 elements). `src/app/ready/scene.test.ts` passes. eslint clean on
`src/life/lights/opening`, typecheck clean, Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.
`src/ui/lights/lights.e2e.test.ts` fails 2 of 2 at its goal-line/count assertions after the first house; it fails the
same on the old film (run against `75bed4cd`'s opening files), so it is not this change.

**Prepared scene.** `?empire=new&ready=opening` (its line updated) plays it; `&openingAt=<s>` holds any moment.

**Not done.**
- Rain "in sheets": the rain leans now, but sheets (bands of heavier rain sweeping across) need `src/render/precip.ts`.
- Frames under 16 ms at p95 (above: the spikes were there before).
- The landing's pile and strewn things still appear at the swap (8.4 s), now while the white water is drawing back
  over them, which hides most of it.

**Asks.**
- Render owner: the drawing spikes during the storm (both builds) when the view moves over the island toward the strand;
  and, if wanted, sheets of rain in `precip.ts` (a moving density band the film could tell).
- Whoever owns `lights.e2e.test.ts`: its goal-line/count checks after the first house fail on `lights/main` as is.
- Warm-light slot 0 is borrowed by the bolts before the fire is lit (the storm runs after the firepool, order 42 > 38);
  if the fire ever lights during the storm, the bolt would win for its few frames.
