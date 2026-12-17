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
