# Platform 18 Never crash: the start's memory spike, and the Free game free of Empire code      (core)
Branch: `studio/platform/18-never-crash`   Worktree: `prague/.context/wt-studio-platform18`   From: lights/main (`1de33fd8` or later)
Model: Opus 5.5. Browser: yes, one, port 5393, only through `tools/turn.sh gpu`. About 150 turns, stop at 180.

## Why
Derek, 2026-12-15: the Empire "instantly crashed my laptop just trying to play the game … the speed and performance
pass is pretty critical." And: "even when we go live on this, it can't crash the main Little City performance."
Platform 17b (read its Result, `17b-speed-the-rest.md`) cut graphics memory 835 → 575 MB on a ×2 screen. Left, measured
by the director on `1de33fd8` at ×2: JS heap peaking at 616 MB in the first seconds (garbage made at about 1 GB a
second by the start: `MeshBuilder.emit` in `src/gen/mesh.ts`, `see` in `src/empire/lights/shared/look.ts`,
`createGround`, `joinNavs`), the page as a whole about 1.3 to 1.4 GB resident then. And the Free game (no `?empire`)
fetches 189 scripts, 108 of them carrying Empire code (the app entry holds `src/ui/lights/town.ts` and the sea acts).

## The work (the director's calls)
1. **The start's heap spike.** Bring the JS heap peak of a fresh `?empire=new&seed=7` at ×2 under 300 MB and the page's
   resident peak under 900 MB. You may open `src/gen/mesh.ts` (the director lifts its freeze for this order) to stop
   its per-triangle arrays (typed buffers grown by doubling, reused between builds), as long as every mesh it builds
   is byte-identical (the full digest `node tools/digest.mjs | shasum` must stay what it is before your change, and
   the Free line `78d81893…`). Then `see`, `createGround`, `joinNavs`, and spreading the start's dressing over frames
   so garbage is collected as it goes, not piled up.
2. **The Free game loads no Empire code.** Open the Free game (no `?empire`) in the built game and list what it fetches
   (`tools/page-memory.mjs --chunks`). Make every Empire module load only when `?empire` is in the address: find what
   pulls them into the entry (static imports from `src/app/main.ts`, `src/ui/interface.ts`, the content globbing of
   systems and actions) and turn those into dynamic imports behind the Empire's boot. Free build's behaviour and its
   digest unchanged; its first download smaller. Add a test (or a tool check run by a test) that fails if a Free
   entry chunk carries `src/empire`, `src/life/lights`, `src/world/big` or `src/ui/lights` code.
3. **A low-memory check.** Run the Empire at ×2 in a browser started with a JS heap cap (`--js-flags=--max-old-space-size=512`)
   for 2 minutes of the start, sailing and building: it must not crash. Record the result.

## Hard requirements
1. Free build unchanged: digest `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`; its memory and speed not worse.
2. Nothing looks different: before and after pictures of home and open-sea and the Free game's opening, in
   `.context/platform-18/`. Open them.
3. Targeted tests only; typecheck via `tools/turn.sh heavy npm run -s typecheck`.

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, the Results of Platform 17 and 17b, `tools/page-memory.mjs`.

## Result (write it at the end of this file)
Before and after: heap peak, resident peak, graphics, Free chunks fetched (count, Empire-carrying count, first
download size), the capped-heap run; what changed; pictures; what is left; tests; Asks.

## Result

Branch `studio/platform/18-never-crash`, from 0de719a1. Commits 444ed497 (mesh builder), the whole-map tables, the look's walks,
the clipped terrain, a9a4383c (Free without Empire code), the tools, then this Result. Nothing merged, pushed or published.
Free digest `78d81893…` before and after every commit; the full digest `be24a23f…` before and after; every byte of every
mesh of the 321 scenarios the same (new `tools/mesh-bytes.mjs`, all seven buffers, old builder against new).

Measured on built games (`vite build --minify false`; `.context/dist-before` = 0de719a1, `.context/dist-after`), port 5393,
1440 × 900 at ×2, `?empire=new&seed=7`, 30 s sampled every 0.5 s, before and after interleaved. The heap's peak is noisy
(GC timing), so several runs:

