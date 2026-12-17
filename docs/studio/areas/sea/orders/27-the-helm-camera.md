# Sea 27 The helm camera: a clean entry, plain mouse-look, her ship higher      (core)
Branch: `studio/sea/27-camera`   Worktree: `prague/.context/wt-studio-sea27`   From: lights/main (latest)   Port 5394.
Model: Opus 5.5. No hard turn cap; high quality bar; commit as you go. Beside you: Fighting 19 (the impact reticle,
hits, command passing to the next ship: it keeps out of the camera; it will call the helm camera's own way of moving to
a ship) and Fighting 18 (the kraken), Platform 25 (garbage). Never touch their worktrees; the helm files
(`src/empire/jobs/helm.ts`, `input.ts`, `glide.ts`, `frame.ts`, `src/life/lights/sea/start.ts`) are shared: keep your edits
to the camera and look, and say them.

## Derek, 2026-12-16 (his words)
"[Taking the helm] is super unsmooth. It has a white flash, and then you spawn in, it turns in a weird direction. I want it
to be like fly mode, where it's super natural to take control of a ship, really intuitive, a really clean insertion. Right
now it's not like that at all." And: "I don't really love this new movement. I don't like that there's a dead zone. Your
view should always be locked to the cursor no matter where you're at. Bring it back to that first principle: whatever you
look at should be your cursor movement. There should not be a dead zone." And: "Have the boat be higher on my screen, it's a
bit too low."

## What the player gets
1. **Taking the helm like fly mode** (`src/ui/fly.ts`'s entry is the model: one continuous move, no cut): from wherever
   the builder's camera is, the view glides down and round in one smooth eased move to behind and above her ship, facing
   her heading (the way she points, never a sudden turn the other way), and hands over to the helm view on the last frame
   with no jump. No white flash, no fade, no snap. Leaving (S or Esc) glides back up to the builder's view the same way.
   The same move when command passes to another ship (Fighting 19 calls it) and from the Fleet tab's "Take the helm".
   Platform 24 kept the stream centre on the view during glides: keep that.
2. **Plain mouse-look, no dead zone** (undo Fighting 17's box): the pointer is locked at the helm as before, every mouse
   movement turns the view at once, anywhere; the aim (Fighting 19's reticle) lands where the view points, clamped to her
   guns' reach. Esc frees the mouse as before. Keep the T target and the crosshair at the screen's aim point.
3. **Her ship higher on screen**: frame the helm view so her ship sits around the lower third (not at the bottom edge),
   with more sea ahead visible; check the keys line, the mini-map and the cards do not cover her.
4. The camera never moves by itself (the rule of `little-city-empire-camera-on-my-pov`): only the entry/exit glides and
   the player's mouse move it.

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Scenes: `ready=helm-chart` and `ready=voyage`
open as before; a new `ready=helm-entry` (builder's view, her ship at the pier, about to take the helm). A frame sequence
(12–20 frames over the ~1 s entry) and the exit, from the built game at 1440 × 900, in `.context/sea-27/`; look at every
frame for a jump, a flash or a wrong turn. Frames during the glide under 25 ms after the first entry (`tools/switch-speed.mjs`).
Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the
Result.
