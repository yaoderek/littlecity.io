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

## Addendum 2 from Derek (2026-12-18): his performance notes, the plan and the measures
His notes are `docs/studio/areas/platform/derek-perf-notes-2026-12-18.md` (lights/main; a copy in this workspace as
`derek-perf-notes.md`). The census, the minimum-running rule and the vector tiles above stay; his milestones are the plan
and his targets the measures, and the Result reports against them.
- **First priority**: the player can move the camera or place a house while the rest of the archipelago loads. Two
  milestones measured apart: **world visible** (recognisable terrain drawn) and **first responsive action** (steering
  in survey mode; a valid house placed and seen in build mode). `performance.mark/measure` round module loading, world
  generation, mesh construction, shader setup, buffer uploads, first terrain and first input; main-thread tasks over 50 ms.
- **Baseline** (his, seed 7 survey, dev build, M4 Max headless, 1280 × 793): cold first draw 3.32 s, loader 3.72 s,
  longest task 570 ms; repeat visit first draw 1.55 s, loader 1.99 s, tasks 459/575/377 ms; 4× throttled 4.67/6.22 s,
  longest 1,957 ms; 591 JS resources, 2.19 MB transferred, 5.50 MB decoded.
- **Targets**: desktop visible < 1 s, input < 2 s, 60 fps; recent phones 1.5 / 3 s, 60 fps aimed; older phones 2 / 4 s, 30 fps.
- **M1, startup**: marks; compare module graphs; dynamic-import optional systems (raids, rare events, advanced ships,
  cinematics, dev tools); fewer than 50 critical JS requests and under 1 MB initial compressed JS (experimental, kept if
  time to interaction improves); init loops split into jobs that yield to input; a 2–4 ms background budget a frame.
- **M2, stream in the player's order**: survey: ocean, silhouettes, landmarks, light first, flight controls as soon as the
  overview is usable; normal Empire: the home island first; nearby islands toward the direction of travel; distant ones
  simplified, refined as they grow on screen, the old mesh kept until the new is ready. Generation to workers (reuse the
  world-map worker; typed arrays transferred; deterministic per seed and region). Detail by screen size, with hysteresis.
- **M3, WebGL and quality**: essential shaders first, KHR_parallel_shader_compile before any program status or log;
  uploads spread; quality profiles (Ultra; High DPR ≤ 1.5; Balanced ≤ 1.25; Performance 1.0 at 30 fps) by sustained frame
  time, text and controls kept sharp.
- **M4, repeat visits**: an IndexedDB cache of deterministic terrain, nav and simplified meshes where faster than
  making them again, apart from saves, bounded and safe to lose.

## Result

Branch `yaoderek/empire-visible-only-perf` (this Conductor workspace; from `studio/platform/31-minimum` at cb79b8cf, whose
WIP census hooks in `main.ts` and `life/runtime.ts` were kept: they do nothing unless the census tool sets
`__lcCensus`). Commits 2df18ac0 … ebcb8747, then this Result. Nothing pushed or deployed. Free digest `78d81893…` after
every commit; `tools/free-graph.test.ts` and `src/app/free-entry.test.ts` pass.

### 1. The census (`tools/frame-census.mjs`)
On the built game (`vite build --minify false`), through `tools/turn.sh gpu`, 1440 × 900, ×1 (`--dpr 2` for ×2),
quality 0. Each frame: main.ts's parts (rules, sea, towns, ships, life, render, ui …), every life system (awake = over
0.02 ms), every draw call by render target, uploads by where they came from (bytes actually sent: the old `--gl` count
read a whole array for every row three sends), shader compiles, GL calls that waited for the card, 2D canvas paints by
canvas, DOM changes by class, DOM writes that changed nothing (hidden, className, setAttribute, textContent, classList)
by caller, class changes, timers/intervals/rAF callbacks by where they were set, worker messages; the card's time a
frame (timer queries, unreliable on this shared card: read the frame gaps), the view's draw calls, triangles and
vertices drawn by pool. States: `home` (dock-fleet, idle), `build` (a house a second round her fire), `helm`
(open-sea, sailing 400 ahead), `map` (M, the wheel out to the whole chart), `far` (the builder's view zoomed out to
about 0.43), `farpan` (the same, panned across), `sweep` (the wheel out 20 and in), `fly` (the survey, W held).
`--profile` saves each window's CPU profile, `--passes` each pass's time on the card, `--shots` a picture.
Full tables: `.context/platform-31/final-{before,a6}-{1,2}.md`.

