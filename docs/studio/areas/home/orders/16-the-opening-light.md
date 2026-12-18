# Home 16 The opening, light enough for any laptop      (core)
Branch: `studio/home/16-light`   Worktree: `prague/.context/wt-studio-home16`   From: lights/main (latest)   Port 5391.
Model: Opus. About 150 turns; commit after each unit, no attribution lines.

## Derek, 2026-12-18 (his words)
"That crashed my friend's computer, it's so bad. The intro is insanely slow."

## The work
The opening (Homes 13–15: the storm sea in the Empire-only shader path `src/render/shaders/storm.ts`, `src/render/sea-storm.ts`,
the chase eye `src/life/lights/opening/chase.ts`, the float `opening/voyage.ts`, rain, lightning) must run on an ordinary
laptop without stalling or crashing, and look the same.
1. Measure the film on the built game (`?empire=new&seed=7`, the first 16 s) at ×1 and ×2 (a Retina laptop): frame times,
   JS and GPU per frame (`tools/empire-speed.mjs`, `tools/profile-frames.mjs`), memory peak (`tools/page-memory.mjs`), shader
   compile time, and with a low-memory cap (`tools/low-memory.mjs`). Also with the GPU throttled if Chrome allows.
2. Find and fix the causes: shader cost per pixel (storm sea, rain, foam at ×2), world building under the film (does the
   game build the whole home and far world while the film plays? defer what the film does not show), the perspective eye's
   targets, memory spikes. Make it degrade gracefully: on a slow device (frames over 33 ms for a second) drop to cheaper
   foam/rain and lower resolution for the film.
3. Goal: the film holds 30+ fps on a 2x laptop screen with integrated graphics-class cost (measure GPU ms), never a frame
   over 100 ms, page memory under 900 MB, no crash at a 256 MB heap cap.
Free build unchanged (`node tools/digest.mjs | grep -v '^empire\.' | shasum` → `78d81893…`), `tools/free-graph.test.ts`
passes; the look unchanged (before/after full-size frames at 2.5 s, 5.3 s, 7 s). Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Read `docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, Home 14 and 15's Results.
Write the Result: numbers before/after, causes and fixes, what is left.
