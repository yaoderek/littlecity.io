# Tiles T3 · RDP vector tiles (levels 3 and 4)

Unit 3 of [05-quadtree-tiles.md](../05-quadtree-tiles.md) §5. Branch `perf/littlew-tiles`, on top of T2 (`efbc34d`, record `db5f954`).

## Problem

After T2 the far world had three content levels: chunk silhouettes (L0), coarse pages on a 2-column grid (L2, 64 columns) and the 16 root blocks on an 8-column grid (L4, 256 columns). Nothing sat between a page and a block, so:

- In `fly` (eye at about y 540, the whole chart in view) the far half of the chart was drawn as pages or as chunk silhouettes. T2's runs drew 1530–1610 tiles, at 365–393 draw calls and 516–559 k triangles per frame (p50; `cmp-t2h-*.json`, this slice's interleaved runs).
- The land of every coarse tile is a grid of raised rectangles: its outline is a staircase however far away it is, and its vertex count grows with the area, not with how much the outline wiggles.
- The root blocks were 8-column grids: blocky coasts whenever they stood in (a fast zoom out, the start).

The design (§4.1, §4.9) asks for vector tiles at levels 3 and 4: the coast and each terrace traced from `terrain.height`, simplified with Ramer–Douglas–Peucker at half the level's error, ear-clipped into plates with walls, merged with the sea and the pieces into one buffer per tile, and built in the worker pool.

## Design decisions

- **Tracing** (`src/render/tiles/contours.ts:49`, `traceSquare`). For each level ℓ the land at least ℓ high is traced along the columns' own edges: marching squares on the lattice of column corners, so the outline is exact before it is simplified. Land is 4-connected; at a corner where two pieces touch diagonally the outline turns towards the land, so each outline belongs to one piece (labelled by a flood fill). Outer outlines wind with positive area, holes negative. A piece with no column at exactly ℓ is skipped: the level above draws the same outline. Each level only looks at the box its land lies in (`:54–83`), so a mountain's upper levels cost little.
- **Clipping instead of an apron.** The square is clipped (a column outside it counts as low). Outlines that reach the border run along it, and their corners there are fixed when simplifying (`vector.ts:44`, `onBorder`). Cliffs on the border are drawn column by column where the land beyond is lower (`vector.ts:119`, `borderCliffs`), exactly as `farTerrain` draws its sides. Two tiles side by side therefore meet with no crack (`vector.test.ts`, "two tiles side by side").
- **RDP** (`src/render/tiles/rdp.ts:31`, `simplifyRing`). A closed outline is cut at its fixed corners (or, with fewer than two, at its first corner and the corner farthest from it) and each run is simplified to `tol`. The function returns the largest distance of any dropped corner from the kept outline; that is the tile's measured error. An outline thinner than 2·`tol` comes down to fewer than three corners and is dropped (its error is still within `tol`).
- **Simplicity check** (`rdp.ts:114`, `crossings`; `:171`, `simplifyLevel`). After simplifying a level, a grid of 8-column cells finds any two segments of that level's outlines that cross or touch inside a segment. Each outline involved is simplified again at half its tolerance, down to its exact corners, which never cross (`rdp.test.ts`, "the exact outlines never cross").
- **Plates are stacked** (`vector.ts:41`, `vectorLand`). The plate of level ℓ is all the land at least ℓ high, drawn at ℓ's height; the plates above cover it. So no plate has a hole for the level above, and two levels' simplified outlines never have to agree. Holes in a plate are only its own level's (lakes, coves). Triangulation is three.js's `Earcut` (`three/src/extras/Earcut.js`, Mapbox earcut), which handles holes. `MeshBuilder.triangulate` is O(n³) and has no holes, so it was not used.
- **Walls run down to the sea floor** from every outline edge that is not on the border, as the far land's sides do. An outline simplified a little outside the one below then leaves no gap under it.
- **Colours** are those of `farTerrain`: a plate takes the ground most of its piece's columns at exactly that level have (sand, rock, or `terraceGrass(level)`), with the same patterns, edge and `ground${level}` ink. A wall is rock where most of the land along its outline is rock, else earth.
- **Pieces** (`vector.ts:162`, `vectorPieces`, using `pieceBoxes` factored out of `coarseTile`, `coarse.ts:170`): every piece, binned on a grid of 2 columns at L3 and 4 at L4, as one box per cell from the highest land in the cell up to the highest piece. Its error is (step − 1)·√2.
- **Levels and tolerances** (`src/render/index.ts:112–116`). The tree is `[BLOCK 4, VEC 3, PAGE 2, 0]` (`:1000`). L3 is 128 columns at `tol` 2 with pieces on 2 columns; L4 (the root, always built) is 256 columns at `tol` 4 with pieces on 4. The error used by the cut is the measured one, `max(dropped-corner distance, piece grid error)`, at least 0.5. Before a tile is built the cut guesses its tolerance.
- **One buffer per tile.** A vector tile's result has two parts, land then pieces, in one transferred buffer, put as two entries of the tile's one pool: one draw call (`index.ts:1806–1816`).
- **Worker pool and the kept tracing.**
  - A vector job (`tile-build.ts`, `kind: 'vector'`) carries the tile's land hash (`tileLandHash`, `index.ts:1576`: its chunks' land hashes, NaN until all are hashed).
  - Each worker keeps the land it traced for up to 48 tiles (`LandKeep`, `tile-build.ts:109`), checked against that hash and the generation of the style values it last received.
  - A tile whose land is unchanged (only its pieces changed, as districts resolve) is sent only to the worker that traced it (`vecFrom`, `vecLand`, `index.ts:1060`; `TileWorkers.post(job, only)`, `workers.ts:130`) and is not traced again. If that worker is full it waits a frame, and it does not hold other jobs back (`index.ts:1930`).
  - An edit changes the land hash of the tiles over it only, so only those are traced again. This is the design's "coastlines cached per chart, retraced under the dirty rectangle", at tile granularity.
