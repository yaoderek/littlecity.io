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
