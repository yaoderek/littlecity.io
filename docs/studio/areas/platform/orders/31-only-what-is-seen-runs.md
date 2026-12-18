# Platform 31 Only what is seen runs; the far world drawn like a map's tiles      (core, top priority)
Branch: `studio/platform/31-minimum`   Worktree: `prague/.context/wt-studio-platform31`   From: lights/main (latest)   Port 5393.
Model: Opus. No turn cap; commit after each unit, no attribution lines.

## Derek, 2026-12-18 (his words)
"Get a fix going and find things that are constantly running. It should literally be a common-sense minimum of the things
that should run. Monitor all processes. And you should be doing partial rendering like Google Maps in the global view so
I never have frame stutter. This is unacceptable."

## 1. The inventory: everything that runs every frame
Build a tool (`tools/frame-census.mjs`) that, on the built game, lists **everything that runs each frame** with its cost
and count: every life system (`src/life/**/*.system.ts`) and whether it did work, every rules tick, every render pass and
render target drawn, every texture/buffer upload, every material compile, every canvas/2D repaint, every DOM write in the
HUD, every timer/interval and rAF callback, every worker message. Run it in four states: idle at home, building at home,
sailing at the helm, the map zoomed out, and fly mode. Put the tables in the Result.

## 2. The rule: the common-sense minimum
For each state, everything that does not change what is on screen **this frame** or what the player is about to need does
not run: systems for things off screen or far away sleep (not tick at a low rate: stop); HUD text/DOM is written only on
change; canvases repaint only on change; nothing uploads unless it changed; rules ticks run at their needed rate, not per
frame; timers are cleared when their view is gone; passes not visible are skipped (mist, ink, storm, sea-wild, map, chart,
glow, minimap when not shown). Fix each at its root; keep the look identical. Re-run the census after: the counts must
show the minimum.

## 3. The global view drawn like Google Maps tiles
When the view is zoomed out (the builder's view high, the survey/fly view high, the map), the world beyond the near area is
drawn from **pre-rendered tiles** at levels of detail, not geometry: the world is cut into a quadtree of tiles; each tile at
each level is rendered once (offscreen, the game's own look from above, or the map painter's) and cached as a texture; the
view draws only the tiles in view at the level matching the zoom, coarser far away, sharper near; tiles refresh only where
the world changed (an edit, a light, the mist); building them is spread over frames and off the critical path; the near
area keeps full 3D. Swaps between levels and between tiles and 3D blend without popping. Goal: zooming and panning the
global view never stutter (no frame over 25 ms), whatever is on the chart.

## Goals and checks
At home, sailing, the map and fly mode, at ×1 and ×2: median 16.7 ms, no frame over 33 ms after the first 3 s, JS per frame
under 6 ms, the census showing only what is needed. Free build unchanged (`node tools/digest.mjs | grep -v '^empire\.' |
shasum` → `78d81893…`), `tools/free-graph.test.ts` passes; nothing looks different up close (before/after full-size frames);
the far view may soften slightly in the tiles. Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`.
Home 16 (the opening's speed) runs beside you in `wt-studio-home16`: keep out of `src/life/lights/opening` and its shaders.
Read `docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3 and the Results of Platform 17–29 first (what was already cut).
Write the Result: the census before/after per state, each cut, the tiles' design and numbers, what is left.

## Addendum from Derek (2026-12-18), for this order or its follow-up
"Google Maps pre-processes geometries for each zoom level using line-simplification algorithms like Ramer-Douglas-Peucker,
[and does] client-side vector rendering (WebGL)." So the tiles of §3 should be **vector tiles**, not only images: for each
level of detail, pre-process the world's shapes once (coastlines and terrain contours simplified with RDP to that level's
tolerance; terrain meshes and structure silhouettes decimated: fewer vertices the further out; merged per tile into one
buffer), cache them per tile, and draw them with WebGL; only the tiles in view at the level for the zoom, finer near,
coarser far, rebuilt only where the world changed. Image tiles are fine for the farthest levels.
