# Platform 28 Sailing playable again: find what made it worse, fix it      (core, top priority)
Branch: `studio/platform/28-sailing`   Worktree: `prague/.context/wt-studio-platform28`   From: lights/main (latest)   Port 5393.
Model: Opus 5.5. No turn cap. Commit after each unit, no attribution lines.

## Derek, 2026-12-17 (his words)
"Performance is starting to really struggle, especially when sailing around: it's almost unplayable. The jitter and the
lag, and the redraw. I don't know what's going on with the redraw, but really take a look at it and make sure it's
playable. Every movement is so jittery, there's lag in any direction. I can barely even turn my mouse around."

## Why it got worse
Sailing was smooth enough after Platforms 23–25 (`91f9414f`, Platform 25 merged). Since then a lot of per-frame content
merged into the helm: Sea 26 (the helm mini-map painted 4×/s from the world map), Sea 27 (mouse-look; the hover glow
"redrawn when she moves on screen"), Fighting 18/19 (kraken, hit pieces), Sea 29 (equipment), Look 02 (every ship's
sails billowing every frame), Sea 30 (`render/sea-wild.ts`, surface shader rough seas, storms), World 12 (harbour),
World 13/13b (Iron City, ironclads), Look 03 (creatures), Home 14 (`render/sea-storm.ts`, `shaders/storm.ts`, a
`SEA_FLOAT` define on the movers material: every floating thing displaced in the vertex shader?), Platform 27, Sea 31.
"The redraw" suggests something repainting or re-uploading each frame: the mini-map, the glow overlay, the map, a pool,
a material recompiling (`needsUpdate` each frame), or a shader define toggled per frame.

## The work
1. **Bisect, measured.** Build lights/main at `91f9414f` (Platform 25) and at the merges since (list them with
   `git log --first-parent --oneline 91f9414f..HEAD | grep Merge`) into `.context/dist-*` (`vite build --minify false`),
   and measure the same sail with `tools/empire-speed.mjs --sail/--fast` and mouse-look turning (add a `--turn` that
   sweeps the eye's yaw with the mouse while sailing, since Derek "can barely turn the mouse") at ×1 (Derek's screen is
   1440p at 1x on an M5). Find which merges made it worse and by how much (JS per frame, GPU per frame, frames over 25/50,
   draw calls, uploads, shader compiles). Run builds back to back; the Mac is shared: run each twice.
2. **Fix each cause at its root**, keeping the look: no per-frame material recompiles, no per-frame canvas/texture
   repaints beyond what changed, the mini-map painted cheaply (or a few times a second off the frame's critical path),
   the glow overlay only on hover in the builder's view, sea life and billows cheap (instanced, near only), the storm and
   rough-sea shader paths off when no storm/rough water is near, `SEA_FLOAT` only where it matters.
3. **Goal**: sailing and turning the view at the helm at full speed across home → open sea → a region with towers and
   patrols: median 16.7 ms, frames over 25 ms under 2%, none over 50 ms after the first 3 s, at ×1; mouse-look feels
   immediate (no frame where the view lags the mouse).
4. Then whatever the profile shows next (Platform 27's leftovers: district building on arrival, `see`, first-use buffer
   setup, GC).

## Hard requirements
Free build unchanged (`78d81893…`), its speed not worse; `tools/free-graph.test.ts` passes. Nothing looks different
(before/after full-size pictures at the helm in three regions and in a storm, in `.context/platform-28/`, opened). Platform
26 is deleting cut code beside you (`wt-studio-platform26`): keep off it. Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Read `docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, Platforms 17–27's Results.
Write the Result: the bisect table, each cause and fix, numbers before/after, what is left.