### 2. Before → after (6 s windows from 6 s after the loader, so the start's work is in them; load average 7–13)
| state | frames over 25 ms | JS a frame median / p95 (ms) | draws a frame |
|---|---|---|---|
| home, idle | 5 → **0** | 4.6 / 19.2 → **3.9 / 7.2** | 46 → 39 |
| building, a house a second | 23 → 17 | 6.0 / 27.1 → 4.1 / 23.1 | 88 → 85 |
| helm, sailing | 87 → **5** | 20.3 / 43.2 → **4.9 / 14.4** | 262 → **89** |
| map held, whole chart | 0 → 0 | 3.9 / 5.7 → 3.2 / 4.3 | 0 → 0 |
| zoomed out 0.43, held | 1 → 2 | 6.7 / 12.3 → 4.8 / 10.1 | 91 → 92 |
| zoomed out, panning | 39 → **10** | 16.2 / 30.9 → **4.1** / 23.5 | 128 → 67 |
| wheel out to the map and in | 75 → **23** | 16.1 / 42.0 → **4.7** / 21.9 | 34 → 30 |
| fly (survey, W held) | 10 → 6 | 13.9 / 23.2 → 11.1 / 20.2 | 339 → **102** |
| ×2 home | 75 → 54 (card-bound) | 14.4 / 31.6 → **4.3 / 5.5** | 59 → 39 |
| ×2 helm | 89 → **9** | 20.1 / 48.4 → 7.0 / 18.4 | 251 → 90 |
| ×2 fly | 6 → 5 | 12.1 / 20.3 → 11.7 / 19.9 | 350 → 101 |

(The fly and helm rows were read before 03cdd554, while the coarse tiles drew nothing at an eye; read again after: fly
10 → 15 over 25 ms, JS 11.3 → 11.2 ms median, draws 348 → 100, the card 13.3 → 8.2 ms; helm 9 → 2 over 25, draws 187 → 90.)

The start, 40 s from the loader at home: frames carrying background work for about **26 s → 2 s** (the far districts,
§3). Long tasks after the loader (`empire-speed`): dock-fleet 171, 71, 63, 58, 57 ms → **one, 141 ms**; the survey 99, 98,
80, 59, 57 → 61, 59. Uploads at home: 512 KB a frame (the slot table) → 9–24 KB. DOM writes that changed nothing: 17 a
frame → none.

### 3. The cuts (each at its root, the look kept)
1. **The far world worked out only where it can be seen** (`src/app/seeable.ts`, `DressFocus.wanted` in
   `src/resolve/districts.ts`). After the start every far district's shape was worked out in the background, nearest
   first, 11–40 ms a frame for about 26 s of every session (a rule's step can be 100 ms). Now a district beyond
   SHAPE_NEAR is worked out once land within 64 columns of it has been seen or lit, it holds a wonder (seen through the
   cloud), or there is no mist (the survey); what lies under unexplored cloud waits until she comes near. The picture at
   the helm and zoomed out is the same (`helm-before-after-diff.png`: only waves and sparkles differ).
2. **Zoomed out, the builder's view draws the world from its tiles** (`TILE_ZOOM` 0.8 in `src/render/index.ts`,
   `view.tiled()`): no chunk is brought in in full for it, no district dressed or let go (`DressFocus.hold`), life not
   synced again as it pans; those full already stay; zooming back in brings them in. Panning zoomed out went from
   streaming, dressing, life syncs and the rules' look every few frames to none of it.
3. **The slot table** (`src/render/slots.ts`): a matrix set again unchanged is no move (most things hold still most
   frames, and every one marked the grounding picture stale), and only the changed spans go to the card (three's update
   ranges, a span a row, waiting for the upload; the whole table when new or most rows changed): 512 KB a frame → 9–24 KB.
4. **The scenes' matrices** (`src/render/still-scene.ts`): each render call worked out every pool's world matrix again
   (thousands of pools, shown or veiled, several passes): 0.8–1.4 ms a frame → about 0.1.