- **Stats:** `tiles:vector`, `tiles:traced`, `tiles:retried` and the tiles drawn per level (`tiles:drawn0/2/3/4`); `tools/frame-stutter.mjs` records them as `stream.vectorBuilt`, `traced`, `retried`, `drawnBy` and `vectorVertsK`.

## Alternatives and trade-offs

- **Only BIG pieces as boxes (the design's plan) was rejected.** Dropping houses makes towns vanish when a page swaps to a vector tile, and the geometric error of dropping them (house heights of 1.6–4 units) would be larger than the land's. Binning every piece costs as many piece vertices as a page has (about 290 per L3 tile on seed 7), and the L3 error is set by the land's tolerance (2) rather than by the pieces (1.41).
- **Plates with holes for the level above** would draw each column's top once, but two levels' outlines would then have to be simplified together so that they never cross. Stacked plates cost overdraw (a pixel of a high terrace is covered by every plate under it), which costs nothing here with `--nodraw` but will on a GPU.
- **Walls to the sea floor** overlap where a cliff spans several levels and the outlines coincide. Same-plane overlap of rock and earth can z-fight at a distance. Walls of one band each would leave gaps where outlines differ after simplifying.
- **A one-column apron** (the design's plan) was replaced by clipping, fixed border corners and border cliffs drawn column by column. The border is then exact and needs no agreement between neighbours.
- **Cracks between levels** (a vector tile next to a coarse page or a silhouette) are not closed: each level draws its own border cliffs from its own picture of the neighbour, as pages and silhouettes already did in T1 and T2. Skirts would close them.
- **Cost of a build** (vitest in Node on this VM, the seed-7 chart dumped from the game into `t3/chart7.json`, one pass over every tile of each level):

  | Tile | Land ms (avg / worst) | Of it: trace / simplify | Land vertices | Same land on a coarse grid (step 4 / 8) | Piece vertices |
  |---|---|---|---|---|---|
  | L3, 128 cols, tol 2 | 17.6 / 168 | 8.4 / 2.1 | 3 239 | 4 062 | 290 |
  | L4, 256 cols, tol 4 | 51.1 / 208 | 40.0 / 3.5 | 9 089 | 9 144 | 570 |

  The worst cases are first calls (JIT). Vector land is about as heavy as a coarse grid of the same error: stacked terraces each carry their own walls. Against what they replace (pages on a 2-column grid) they are much lighter. The cost of a vector tile is in the worker, not on the page; the page only uploads it.
- **Memory:** each worker keeps up to 48 traced tiles (about 0.1–0.4 MB each as `MeshData`). The page holds 64 L3 pools at most (evictable) and 16 L4 pools (pinned).

## Benchmark results

- **Machine:** Linux VM, 8 cores (i7-12700H), no GPU.
- **GPU string:** `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`.
- **Mode:** `--nodraw`, ×1, seed 7.
- **Command:** `$S/locked.sh node tools/frame-stutter.mjs --dist $S/dist-<build> --port 5413 --dpr 1 --scenarios fly,builder --out $S/t3/cmp-<build>-<run>.json` (and `--scenarios map,zoom`). `$S` is `.../scratchpad/tiles`; `locked.sh` waits until no `tools/startup.mjs` runs and takes the bench lock. One series waited about 40 minutes for the startup workflow's own run.
- **Builds:**
  - T2 is `dist-t2h`, the final T2 code (`efbc34d`).
  - T3 is `dist-t3b`, this slice's code apart from comments and lint fixes.
  - `dist-t3` is an earlier T3: no per-level box in the tracing, vector jobs sent to any worker, and no NaN guard on the land hash. Its two runs are listed apart.
- **Runs, interleaved T2, T3, T2, T3:** T2 ×5 (`cmp-t2h-{a..e}.json`), T3 ×3 (`cmp-t3b-{c,d,e}.json`), early T3 ×2 (`cmp-t3-{a,b}.json`), `map` and `zoom` ×1 each (`cmp-t2h-mz.json`, `cmp-t3b-mz.json`). Medians, with ranges in brackets.

| Scenario ×1 | Build | Frame max (ms) | JS p50 / p95 (ms) | Draws p50 / max | Tris p50 / max (k) | Upload KB p95 / max | Tiles drawn (L0, L2, L3, L4) | Holes |
|---|---|---|---|---|---|---|---|---|
| fly | T2 ×5 | 750 (683–967) | 52.8 (49–54) / 246 (224–441) | 388 (365–393) / 519 | 548 (516–562) / 796 | 1471 / 8515 | 1561 (1531–1606) | 0 |
| fly | T3 ×3 | 850 (733–1067) | 52.7 (51–57) / 307 (306–375) | **277 (276–282)** / 381 (381–519) | **460 (444–488)** / 661 (647–833) | 1443 / 8455 | 1486 (1486–1930): 1360, 111, 15, 0 | 0 |
| fly | early T3 ×2 | 733 (650–817) | 54.7 / 354 (350–358) | 271 (264–277) / 450 | 463 (437–488) / 740 | 1430 / 8436 | 1396–1879 | 0 |
| builder | T2 ×5 | 1050 (767–1833) | 53.4 (51–56) / 181 (154–200) | 95 / 116 | 412 / 537 | 1471 / 17192 | 681 (all L0) | 0 |
| builder | T3 ×3 | 867 (833–1283) | 52.6 (51–54) / 187 (171–208) | 96 / 116 | 421 / 545 | 1283 / 17062 | 681 (all L0) | 0 |
| map | T2 | 15 999 | 42.1 / 170 | 2 / 118 | 0 / 493 | 2518 / 29228 | — | 0 |
| map | T3 | 17 933 | 44.4 / 186 | 2 / 118 | 0 / 509 | 2120 / 20500 | — | 0 |
| zoom | T2 | 17 049 | 48.6 / 243 | 2 / 120 | 0 / 650 | 2315 / 19766 | — | 0 |
| zoom | T3 | 17 833 | 46.1 / 223 | 2 / 120 | 0 / 660 | 1369 / 22164 | — | 0 |

**Main-thread attribution** comes from unminified builds with `--profile`, `fly`, one run each, back to back (`t3/prof-t2g.json` from `dist-t2g-diag`, T2 but for the faster `changedRect`; `t3/prof-t3b.json` from `dist-t3b-diag`). Units are ms per frame averaged over all frames.

| | T2 | T3 |
|---|---|---|
| `stepTiles` (all far-tile work on the page) | 1.1 | 0.8 |
| `putPacked` | 0.6 | 0.3 |
| `applyResult` | 0.5 | 0.3 |
| `selectTiles` / `select` | 0.5 / 0.4 | 0.6 / 0.4 |
| `postTile` | 0.3 | 0.2 |
| GC | 1.1 | 1.3 |
| `WebGLRenderer.render` | 12.3 | 12.3 |
| JS p95 of that run (ms) | 292 | 315 |
| Spike frames' top: `createSolidMap` / `withScanBox` / `update` (life) | 68 / 67 / 48 | 60 / 45 / 40 |

**Worker side.** In `fly` the windows built 9–34 vector tiles, and with the kept tracing 0 of 12 and 0 of 9 were traced again in the final build's last two runs (`traced` 28 of 34 in the first, which began while the start's tiles were still being traced). The start costs more worker time than T2: the 16 root blocks are now traced, 8.3–10.2 s of worker wall time across 4 workers before the window opens in `builder` (T2: 1.8–3.1 s; the first sample of `tiles:workerMs` in each run). The root blocks are therefore ready a few seconds later after the loader; the chunk silhouettes cover the chart meanwhile, as in T2.

**How to read this:**

- **Gains measured:** in `fly`, draw calls fall by 29% at the median (388 → 277) and their maximum from 519 to 381 in two of three runs, and triangles fall by 16% (548 k → 460 k). At the end of the window T3 draws 15 L3 vector tiles, 111 coarse pages and 1360 chunk silhouettes; about 89 k vertices of vector tiles and 260 k of coarse pages stand where T2 held 390 k of coarse pages (resident far vertices overall: 1669 k → 1656 k, because every chunk silhouette is still kept). Far-tile work on the page's thread fell from 1.1 to 0.8 ms a frame in the profiled runs.
- **No frame-time gain is claimed.** The `fly` JS p95 is 307 ms against T2's 246, but T2's own five runs spread from 224 to 441, and over the three runs interleaved with T3's (c–e) T2's median was 323. The profile puts the spikes in fly's solid map, district resolving and life, not in tile work, which went down. Nothing here shows that the vector tiles made frames longer or shorter.
- **`builder`** draws no vector tile at its widest zoom (everything is under the mist veil or near), so nothing changed there but the root's build; its numbers are within noise.
- **`map` and `zoom`** still have their 16–18 s frame from the chart's first painting (unit 4).
- **Software-rendering artefacts:** absolute frame gaps, maxima and long tasks, and the worker wall times (4 workers and SwiftShader's threads share 8 cores). The counts of draws, triangles, uploads and tiles are the same on real hardware.

**Look** (full-size screenshots, 1280 × 793, SwiftShader, `$S/shot.mjs`, seed 7, day, clear weather, 20 s after each pose; `$S/shots-t3/t2h-*.png` against `t3b-*.png`, diffs `diff-*.png`). As a noise floor, two T2 builds of the same code (`shots-t2/t2-*` against `t2h-*`) were compared the same way.

| View | Pixels off by more than 15 levels, T2 → T3 | The same, T2 against T2 (noise) |
|---|---|---|
| close (zoom 4) | 0.66% | 0.59% |
| town (zoom 1.6) | 0.11% | 0.12% |
| land (zoom 0.5) | 0.07% | 0.03% |

The diff masks show only waves, foam, trees and the butterfly, which move between shots. **The near view is the same within noise**, as it must be: no vector tile is drawn in these views (`tiles:drawn3` and `drawn4` are 0 in all three).

**The fly shot has a hole, and so does T2's.** In `t3b-fly.png` a rectangle near the far top left (about 270 × 80 px; crop `crop-t3b.png`) is drawn in the background grey: no sea, no land. That spot is the island with the ringed wonder, which T2 draws (`crop-t2h.png`). T2's fly shot has its own grey notches at the left edge of the chart, where T3 draws land and sea. Both builds reported `tiles:holes` 0 and `tiles:evicted` 0. At T3's shot the cut drew 3456 chunk silhouettes and 10 L3 tiles (3456 + 10 × 64 = 4096, the whole 64 × 64-chunk chart).

What was checked:

- **The vector meshes have no large wrong faces.** All 64 L3 tiles and 16 L4 blocks of this chart (`chart7.json`) were scanned in Node for plate triangles lying over ground more than 1.5 levels lower. The worst tile had 512 such cells out of 65,536 (an L4 block, tolerance 4), and the largest single triangle covered 109 cells: these are the simplification's slivers. Nothing covers a rectangle. The sea sheet is part of every vector tile, so a tile that is drawn cannot show grey.
- **Not eviction:** nothing was evicted.
- **Not the veil:** the veil is off at an eye.

So the hole is a region that the cut counts as drawn, but whose pool is not on the screen. Two cases fit: chunks that are counted whole (`wholeAt`, which the cut treats as ready) while their full pool is not visible, or a vector pool that is off or not yet sent to the card. The rectangle's place (the wonder's island, which is kept whole) points to the first. That logic is in `stream`/`index.ts` and predates T3. A second set of fly shots to tell a passing state from a stuck one timed out twice in `page.screenshot` (5 min each, under SwiftShader), so it is not known whether the hole lasts. **Not fixed; see Left open.**

**Checks:**

- `npm run -s typecheck` is clean.
- `npx vitest run src/render/tiles src/render/stream.test.ts src/render/pool.test.ts`: 74 tests pass, among them the new `contours.test.ts` (6), `rdp.test.ts` (7), `vector.test.ts` (5), a worker test for vector tiles and their kept tracing, and a four-level quadtree test (no holes over 200 random trials on a 64 × 64-chunk chart).
- ESLint is clean on `src/render/tiles/`, `src/render/index.ts` and `tools/frame-stutter.mjs`.

**Raw data** in `$S/t3/`: `cmp-t2h-{a..e}.json`, `cmp-t3b-{c,d,e}.json`, `cmp-t3-{a,b}.json`, `cmp-t2h-mz.json`, `cmp-t3b-mz.json`, `prof-t2g.json`, `prof-t3b.json`, `chart7.json` (the chart dump, `dump.mjs`), `row.cjs`. Screenshots in `$S/shots-t3/`.

## Left open

- **The fly-view hole (see Look).** A drawn region shows the background grey (T3: the ringed wonder's island; T2: notches at the chart's left edge), and `tiles:holes` does not count it. Next step: in a diagnostic build, list for each drawn tile whether its pool exists, is on, has solid entries and has been sent to the card, and for each L0 tile counted ready because it is whole, whether its chunk pool is visible. Then make the holes counter count these cases.
- **Fly JS p95.** T3's three runs (306–375 ms) sit inside T2's spread (224–441) but above its median (246). The profile says tile work went down and the spikes are fly's solid map, district resolving and life. A longer series, or the same runs on the reference machine, would settle it.
- **Resident vertices did not fall.** Every chunk silhouette (about 1.1 M vertices) is still kept, so the cache's budget never bites. Evicting silhouettes under drawn L3 and L2 tiles, now that both can be rebuilt in a worker, is the next memory win (open since T2).
- **The start traces the 16 root blocks** (8–10 s of worker wall time here, about 50 ms a block of CPU in Node). The root shows a few seconds later after the loader than in T2; the silhouettes cover the chart meanwhile. A cheaper root (built from the four L3 tracings, or traced at a coarser source grid) would fix it.
- **Cracks between levels.** A vector tile next to a coarse page or a silhouette draws its border cliffs from the true neighbouring columns, and the page draws its own from its 2-column grid, so a thin slit can show where the two disagree. Skirts (a short wall down from every tile edge) would close them. None was seen in the close, town or land pictures (they draw no vector tile). The fly picture is too far away to show a slit, and nothing was looked for in the middle of a swap.
- **Stacked plates cost overdraw** on a GPU (every terrace plate under a high one is drawn and hidden). `--nodraw` does not measure it. If it shows on the reference machine, plates can be cut with holes for the level above, at the price of simplifying two levels together.
- **Same-plane walls** of two levels whose outlines coincide on a cliff can z-fight (rock against earth) at a distance.
- **L3 is used only in perspective, far away.** At τ = 1.5 and an error of about 2 columns, L3 takes over beyond about 1000 columns in `fly`; the orthographic views (zoom ≥ 0.5 before the map) never reach it; L4 is drawn only as a stand-in. A lower tolerance at L3 (1 column) would bring it closer at the cost of more vertices.
- **Land hash per tile** combines the chunks' `farLandHash`, which includes a one-column ring round each chunk, so the border cliffs' neighbours are covered. A change of material only (no height) changes it too and retraces the tile, as it should (colours).
- **Unit 4 (image tiles)** is next: the map's first painting is still the 16–18 s frame in `map` and `zoom`.

## Status

closed — c04e594
