# Platform 33 Crystal smooth: hill-climb the frame      (core, the top priority of the wave)
Rules: `docs/studio/WAVE-2026-12-22.md`. Port 5433.

## Derek, 2026-12-22
"Continue to hillclimb on performance finding redraws, optimizations. Quadtree was good; find more classical algos that
can help me render the game faster. I know for a fact it can be faster, the graphics aren't even that crazy. It needs to
be like crystal smooth, high performance. Go deep on this one, this is a massive priority."

## Measure first, on the real card
`docs/performance/` (README, PLAN, 04-research, 05-quadtree-tiles, slices/) is good work, but its numbers come from a VM
drawing in software. Take a fresh baseline here, on the M5's graphics card. Derek plays at 2560×1440, 1x, 60 Hz or more.
Extend `tools/frame-stutter.mjs` / `tools/empire-speed.mjs` rather than writing new tools: for each scene report frame
median, p95, p99 and worst, frames over 16.7 and 25 ms, JS ms by system, GPU ms by pass (timer queries), draw calls,
triangles, uploads and garbage a frame. One scene's run under a minute; repeat a run before believing a difference
under 5%.

Scenes: harbour-full still; harbour-full panning and zooming end to end; building (20 edits); sailing at full speed home →
open sea → a region; turning the view at the helm; grey-patrol (a full fight); kraken; iron-city; storm; survey flying;
the map opened. Also with CPU throttled ×4, and at 2x scale.

## The loop
Take the scene furthest from the goal → profile → name the biggest cost → fix its cause → measure → keep only if it wins
and the picture is the same (compare images; near view pixel-identical unless you can say why not) → one line in
`docs/performance/03-iterations.md` with before/after → again. Losing attempts are written down too. Stop when every
scene meets the goal, or when three rounds in a row win under 3%.

**Goal, 2560×1440 at 1x:** median JS under 4 ms and GPU under 5 ms, p99 frame under 16.7 ms, nothing over 25 ms after the
first 3 s; harbour-full still: near-zero work. Graphics memory no higher than now.

## Leads, to be proved or dropped by the profile
- **Draw nothing twice.** Keep the still scene's colour/depth/normal targets while the camera is still and draw only
  movers over them; dirty rectangles for edits; passes (shadow, grounding, ink, mist, water) skipped or run at a lower
  rate or resolution when their inputs have not changed. Find every texture, canvas or DOM repaint with no change.
- **Visibility.** A BVH or the quadtree for frustum culling of everything (life, ships, labels too); horizon culling
  from the terrain's heights; occlusion for wonders and mountains; front-to-back order or a depth prepass if overdraw
  shows it.
- **Less geometry.** Greedy meshing of coplanar faces; hidden faces between blocks; LOD chains for ships, trees, wonders
  by screen-space error with hysteresis; impostors for far trees and buildings; ink lines simplified per zoom.
- **Fewer calls.** Instancing, `WEBGL_multi_draw`, state sorting, texture arrays, uniform buffers.
- **CPU.** Spatial hash for neighbours; fixed-step simulation with interpolation; far systems at low rates, staggered;
  typed arrays, pools, no garbage per frame (the page still makes 6–8 MB a frame: find it); no layout reads in frames.
- **Shaders.** Cost per pixel of each full-screen pass; half-resolution mist/water noise with a careful upsample; baked
  noise; precompile before first use so no hitch at a first storm or fight.
- **Last resort:** dynamic resolution that holds the frame rate on weak machines, off on Derek's.

Prefer the few causes that matter over many small tricks. Commit each win alone, so any one can be taken back. After
about six kept wins, or when a stage is solid, send the director a message so it can be merged and played, then go on.