5. **DOM written only on change**: the sea's tags and marks, the dock's hover, the count, the towns' bubble, the
   mortar's word, the pencil's picture, the finds' pins and chain, the gun's tag (`data-stand`), the helm chart's
   transform, the trade cards' class (classList.add/remove write even when nothing changes). The empty helm horizon is
   no longer cleared every frame.
6. **The grounding picture at an eye** follows chunks coming in every fourth frame, as it follows moving things (fly
   mode's ground pass on the card about 2.4 ms a frame → 1.0).
7. **Vector tiles for the far world at an eye** (§4).

tried and undone: a 7 ms frame-work share for the Empire (`FRAME_WORK_MS`, 12): the same work spread thinner meant more
frames carrying forced work (the shares run whole every third frame): worse in every moving state.

### 4. The tiles (Derek's addendum)
`src/render/tiles.ts` (pure, `tiles.test.ts`), wired in `src/render/index.ts` (`chooseTiles`, `buildTile`).
- **Levels**: level 1 is the stream's silhouettes (a chunk's land as merged rectangles, pieces as boxes, pooled 4 × 4
  chunks = 64 columns). Over it a quadtree of two coarser levels, 128 columns (blocks of 2) and 256 (blocks of 4).
- **Made once a tile**: heights decimated (a block as high as its highest column, of that column's ground); each terrace
  level's outline traced on the block grid (every loop with the land on its left; holes found by signed area and
  containment; touching corners kept apart), simplified with **Ramer-Douglas-Peucker** (1.2 and 2.5 columns), tops
  triangulated with their holes, the cliff under each run one quad, the sea one sheet a tile, the world's edge where it
  runs through; the pieces decimated the same way, each block's tallest one box, runs alike merged. One pool a tile.
