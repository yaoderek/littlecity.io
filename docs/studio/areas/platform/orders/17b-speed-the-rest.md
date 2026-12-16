# Platform 17b Speed, the rest: the world map, the home sea, the spikes      (core)
Branch: `studio/platform/17b-speed`   Worktree: `prague/.context/wt-studio-platform17b`   From: lights/main (`ffd26975` or later)
Model: Opus 5.5. Browser: yes, one, port 5393, only through `tools/turn.sh gpu`. About 150 turns, stop at 180.
Beside you: Slice 04b (`wt-studio-slice04b`: the start's steps, Missions, the Almanac, the build bar) and Sea 23
(`wt-studio-sea23`: mooring, the settlers' boat). Never touch their worktrees; keep out of the start's steps.

## Why
Derek, 2026-12-15: "try to find ways to make the game faster, because right now it's not really in a playable state."
Platform 17 (read its Result first: `17-playable-speed.md`) took the start from about 4 s to 2.1 s of main thread
and smoothed moving. What it left, biggest first, is this order.

## The work (the director's calls)
1. **The world map on the big chart.** It is 8192 × 8192 (a 268 MB buffer, about 2 s of JS per full painting, a
   54 ms upload). Paint it at a quarter of that area (4096 × 4096, or less if it still reads), and/or in a worker; a
   map that is softer up close is fine. Memory matters on Derek's Mac (other things share it).
2. **Making the home sea, 0.75 to 1 s on every load** (island generation 0.39 s, growing the survivor towns 0.21 s),
   new games and saved ones alike. Cache the made world by seed and world version (IndexedDB), or make it faster, or
   both; a changed generator must never read a stale cache.
3. **Spikes while moving** (20 to 46 ms: ship berths sync, a far district's rule step, the reef's mesh build) and the
   50 to 70 ms garbage collections: find what allocates per frame while sailing and moving the camera, and stop it.
4. **The smaller start costs** if time is left (first stream step 0.26 s, mist field 0.12 to 0.15 s, first district
   shapes 0.15 s, far silhouettes 0.12 s, first life update 0.15 s).
Measure with `tools/empire-speed.mjs`, `tools/profile-tree.mjs`, `tools/p17-start.mjs` on built games, before and after,
back to back.

## Hard requirements
1. Free build unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, and no slower.
2. Nothing looks different, but the map up close may be softer: before and after pictures of home, open-sea, colossus,
   the survey start and the map (M) in `.context/platform-17b/`. Open them.
3. Empire old saves need not be kept; an old one must open without throwing.
4. Targeted tests only; typecheck via `tools/turn.sh heavy npm run -s typecheck`.

## Result (write it at the end of this file)
Before and after numbers (start, moving, memory), what changed, pictures, what is left with its cost, tests, Asks.

## Result

Branch `studio/platform/17b-speed`, from 52d431bb. Commits 82f62c02 (map at 4 a column), 33bdb7c2 (near sea kept), 0bf4364c
(noise), 082e3ee6 (map in a worker), fb21189b (less garbage while sailing), and the ruin-look and page-memory commit, then
this Result. Nothing merged, pushed or published. Free digest `78d81893…` before and after every commit; the full digest
(Empire lines too) is `be24a23f…` before and after, so every world is made exactly as before.

Measured on built games (`vite build --minify false`, `.context/dist-before` = 52d431bb, `.context/dist-after`), port 5393,
before and after back to back. Other sessions loaded the Mac all along (load average 4 to 27), so read the pairs.

### Memory first (the coordinator's mid-task priority: "instantly crashed my laptop")
`tools/page-memory.mjs` (new) counts every texture, render buffer and vertex buffer the page asks WebGL for and has not
deleted, plus the canvas, and samples the JS heap and the renderer and GPU processes' resident memory.

| page, 1440 × 900 | graphics memory before → after | JS heap peak | renderer resident peak |
|---|---|---|---|
| `?empire=new&seed=7`, ×2 (Retina), 120 s | **835 → 575 MB** | 594 / 705 MB (churn, see below) | 668 → 419 MB |
| `ready=dock-fleet`, ×2, 120 s | **833 → 577 MB** | 419 → 404 MB | 712 → 466 MB |
| `?empire=new&seed=7`, ×1, 60 s | **786 → 530 MB** | 632 / 710 MB (churn) | 630 → 573 MB |
| Free game (no `?empire`), ×2, 45 s | 197 → 195 MB | 31 → 28 MB | 212 → 144 MB |

- The biggest thing on the card was the world map: 8192² with mipmaps, **341 MB** (and a 268 MB buffer on the page). Now
  4096² (85 MB), painted in a worker; the page keeps no copy once it is on the card.
- What is on the card now (Empire at ×2): the map 85 MB; the ground picture `heightRT` 4096² colour + depth, 128 MB
  (`src/render/index.ts` 303, sized for the 1024 chart, shared with the Free game, left); the canvas 2880 × 1800 with
  MSAA, 59 MB; six screen-sized targets of 20 MB each (120 MB); 1,697 vertex buffers, 159 MB. On a Retina screen the
  quality levels already draw at ×2 with no supersampling (`qualityLevels`), so no target is ×4.
- **Whole page on a ×2 laptop screen, after**: graphics about 575 MB, JS heap 200 to 400 MB live, renderer resident under
  500 MB once started. The JS heap swings to 600 to 700 MB in the first 15 s: that is garbage (it drops back to 170 to 260 MB
  within a second or two), made by the start's dressing and meshes at about 1 GB a second (sampled). Under a 1 GB budget
  for graphics; the page as a whole (renderer + GPU process) peaks at about 1.3 to 1.4 GB resident during those first
  seconds and settles at about 550 MB.
- **The Free game does not grow** (heap 28 MB, graphics 195 MB, before and after), but it does **fetch Empire code**:
  189 scripts, 108 of them carrying `src/empire`, `src/life/lights`, `src/world/big`, `src/ui/lights` modules, before my
  change as after (the app entry itself holds `src/ui/lights/town.ts` and the sea acts). That is lights/main as it is,
  not this branch. See Asks.

### The start (first frame, seconds; in brackets the long tasks before it)
| scene | before | after |
|---|---|---|
| home, returning (`--warm`: the page opened before in the same browser) | 2.48 (2.32), 2.51 (2.33) | **1.73 (1.40), 1.73 (1.37)** |
| home, new | 2.64 (2.36), 2.58 (2.35), 2.35 (2.13) | 2.36 (2.11), 2.36 (2.09) (one busy run 3.68) |
| open-sea | 4.49, 4.14 | 4.12, 4.06 |
| colossus | 4.33, 4.09 | 4.28, 3.90 |
| survey | 2.32, 2.38 | 2.45, 2.24 |
Profile of a new home start: `nearWorld` 1.08 s → 0.82 s (islands 552 → 381 ms, `fbm` 281 → 163 ms); on a returning
start `generateEmpireWorldSoon` 1.0 s → 0.1 s (only the chart's stamping is left).

### Moving: sailing at the helm, `--sail ahead,400 --fast 6`, 15 s, JS per frame (two pairs)
| | before | after |
|---|---|---|
| median | 7.6, 6.7 ms | **5.1, 5.0 ms** |
| p95 | 30.8, 30.4 ms | **23.7, 24.3 ms** |
| frames over 50 ms | 13, 10 | **8, 5** |
| garbage collection | 697, 664 ms | 555, 529 ms |
Allocations while sailing (sampled) fell by about 39%. The map's painting (1 s of every 15 s sailed) and its 50 to 100 ms
`chartWorld` spikes are off the page's thread.

### What changed
1. **The world map** (`src/render/worldmap.ts`, `worldmap-pass.ts`, new `worldmap.worker.ts`, one line in
   `src/render/index.ts`): `mapScale(size)` is 4 on a chart over 512 (8 for every smaller one, so the Free game's is as
   it was). Near a terrace's lip, a tree or a roof a pixel is the mean of the 8-a-column picture's 2 × 2, so crowns stay
   round and lines thin: the old map a step further back (test holds it within 1.5 of a level). Painted in a worker; the
   answer is the changed rect only; a whole new picture goes to the card 64 rows a frame (512 rows were a 33 ms upload),
   a change by `copyTextureToTexture`. No worker, or the map asked for before the worker answers: painted on the page as
   before.
2. **The near sea kept** (new `src/app/near-keep.ts`; `generateEmpireWorldSoon` takes a `NearKeep`, `keptNear` checks a
   copy; two lines in `src/app/lights.ts`). A structured clone (about 170 KB) in its own IndexedDB database
   (`little-city-lights-made`, one entry), named by the page's hashed entry script. A change anywhere in the generator,
   the town maker or what they import renames that script (checked: a one-word change in the town maker renamed
   `app-*.js` and eight more chunks), so a stale copy is never read; a dev server keeps none; a broken copy is made again.
   Prepared scenes do not use it.
3. **Island noise** (`src/terrain/noise.ts`): the lattice hashes worked out from the layer's hash state (rand.ts's own
   rounds, copied: it is frozen). Bit for bit the same (`noise.test.ts` against rand, full digest unchanged).
4. **Garbage while sailing**: the wonder guns' foe claims made again only when a gun turns or falls; a foe's arms checked
   without making arrays (`foes.ts`); two walks over every piece of the world each frame (`src/life/mischief/response.ts`
   rebuild crews, `src/life/lights/finds/layout.ts` ruin look) as `forEach`, no pair per piece.
5. **Tools**: `tools/page-memory.mjs` (above; `--alloc s [--alloc-all]` what is alive, or was made, by function;
   `--chunks` Empire code fetched); `tools/empire-speed.mjs` `--memory`, `--map s` (the map and the map near),
   `--warm`, `--alloc`.

### Pictures (opened and compared)
`.context/platform-17b/final/`: `before-` and `after-` `{home,open-sea,colossus,survey}.png`, `-map.png`, `-map-near.png`,
and `compare-all.png` (before above after for each). The scenes are the same; the map is the same from M's zoom and a
little softer at its nearest (`compare-home-map-near.png`). Earlier: `.context/platform-17b/crop-trees-1.png` (4 a column
without the 2 × 2 samples: square trees, not kept) and `crop-trees-2.png` (kept).

### What is left (measured)
- The start's garbage: about 1 GB a second sampled in the first 12 s. Most is `MeshBuilder.emit` (`src/gen/mesh.ts`, a
  frozen contract: an `order` array a triangle, growing JS arrays), then `see` (`src/empire/lights/shared/look.ts`,
  0.6 of `emit`'s), `createGround`, `joinNavs`. Each `foesOf` still makes every foe again (many times a frame; 225 ms of
  a 15 s sail); caching it needs the callers to treat foes as read-only.
- Spikes while sailing, 20 to 45 ms: the ship director's `findBerths`/`planningField` on the 1024 chart, `stepStructure`
  (`archSteps`, `pack`), `syncShape` on `grew`.
- The ground picture `heightRT` at 4096² with depth (128 MB on the card) on the big chart.
- A new game still makes the near sea (0.8 s: islands 0.38, the town maker 0.22); a worker for it is the next step.
- The smaller start costs (stream step, mist field, first shapes) not touched.

### Tests run (through `tools/turn.sh heavy`)
Typecheck clean; eslint clean on every changed file. vitest: src/render/worldmap(.test, -near), src/terrain (with the new
noise.test.ts), src/world/big/near-keep.test.ts, src/app/near-keep.test.ts, src/world/big/no-throw/001-010,
src/life/lights/opening/before, src/life/lights/fighting (wonder-guns, foes-same), src/empire/lights/fighting,
src/life/mischief, src/life/lights/finds: all pass. `src/app/lights.test.ts` "the fire built up (Round A)" fails
(expected 529 > 1257) on 52d431bb as well as here.

### Traps
- The JS heap's peak is mostly uncollected garbage; read the live size a second later, or `--alloc s` without `-all`.
- `tex.needsUpdate = true` is needed before `initTexture` for a DataTexture with no data, or nothing is allocated and the
  copies go nowhere (the map came out black).
- zsh does not split `$files`; use xargs.

### Asks
- **Director / Platform: the Free game fetches 108 Empire chunks** (above), on lights/main before this branch. Derek's
  rule "it can't crash the main Little City" holds on memory (28 MB heap, 195 MB graphics, unchanged), but the code is
  downloaded and parsed. Finding which static imports pull `src/ui/lights`, `src/life/lights` and the sea acts into the
  app entry (likely the `*.system.ts` / `*.act.ts` discovery in `src/life/discover.ts` and `src/app/main.ts`) is its
  own order.
- Whoever owns the shell's tests: `src/app/lights.test.ts` "the fire built up" fails on lights/main.
- Render: `heightRT` 4096² on the big chart (128 MB), and `MeshBuilder.emit`'s garbage (frozen file) if the contract may
  be opened.
