# Platform 25 No garbage pauses, no big uploads      (core)
Branch: `studio/platform/25-gc`   Worktree: `prague/.context/wt-studio-platform25`   From: lights/main (latest)   Port 5393.
Model: Opus 5.5. No hard turn cap; commit as you go. Beside you: Sea 26 (the helm's mini-map and S to leave: the helm's
HUD and keys). Never touch its worktree.

## Why
Derek, 2026-12-16: "massive lag spikes … you just need to fix this." Platform 24 (read its Result and 17–23's) took the
view switches under 50 ms at ×1; what is left and now biggest: **garbage-collection pauses of 20–130 ms inside frames**
(once 340 ms under load), the first helm's 18 MB graphics upload (50–100 ms) and the 16–18 MB re-upload coming back from
the map, zooming in elsewhere from the map building what is missing in one frame, and the rules' `see` (10–22 ms).

## The work
1. Find what allocates per frame while sailing, fighting (`ready=grey-patrol`, `red-pair`, `kraken`), at home building,
   and on view switches (`tools/page-memory.mjs --alloc`, allocation sampling profiles); cut the churn at its sources
   (per-frame arrays and objects, closures, Map/Set iteration, string keys, three.js temporaries) so the young generation
   collects rarely and quickly. Goal: no GC pause over 20 ms in a 60 s sail or fight at ×1 and ×2.
2. The whole-buffer uploads: upload only what changed (sub-range uploads), or keep the buffer on the card across the
   map/helm switch.
3. Zooming in from the map onto a place not yet built: spread the building over frames behind the glide.
4. `see` in steps under the shared frame budget (`src/render/frame-work.ts`), if it still shows.
Measure before and after with `tools/switch-speed.mjs`, `tools/empire-speed.mjs`, `tools/profile-frames.mjs`.

## Hard requirements
Free build unchanged (`78d81893…`), its speed and memory not worse; the full digest unchanged (`be24a23f…`) unless the
drawn world is identical (say why); `tools/free-graph.test.ts` passes. Nothing looks different (before/after pictures in
`.context/platform-25/`, opened). Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after
each unit, no attribution. Write the Result: numbers before/after, what changed, what is left, Asks.

## Result

Branch `studio/platform/25-gc`, from 8ae31159. Commits 2ce22e33 (tools), c69ebddf (garbage at sea and in a fight), a8c61c48
(pools keep their buffers on the card), c63541ed (zoom in from the map), 295f5cfa (duel garbage), c591b60a (still pools
packed on the card), d9ac34ce (the map), then this Result. Nothing merged, pushed or published. Free digest `78d81893…`
and the full digest `be24a23f…` the same after every commit (no world is made differently); `tools/free-graph.test.ts`
passes.

How measured: built games (`vite build --minify false`), `.context/p25/dist-before` (8ae31159) and the after builds
(`dist-a6` for the garbage and uploads, `dist-a8` = HEAD for the map), port 5393, 1440 × 900, `--quality 0`. The Mac was
shared all afternoon: load average 4 to 7 for most runs, 10 to 26 for some (said where it matters). Pairs ran back to back.

### 1. The map (Derek's priority, measured first)
New `tools/map-speed.mjs`: the voyage scene, the map held still at each zoom out to the whole chart (`--wheel`: the wheel
alone from the builder's view, through the zoomed-out 3D world into the map), steady frames, JS per frame from a CPU
profile, draw calls and triangles, and with `--gpu` each pass's time on the card (each pass waited for, so read for the
split); `--sweep n` zooms out and back as one window.

| the map held still | before | after |
|---|---|---|
| whole chart, ×1: the map pass on the card | 4.6 to 5.1 ms every frame | **0.15 ms a frame** on average (drawn only when what it shows changes) |
| whole chart, ×2 | 13.2 ms every frame | **1.7 ms** a frame on average |
| whole chart: draw calls a still frame | 2 | **0** |
| whole chart: JS a frame (median / p95) | 3.0–3.5 / 4.3–4.7 ms | 3.5–3.8 / 4.7–5.4 ms (life's update is most of it; under 10 ms both) |
| zoomed out in 3D just before the map (zoom 0.8): draw calls / triangles | 407 / 2.33 M | **62 / 0.96 M** |
| pools drawn there | 333 | **124** (3,712 of the chart's pools are under unexplored mist and not drawn) |

Both hold 60 fps headless here (median gap 16.7 ms); what Derek's screen paid was the card: at 2560 × 1440 the map's pass
(the land, the mist, the paper, a dozen noises a pixel) is about as big as our ×2, 10+ ms of the card every frame for the
same picture, beside other sessions' browsers on the same card. Pictures: whole chart and near map identical
(`compare-map20.png` 381 px, `compare-map14.png` 583 px of 1.3 M differ: the HUD's gold counter); zoomed-out 3D
(`compare-zoom{0,2,4,6}.png`, `crop-zoom0.png`): the same, differing only in people, gulls and sparkles that move.

What changed:
- **A still map is not drawn again** (`src/render/index.ts` `mapUnchanged`): every uniform the map's pass reads (but the
  clock and the wind's carry), the marks as laid and the screen are kept as last drawn; while all are the same, no painting
  is under way, and the cloud's slow drift (wind's carry, the edge's drift, the swell) has moved it less than a quarter of a
  pixel since, the frame draws nothing and the page keeps its picture. At whole-chart zoom that redraws the drifting cloud
  about every fourth to eighth frame; zoomed in on the map, or while zooming or sailing on it, every frame as before.
- **The world under unexplored mist is not drawn** in the builder's view (`veil`, `seenChunks`; `PoolMesh.veiled`): a chunk
  is drawn where any column of it or of a chunk beside it is seen, lit or within the light's rim, in the mist shown or the
  one a spreading front is leaving, and round every wonder (seen through the cloud) and every ship's clearing. At an eye
  (the helm, fly mode) everything is drawn as before (the cloud has a horizon there). Worked out when the mist changes, at
  most twice a second (a few ms over the 1024 chart).
- While the map covers the screen the 3D world was already not drawn (Platform 24); the stream is held.

Not done from the director's list: **marks of undiscovered places**. The whole-chart map shows the Red Sails' outposts and
watchtowers (`The Red Gate`, `Ember Watch`, …, from `nations.marks()`) in a game that has not found them (see
`before-map20.png`). They cost one draw call; whether a place heard of is marked is a design call (Ask). Life and the rules
keep running under the map (3 to 4 ms a frame), left: under the 10 ms goal and not safe to stop without their owners.
Zooming (`--sweep 20`): the zoomed-out 3D part of the way is where the long frames are (streaming, VAO setup), see What is
left.

### 2. Garbage collection pauses
New `tools/lib/gc-trace.mjs` (each collection pause on the page's main thread from a Chrome trace), `empire-speed.mjs
--gc`, `switch-speed.mjs --gc`, `tools/alloc-callers.mjs` (an allocation profile by caller; `empire-speed --alloc
--save-profile`). The trace showed what the CPU profiles could not: at load ~5 the pauses are many and small (young
collections 0.5 to 2 ms, 15 to 35 a second), and the 20 to 130 ms "collections" seen in profiles come with load (the
parallel scavenger's threads wait for the CPU) and with full collections' atomic pauses.

Garbage made (sampled, 15 s): **sailing (open-sea) 13.6 GB → 5.9 GB; a fight (red-pair) 11.5 → 7.3 GB** (before the duel's
own cut). Young collections, 60 s at ×1:

| scene | before | after |
|---|---|---|
| grey-patrol | 1,156 (load 5); 1,022 (load 8–17) | **607** (load 5–7) |
| red-pair | 2,068; 1,352 | **1,024** |
| kraken | 942; 833 | **441** |
| sailing, the switch tool's 12 s windows | 186, 181 | **66, 63** |

Pauses over 20 ms in a 60 s fight: at load ~5, before: none in any scene; after: one full collection of 31 to 32 ms in
grey-patrol and red-pair (load 5–7). Before at load 8–17: up to 8 (young pauses of 23 to 47 ms). At ×2 (load 10–16)
both builds had 2 to 5 over 20 ms in the fights. **The goal (no pause over 20 ms) is not held reliably**: young pauses are
halved in number and stay small at normal load, but full collections' atomic pauses of 10 to 40 ms remain in both builds,
and on a loaded Mac any pause stretches. Read on Derek's own unloaded Mac.

What changed (all give the very same results):
- **Foes kept** (`src/empire/lights/fighting/foes.ts`): every foe was made again at each listing, many times a frame
  (the wonder guns alone hundreds); an owner that gives the same list (wonder guns, red-pair, grey-navy) now has each foe
  made once and given again while its claim says the same, field by field (`same`); a veil changing an armed foe's lay is
  made each time as before. Checked with every foe frozen: 334 fighting tests and 90 s of fights in the browser, no
  caller changes a foe. `foeById(ctx, id, afloat)`; the gun's `foe(id)` asks for that one foe, not all
  (`src/life/lights/sea/acts/gun.rules.ts`).
- **Hull rectangles without lists** (`src/empire/voyage/sailing.ts`, `solid.ts`): corners in two scratch arrays, the side
  distances in one function; `depthIn` reuses one cell box. Bit for bit the same (new `hull-gap-same.test.ts`: 20,000
  pairs and 3,000 boxes against the old code). The duel's `shoulder` passes by hulls too far apart to touch before making
  their rectangles (`duel.rules.ts`).
- **Birds and walkers** (Free code too, same results): `tallestNear`, `columnTops`, `wrecked` walk the town's cells with
  `forEach` (no pair a cell; `src/life/birds/town.ts`); the crowd's step-aside is a plain function, not a closure in the
  loop over everyone near (`src/life/people/crowd.ts`), which made a scope for every pair looked at.
- **A pool that did not change costs nothing a frame** (`PoolMesh.sync`, `VertexPool.hasDirty`): no object, arrays or
  closure made, and the bounding sphere worked out only when the bounds moved.

### 3. Big uploads
`switch-speed.mjs --upload-stacks` showed whose: the movers' pool (people, boats, birds) grown by half at the first helm (a
new geometry three sent whole: 18 MB + 3 × 6 MB, 10 to 29 ms, up to 100 under load), and its compaction (everything after
the first gap sent again: 15 MB back down from the map, 1 to 56 ms), and a dirty-span merge that made a few changes at
either end of a pool into all of it.
- **Pools keep their own buffers on the card** (`src/render/poolmesh.ts`, given the page's context; three's
  `GLBufferAttribute`): grown, compacted or packed tight (`fit`, `fitSteps`), new buffers are made empty and what the card
  held is copied into them on the card (`copyBufferSubData`, the pool's `plan` of runs); only the changes are sent, and the
  marks move with the vertices. A pool made anew otherwise sends what it holds, not its room. Without a context (tests)
  three's buffers as before. A lost and restored context makes them again (`restored`).
- **Dirty spans** (`pool.ts` `mark`): up to 32, and past that the two closest are joined, not all of them.
- After: the first helm and M back down send **no whole pool**: only `bufferData` of a size (no data, 0 ms) and the
  changes. Every switch after: no upload over 4 MB but a chunk pool streamed in.
- New `poolmesh-card.test.ts` with a stand-in card that keeps bytes: after random puts, removes, slots, compactions,
  growing, fitting (whole and in steps, synced between steps) and giving back, the card holds exactly the pool's arrays;
  a grown pool is copied, not sent; a compacted one sends under 5 %. Checked to fail with a span or a moved span dropped.

Switches (×1, `switch-speed --rounds 2`, load 4–5; worst gap / long tasks): helm 50 → 33 ms (long task 55 ms → none),
unmap 33–67 → 33–83 ms (GPU-bound frames; JS stretches 19–28 ms in both), everything else 17–33 ms in both. Pictures of
every switch: `compare-{helm,leave,reset,map,mapout,unmap,fly,flying,land,sail-new,voyage-end}.png`; the map and the
whole chart identical pixel for pixel, the others differ in people and boats that moved (`crop-unmap-square.png`: the
movers after compaction on the card, drawn right).

### 4. Zooming in from the map onto a place not built
`switch-speed --elsewhere`: the whole chart, then the wheel in over another part of it. Before: 20 chunks built in the
frame the 3D view came back, a 218 ms long task (worst gap 217 ms). Now (`src/render/index.ts`, `stream.ts` `LAND_*`)
the map's change waits overhead (k 0.8: still straight down, the map mostly showing) while a chunk within SNAP of where it
comes down is missing, at most 1.5 s, the stream building 10 ms a frame meanwhile: **worst gap 33 ms, no long task, 0
chunks built at once**. The landing picture identical (`compare-elsewhere.png`).

### 5. The rules' `see`: not done
Still 12 to 24 ms in one piece at each dressing (in a third of the long frames while sailing). Its garbage is about a
tenth of what is left (`countWants`, `greenCols`, `playerContents`, `ruinedStructures`, the link key's strings).

### What is left (measured)
- Full collections' atomic pauses, 10 to 40 ms, in both builds; and any pause under load.
- In a fight the rules' tick (the duel, the fleet): 30 to 86 ms frames in grey-patrol (`tick>ctx.contentTick`).
- `see` (above); generator steps that cannot stop (`stepStructure` 22–38 ms, `resolveShapeSteps` 24–37 ms); `growShapes`.
- A chunk pool streamed in is sent whole when it first comes (13 to 23 MB, frames of 20 to 36 ms); three's VAO setup for
  geometries met for the first time (`renderBufferDirect>setup` up to 90 ms in a zoom sweep; a pool remade on the card is
  a new geometry, so a new VAO).
- What still allocates: `Map.set`/iteration in `joinShapes`/`joinNavs`/`createLayout`, `MeshBuilder` (`corner`, frozen),
  `createGround`, longship claims made afresh each listing, `Math.hypot`'s own (kept: a replacement rounds differently),
  routers made per dressing.
- `npm run perf:edit`: over budget as on lights/main (town all 337 ms, chains 202, at load 26; Platform 24 measured 202/197
  on its base); nothing on the edit path was touched.

### Tests run (through `tools/turn.sh heavy`)
Typecheck clean; eslint clean on every changed file. vitest: `src/render` (25 files, 200 tests, with the new
`poolmesh-card.test.ts`), `src/empire/voyage` (with `hull-gap-same.test.ts`), `src/life/lights/fighting` and
`src/empire/lights/fighting` (with foes frozen; 6 raid-scene tests timed out under load and pass alone), `src/life/lights/sea/acts`,
`src/life/lights/fighting/duel`, `src/life/birds`, `src/life/people`, `tools/free-graph.test.ts`. `node tools/digest.mjs`: free
`78d81893…`, full `be24a23f…`. No world-making file touched.

### Traps
- A CPU profile's `(garbage collector)` cannot tell pauses apart; the trace (`gc-trace.mjs`) can. Pick the thread named
  `CrRendererMain`: a worker has the most events.
- `bufferSubData(target, offset, src, srcOffset, 0)` sends the rest of the array, not nothing.
- three's `geometry.dispose()` deletes a `GLBufferAttribute`'s buffer if it has drawn it: take shared ones off first.
- The mist field's red channel is the light's edge, 128 at it, *more* outside (255 from about 8 columns out).
- A frame that makes no GL draw call leaves the page's picture as it was: that is what lets the still map skip.

### Asks
- **Director / Neighbours / Interface**: Derek asked that undiscovered places are not marked; the whole-chart map marks the
  Red Sails' outposts and watchtowers before they are found (`nations.marks()` → `marksOfMask` forts). A design call.
- **Fighting**: the duel's and the fleet's tick, 30 to 86 ms frames in a fight. Small edits made in your files, same
  results: `duel.rules.ts` `shoulder` (a far hull passed by first), `gun.rules.ts` `foe(id)` (one foe looked up).
- **People / Birds owners** (Free code, same results): `crowd.ts` step-aside hoisted, `birds/town.ts` cells by `forEach`.
- **Director**: an order for `see` in steps; one for the full collections (the live heap's size) if they still show on
  Derek's Mac; read the GC numbers there, unloaded.