- **Drawn**: at an eye (the helm, fly mode) each part of the world at the coarsest level its distance allows (128 from
  260 columns, 256 from 520; back finer only 10% nearer, no flicker), the finer pools under a coarse tile kept out of
  sight. Built in the frame's spare time (4 ms share), nearest first; built again only when a chunk's silhouette under it
  changed (its hash from the chunks' silhouette hashes); a tile not ready leaves its finer pools drawing. In the
  builder's view none is used: a column is 5 to 15 pixels there, and the map's painting (the image level) takes over
  below zoom 0.25.
- **Numbers** (after 03cdd554, which fixed the first wiring: tiles and far pools made at an eye wore the builder's
  materials and drew nothing, so the far chart was empty seen from high; the earlier numbers here were read off that):
  fly (survey, 6 s): draw calls a frame 348 → **100**, the card's time a frame median 13.3 → **8.2 ms**, far vertices
  drawn 1.75 M → 0.96 M (silhouettes 0.56 M, tiles 0.40 M), pools drawn 360 → 207; helm: draws 187 → 90. The whole
  world's coarse tiles hold 0.7 M vertices; a round island's 256 tile is under a quarter of its silhouettes (test).
  Pictures: `survey-silhouettes-left-tiles-right.png` (the whole chart from the survey's height; the light differs
  with the hour), `fly-silhouettes-above-tiles-below.png`.

### 4b. Against Derek's targets (his notes, Addendum 2)
`tools/startup.mjs` on the minified build (`vite build`), 1280 × 793 as his baseline, local server (no network: his
cold numbers include it), two runs each, base = this branch before 03cdd554 → after. **Visible** = the first WebGL draw;
**responsive** = the eye steers on W in the survey / a valid house placed and the next frame drawn in build mode.
| | visible cold | responsive cold | visible repeat | responsive repeat | longest tasks before responsive (cold) |
|---|---|---|---|---|---|
| survey | 2.27, 2.24 → **1.89, 1.86 s** | 2.80, 2.91 → **2.28, 2.31 s** | 1.62, 1.71 → **1.34, 1.37 s** | 2.06, 2.15 → **1.86, 1.90 s** | 719, 559, 531 → 695, 481, 302 ms |
| Empire opening | 2.40, 2.41 → **1.92, 1.89 s** | 2.79, 2.76 → **2.35, 2.25 s** | 2.28, 1.78 → **1.42, 1.53 s** | 2.70, 2.24 → **1.81, 2.01 s** | 747, 736, 554 → 692, 442, 368 ms |
| Free (reference) | 0.29 → 0.30–0.33 s | 0.34 → 0.34–0.39 s | 0.26 → 0.26 s | 0.32 → 0.32 s | 135, 62 → 133–150, 62 ms |

Desktop target: visible < 1 s, input < 2 s, 60 fps. **Input under 2 s holds on a repeat visit (1.8–2.0 s); cold it is
2.25–2.3 s; visible is 1.4–1.9 s, not under 1 s.** 60 fps: met at home, the map, the helm (5 frames over 25 ms in 6 s)
and zoomed out held; not at all times panning zoomed out, sweeping the wheel, building or in fly mode (§2). The phone
targets were not measured (no device here; `--throttle 4` is in the tool as his stress test).

Where the start's time goes now (marks, cold): the page and its modules 0.25 s (241 JS files, 4.4 MB, 1.55 MB gzip
before the first draw), **the near sea made (`generateEmpireWorldSoon` → `nearWorld`: the islands 290 ms, the survivor
towns planned 320 ms) about 1.0 s, one task of 690–720 ms** (on a repeat visit the kept copy, 0.5 s), the game made
and its first frame 0.55–0.65 s (the districts' first resolve 106 ms, the harbour's berths over the whole chart 175 ms
in life's first sync, the first programs waited for 130 ms), the loader 0.35 s after.

What was done for it (M1–M3):
- **Marks** `lc:main`, `lc:empire-code`, `lc:world`, `lc:view`, `lc:first-frame`, `lc:loader` (main.ts), and the tool,
  which also counts the JS fetched before the first draw (files, bytes, gzip), the long tasks, the shaders compiled and
  the time in GL program and upload calls before the first draw.
- **M2, the home island first**: an Empire under its mist draws the silhouettes within 160 columns at once and the
  rest of the chart after the first frame, nearest first, in spare time (uploads before the first draw 56 → 30 MB); a
  big world's first frame shows its land as silhouettes and brings the chunks round the view in over the next frames
  (the old mesh kept until the new is whole), not all at once in the first frame: the game's view to its first frame
  about 1.0 → 0.65 s. The pictures of the opening's first second are the same (`opening-first-and-settled.png`).
- **M2, distant islands simplified, refined as they come near, with hysteresis**: the vector tiles (§4).
- **M3**: the first frame's shaders were already handed to the driver at the view's making (Platform 17); fly mode's
  in the background.
- **M1, the request count**: tried grouping the Empire's modules into two files (`manualChunks` on `isEmpireFile`):
  the Free game then loaded the Empire's file (rollup moved shared modules into it). Undone; it needs the groups cut
  on the content files alone, with a check that Free's first load is unchanged.

Next, in order of what they would buy (none started):
1. **The near sea made in a worker** (M2; the chart's geography already is, `geography/soon.ts`): the 0.7 s task off the
   main thread; with the content modules fetched and the shaders compiling meanwhile, visible cold near 1.2 s.
2. **The survivor towns planned after the first frame** (320 ms of it): their islands are reserved before; the towns
   themselves could follow (World's code, and "a world once made is made the same" holds the order of making).
3. **Life's first sync** without the harbour's berths over the whole chart (175 ms; `src/life/ships/visit.ts`, Free's
   code: only for districts dressed).
4. **The edit as one task** (60 ms, §What is left 1) and **the request count** (M1, as above).
5. **Quality profiles by sustained frame time** (M3: the governor exists, `src/render/quality.ts`; DPR caps per profile)
   and the IndexedDB cache beyond the near sea (M4).

### 4c. Derek, 2026-12-18 evening: "the request count can be cut… why are there freezes… go fix them"
Done (commits 52cc0850, 41d53cae, 25a461d1), measured with `tools/startup.mjs` on the minified build, the quiet run:
| | before 4c | after |
|---|---|---|
| JS files before the first frame, Empire | 241 | **70** (the Empire's content was a file each; now `content-all.ts` × 3) |
| JS files before the first frame, Free | 127 | **39** (the same code: fewer lazy entries split it) |
| longest tasks before responsive, opening cold | 692, 442, 368 ms (all 1.9 s) | **430, 426, 224 ms (all 1.2 s)** |
| survey cold: visible / responsive | 1.89 / 2.28 s | **1.83 / 2.36 s** (the near sea now off the thread: no 700 ms freeze) |
| survey repeat | 1.34 / 1.86 s | **1.27 / 1.77 s** |
| opening cold | 1.92 / 2.35 s | **1.78 / 2.18 s** |
| opening repeat | 1.42 / 1.81 s | **1.18 / 1.55 s** |
| an edit (a house placed), one task | about 60 ms | **about 36–44 ms** |
- The near sea is made in a worker (`src/app/near.worker.ts`, `near-soon.ts`), begun the moment the Empire's code is
  here (`startLights`, before the language loads); `tools/near-same.mjs` checks on the built game that the worker's world
  is the page's own (seeds 7, 12, 99: the same).
- The mist's first field made round what is seen (130 ms → a few; `mist-fast.test.ts`: the same bytes); berths found
  from the quay's own columns (180 ms → a few; the same berths); the harbour finds none while nothing calls or sails.
- After an edit life follows over the next frames (`editLife`), not in the click.
Left in the start's longest task: the trader's route (`startTowns` → `makeRoute`, 80–120 ms, Towns' code), the chart laid
on the main thread after the worker (`onChart`, stamping the wonders, 90–145 ms), the first districts' shapes (150 ms), the
first frame's programs waited for (115 ms). In an edit: the rules' `see` (10–15 ms), the district resolved (5) and the
partition checked (8).

### 4d. The director's revert (2026-12-18 night): the regression, its cause and fix, after merging lights/main
lights/main (Home 17, Sea 33, World 15: home at the chart's block (1,1)) merged in at 49381cd1, before the revert (merging
the revert would have taken this branch's work out). Commit b7b4f413.
- **The regression**: in `ready=harbour-full` every house and tree was a block, for good. **Cause**: the scene's builder
  zoom is 0.75 and the "drawn from the tiles" zoom was below 0.8: no chunk was ever brought in in full there, and the first
  frame no longer snapped its near chunks in. **Fix**: the builder's view uses the tiles for what comes into view only
  zoomed out past **0.5** and only **while it pans** (once it holds still for 0.35 s the near area streams in as ever); the
  first frame snaps its near chunks in as before (the "first look as silhouettes" change is undone); a near chunk whose
  silhouette is still waiting has it drawn at once, so no hole shows while one comes in.
- **The survey** (pictures): the coarse tiles began at 260 columns from the eye, so from the survey's height most of the
  chart was coarse: towns flattened, wonders boxed, coasts blockier. Now they begin at 600 and 900 columns, never cover a
  chunk holding a wonder or any big piece (BIG cells), and a tile's piece box is as tall as the tallest piece in it.
- Home's move: nothing in the tiles or the start assumes where home is (distances are from the eye, the view's centre or
  the light field; the near sea's worker makes the very world the page makes: `near-same.mjs`, seeds 7, 12, 99, after
  the merge: the same).
- **Pictures** (full size, `.context/platform-31/merge-*`, lights/main above or left, this branch below or right; opened):
  harbour-full at 20 s (the same houses and trees; only people and gulls differ), harbour-full at 2.5 s and 5 s (the same),
  home at the start (the same), the town at its closest zoom 14 (the same), the survey (the same islands, wonders and
  towns).
- **Against Derek's targets**, lights/main → this branch, minified, 1280 × 793, two runs each (visible = first draw /
  responsive = steered or a house placed and drawn):

| | lights/main | this branch |
|---|---|---|
| survey cold | 2.39, 2.37 / 2.90, 2.93 s | **2.11, 2.06 / 2.53, 2.52 s** |
| survey repeat | 1.75, 1.82 / 2.19, 2.24 s | **1.59, 1.58 / 1.98, 2.08 s** |
| opening cold | 2.42, 2.49 / 2.80, 2.86 s | **2.00, 2.03 / 2.37, 2.38 s** |
| opening repeat | 1.93, 1.99 / 2.33, 2.39 s | **1.52, 1.56 / 1.83, 1.91 s** |
| long tasks before responsive, opening cold | 735, 697, 633 ms (2.4 s in all) | **635–649, 616–619, 208–213 ms (1.5 s)** |
| JS files before the first draw, Empire / Free | 241 / 128 | **70–72 / 39** |
| Free cold visible / responsive | 0.27 / 0.32 s | 0.22 / 0.27 s |

  Desktop target (visible < 1 s, input < 2 s): input under 2 s on a repeat visit at the opening (1.83–1.91 s), just over
  in the survey (1.98–2.08); cold 2.4–2.5 s; visible 1.5–2.1 s. Not met cold.
- **Frames** (census, 6 s from 8 s after the loader, lights/main → this branch): home JS median/p95 4.1/6.0 → 3.7/4.8 ms,
  uploads 684 → 73 KB a frame; helm 5.0/12.5 → 4.2/11.0, draws 182 → 160; zoomed out panning 18 → 5 frames over 25 ms, JS
  median 14.5 → 3.6 ms; fly 7 → 4 over 25, draws 314 → 169, the card 14.8 → 12.9 ms median.
- Tests (through `tools/turn.sh heavy`): typecheck, eslint on the changed files; vitest `src/render`, `src/resolve`,
  `src/rules/life`, `src/life/ships`, `free-graph`, `free-entry`, `seeable`, the no-throw worlds 001–010 and the opening's
  `before.test.ts`: 66 files, all pass. Free digest `78d81893…`.

### 4e. Derek's notes of 2026-12-18 night: life by size on screen, lines by zoom
- **The near-houses regression** stays fixed (4d) and now has a test: `src/render/stream.test.ts` "the near area at the
  builder's zooms is always built in full" (the decision moved to `drawsFromTiles` in `src/render/stream.ts`: never at
  a zoom of 0.5 or nearer, harbour-full's 0.75 among them, still or panning; only past it, only while panning).
- **Life culled by its size on screen** (`src/life/tiny.ts`, the Empire only: `setTinyCull` in main.ts). A kind's size
  (gull 0.6, pigeon 0.35, swift 0.3, insects, leaves, cats, chickens, sheep, grazers, rowers, people 0.9, fish 0.5, …)
  times the pixels a unit covers: under 3 px it is not updated and not drawn (no animation, no matrix written, its
  instance hidden, its own visibility kept for when it wakes). The builder's view asks once a kind a frame (one scale
  for the whole view: `LifeStage.pixelScale`); an eye asks per item by its distance (`pixelsAt`). The behaviours (birds,
  small animals, rowers) through the runtime; the crowd (nobody walked or drawn while a person is under 3 px); the sea's
  creatures round her boat. Ships stay as long as a player could see them (not culled).
- **Lines by zoom**: her routes on the map simplified with Ramer-Douglas-Peucker to 1 px at the zoom drawn (a point a
  column was hundreds a pixel at the whole chart; written only when changed); a far wood is one shape with one outline
  (the small pieces of a far silhouette share one ink, not a box drawn round every tree); on the big world no ink line is
  drawn thinner than 0.8 px: thinner it keeps that width and fades (the inner lines first), instead of a grey smear; the
  coarse tiles' coasts and terrace outlines are RDP-simplified per level (4) and swapped by distance with hysteresis.
  Not done: the lane of light and the depth bands are drawn by the shader from fields, not lines (nothing to simplify).
- **Pictures** (`.context/platform-31/zoom-{survey,far,mid,closest}-before-above-after-below.png`, lights/main
  49381cd1 above, this branch below, opened): the closest zoom is the same picture (only moving people and pigeons
  differ); mid and far the same towns, lighter far lines; the survey the same chart.
- **Numbers** (`tools/zoom-look.mjs`, 1440 × 900, 4 s each, lights/main → this branch):

| zoom | draw calls | triangles | frame median / p95, over 25 ms | JS median / p95 |
|---|---|---|---|---|
| survey (an eye at 260) | 242 → **182** | 0.80 → 0.75 M | 16.7 / 16.7, 0 → 16.7 / 16.7, 0 | 3.3 / 4.1 → 2.8 / 3.7 ms |
| far (zoom 0.43, still) | 86 → 86 | 1.64 → 1.61 M | 16.7 / 16.7, 1 → 16.7 / 16.8, 0 | 4.6 / 7.0 → 3.4 / 4.8 ms |
| mid (harbour-full, 0.75) | 75 → 75 | 1.44 → 1.38 M | 16.7 / 33.4, **34 → 0** | 14.2 / 42.3 → **3.6 / 6.0 ms** |
| closest (town, 14) | 14 → 14 | 0.71 → 0.71 M | 16.7 / 16.8, 0 → 16.7 / 16.7, 0 | 3.5 / 4.9 → 2.7 / 3.8 ms |
  (Vertices drawn by pool this branch: survey 2.31 M, far 5.34 M, mid 4.81 M, closest 4.40 M; lights/main does not count
  them.) At the far zoom a column is about 8 px, so gulls (4.8 px) and people stay drawn; swifts, insects and leaves sleep;
  nearer the map, pigeons and fish too.

### 5. The census after, what still runs each frame (home idle)
render 1.7 ms (one 2880 × 1800 two-target pass, 33 draws, the composite), life 1.4 (ships 0.14, people 0.13, fleet
0.09, finds, yards, boat, gold, then some 20 systems under 0.05 each, the fighting ones among them though no foe is
near), rules 0.5, sea 0.4, ui 0.35. Uploads: the moving slots' spans and the 32 × 32 wind. No timers, no workers, no 2D
paints, no DOM writes. At the helm the chart's 168 px canvas is painted each frame (she moves) and its transform written.

### What is left (ranked)
1. **Building**: an edit is one task of about 60 ms (the click): the district resolved (6), the districts joined into
   the world's shape (`joinShapes`, every map copied: 9), the partition checked (8), life's sync (11), the rules' look
   `see` (13), the world's maps copied (`applyEdit` → `owned`, 4), the view (6). Needs the join made incremental and
   `see`/life handed to the next frames (Logic's and the rules' code; not cut here).
2. **Fly mode** at the survey's height streams full chunks and dresses districts as it flies (dressing steps of 10–30 ms,
   life syncs, `createSolidMap` 11–16 ms, `laneOf` 24 ms): JS median 11 ms. A fast eye could dress only when slow.
3. **The card** at ×2 and quality 0 (home 18 ms, the helm more): the governor's to lower; the main pass at 2880 × 1800 is
   7 ms on this shared card at ×1.
4. Birds' `columnTops` is worked out over the whole chart for each new shape (10 ms at the helm when a district comes
   in); the fighting systems run at home with no foe near (0.3 ms together).
5. The pictured start of a prepared scene (`ready=`) is 4–5 s of long tasks before the first frame (not the normal
   opening; Home 16 owns the opening).

### Tests run (through `tools/turn.sh heavy`)
Typecheck clean; eslint clean on every changed file. vitest: `src/render` (25 files, with the new `tiles.test.ts` and the
slot spans in `slots.test.ts`; `item-kind.test.ts` changed to move a slot for real), `src/resolve` (with
`free-entry`, `free-graph`), the new `src/app/seeable.test.ts`, `src/world/big/no-throw/001-010.test.ts` and
`src/life/lights/opening/before.test.ts` (resolver touched: pass), `src/life/lights/sea` and `src/ui/lights`: five reds,
the same on the base commit cb79b8cf run beside it (`any-pier`, `helm-entry` (the cut oil), `scenes` duel-two, `moor/scenes`
moor-dock, `solid-check`, 12 crossings); `her-pier` failed once under load (a timing test) and passes run again.

### Traps
- `classList.add`/`remove` write the attribute even when nothing changes (a mutation and a style check); `toggle(x, on)`
  does not.
- The old `--gl` upload count read a whole array for each row of three's update ranges (the mist's 13 MB a frame was
  a few KB).
- A CPU profile's "frames" join when the page is never idle; read the frame gaps. The card timer queries here are
  shared with other sessions' browsers.
- The census's first frame carries the tool's own start: left out.

### Pictures
`.context/platform-31/`: `fly-silhouettes-above-tiles-below.png`, `survey-silhouettes-left-tiles-right.png`,
`opening-first-and-settled.png` (base above, after below: first draw, then settled), `helm-before-after-diff.png`
(before, after, the pixels that differ), `zoomed-out-home.png`.

### Asks
- Derek's notes are folded in (Addendum 2, §4b). The near sea in a worker and the towns after the first frame touch
  World's generator: an order of their own, with the no-throw and opening fingerprints run.