| | before | after |
|---|---|---|
| JS heap peak (runs) | 824, 672, 702 MB | **359, 369, 365 MB** (one earlier after-run 276) |
| JS heap live after a collection | 188 to 191 MB | 181 to 186 MB |
| renderer resident peak | 1209, 858, 796 MB | **607, 643, 667 MB** |
| GPU process resident peak | 242 to 289 MB | 247 to 251 MB |
| graphics memory | 575 to 580 MB | 575 MB |
| ArrayBuffers made in the first 20 s (`--big-buffers 1`) | about 11 GB (5.2 GB in 3 s from one table alone) | about 3 GB, nearly all untouched 1 MB tables |
| Free game: scripts fetched at once | 192, 111 carrying Empire code | **119, 4** (the four seams, below) |
| Free game: first download (`--minify false`) | 8.2 MB, 2.33 MB gzipped | **6.1 MB, 1.66 MB gzipped** |
| Free game memory | heap 26 MB peak, graphics 194 MB, renderer 209 MB | heap 18 MB, graphics 195 MB, renderer 125 MB |
| capped heap `--max-old-space-size=512`, ×2, 120 s: start, 28 houses built a second apart round her fire, then sailing 200 columns | no crash, heap peak 315 MB, renderer 573 MB | **no crash**, heap peak 182 MB, renderer 543 MB |
| the same capped at 256 MB | | **no crash**, heap peak 171 MB, renderer 523 MB |

Resident under 900 MB: held. Heap peak under 300 MB: not held (about 360 MB, half of before); the live heap is 185 MB, the
rest is garbage between collections. Under a capped heap V8 collects sooner and the game stays at 170 to 185 MB.

### What changed
1. **The mesh builder** (`src/gen/mesh.ts`, the director lifted its freeze): typed buffers grown by doubling instead of JS
   number arrays; no arrays made per triangle or vertex (no `order` arrays, no sub-options in `quad`, the quad's normal
   into a kept scratch, the normal matrix kept in place, `add` reads another builder's buffers without copying). Values are
   rounded to the buffer's type as written, exactly as `build()` rounded them. Not done: reusing buffers between builders
   (there is no end-of-life call on a builder; `build()` copies out the exact size).
2. **The biggest find, not in the order: whole-map tables made per call on the 1024 chart.**
   - `src/gen/terrain/terrain.gen.ts` `groundOf`: its corner notes (11.5 MB) were made for every few rows of a streamed
     chunk, about 5 GB in the first 3 s. Now a page of 4096 at a time, made when first asked; off-table answers as before.
   - `src/resolve/facts/content-keys.fact.ts`: four 4 MB tables a district; now the scan box's, reading 0 outside it as
     the whole-map table held.
   - `src/resolve/facts/lib.ts` `columnDistance`: a filled 2 MB grid a call (five a district); now the box's (the unused
     `grid` field dropped from its interface).
   - `src/rules/life/sea-lanes.fact.ts` `distanceField`: a filled 16 MB field a lane; now only where an obstacle of the box
     reaches, `reach` elsewhere.
   - `src/rules/life/ship-routes.ts` `lazySeaField`: the 16 MB field is filled a tile at a time as tiles are worked out.
   - `src/resolve/districts.ts` `clip`: no fill of water (0) into a new table (1 MB touched a district).
   - `src/life/mischief/ground.ts` `createGround`: no 4 MB land table or 8 MB span array; land read from the terrain
     (rounded as the Float32Array did), spans in a Map of the columns with something solid.
3. **Walks over the whole world without a pair a piece** (`forEach`): `see` (`src/empire/lights/shared/look.ts`), `spentIn`,
   `findPieceYards`, the districts' sorting of pieces.
4. **The Free game loads no Empire code.** `src/app/main.ts` imported 30 Empire functions and `src/ui/interface.ts` the whole
   Empire interface; `src/life/discover.ts` globbed the Empire's systems eagerly. Now:
   - new `src/app/lights-main.ts` gathers every Empire name the shell and interface use; main.ts fetches it with
     `await import()` only when `?empire` is in the address (`L`), and hands the interface `lightsKit`
     (`createLightsUi`, `LIGHTS_REFUSED`, `refusedByMist`);
   - `src/life/discover.ts`: Free systems eager, `src/life/lights/**/*.system.ts` lazy, fetched by `loadContentShows()` (the
     Empire's boot already awaits it);
   - **the check**: `tools/free-graph.mjs` follows the entry's static imports and eager globs; `tools/free-graph.test.ts`
     fails if any module reached is under `src/empire`, `src/life/lights`, `src/world/big`, `src/ui/lights` or is
     `src/app/lights*`, except four named **seams** that Free code reads on purpose and that import only types:
     `src/life/lights/empire.ts`, `src/life/lights/work/hooks.ts`, `src/life/lights/ships/hooks.ts`, `src/world/big/chart.ts`.
     The test also checks the seams still import nothing but types.
   - `src/parts/lights/*.part.ts` still come into Free through `src/gen/discover.ts` (barracks, work-yard; six small
     modules). They are not in the order's list and are registered parts; left.
5. **Tools**: `tools/page-memory.mjs` prints the live heap after a collection, the array buffers each sample, the workers'
   heaps, `--alloc` by function, `--big-buffers mb` (every big typed array made, by where), and the Free first download's
   size with `--chunks`. `tools/low-memory.mjs` (the capped-heap run). `tools/mesh-bytes.mjs`. `tools/empire-speed.mjs`
   has a `free` scene.

### Pictures (opened and compared)
`.context/platform-18/` in this worktree: `before-` and `after-` `{home,open-sea,free}.png`, and `compare-{home,open-sea,free}.png`
(before above after). The same scenes. In the first open-sea pair the after shot has two thin dark strokes on the water;
the second pair (`compare-open-sea-2.png`, 6 s in) shows them in the before shot too: floating spars, not a change.

### What is left (measured)
- The heap's peak, about 360 MB at ×2 (live 185 MB). Garbage left, by function (sampled): Map/Set iteration elsewhere
  (`next`, about 0.65 GB in 12 s), `see`'s other parts (`countWants`, `greenCols`, `ruinedStructures`), the town maker's
  `rectFree`, `layStrand3`, the sea field's `depthOf`, `Math.hypot`'s own allocation in the mesh builder (kept: a
  replacement would round differently), the vertex pool's `sync`.
- Per district, five whole-map 1 MB `Uint8Array`s that are never filled (mostly untouched pages, so cheap in resident
  memory): shipyard-scenario facts and `quayColumns` in `src/rules/life/berths.fact.ts`.
- Spreading the start's dressing over frames: not done.

### Tests run (through `tools/turn.sh heavy`)
Typecheck clean; eslint clean on every changed file. vitest: src/gen (mesh, gen, soft, terrain), src/resolve/facts,
src/resolve/districts*, src/rules/life (sea-field, sea-graph, ship-routes, berths, waterway), src/life/boats,
src/life/mischief, src/empire/lights/{shared,sea,home}, src/life/runtime, src/life/life, tools/free-graph.test.ts, src/app/*,
src/world/big/no-throw/001-010 and src/life/lights/opening/before: all pass but four that fail the same on 0de719a1 (checked by
putting its `src` back): `src/app/lights.test.ts` "the fire built up" (529 > 1257), and `src/app/lights-ready.test.ts`
"night", "trader" and "raid-cannon" (2 to be 1, 3 to be 4).

### Traps
- `ps` resident and `backingStorageSize` count untouched calloc pages differently: a whole-map table never written costs
  next to nothing resident but still counts against V8's external memory.
- A `/**/` inside a glob string reads as a block comment to a naive stripper (tools/free-graph.mjs strips only comments at
  line starts).
- The heap's peak moves by 100 MB from run to run; compare several.

### Asks
- Director: the heap peak under 300 MB needs a further pass on the garbage above (its own order).
- Whoever owns the ready scenes: `lights-ready.test.ts` night, trader and raid-cannon fail on lights/main (0de719a1).
- Whoever owns the shell's tests: `src/app/lights.test.ts` "the fire built up" still fails on lights/main.
- Look or Platform: whether `src/parts/lights` parts should also leave the Free game's first load.
