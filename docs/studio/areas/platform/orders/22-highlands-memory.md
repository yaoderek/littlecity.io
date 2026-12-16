# Platform 22 The highlands' memory, and the start's whole-map work      (core)
Branch: `studio/platform/22-highlands`   Worktree: `prague/.context/wt-studio-platform22`   From: lights/main (latest)   Port 5393.
Model: Opus 5.5. No hard turn cap; commit as you go. Beside you: World 11 (towers), Fighting 15 (navy). Never touch their
worktrees.

## Why
Derek's laptop crashed on the Empire (2026-12-15); "the speed and performance pass is pretty critical". Platform 21 (read
its Result, `21-the-big-land-fast.md`) brought open-sea memory under the pre–World 10 level, but: the highlands at ×2 still
take 684 MB graphics, and a 256 MB-heap-capped run that starts in the highlands and sails through the mountains still
crashes (at 36 s). And the start still works out the river field (64–84 ms) and the sea lane (~135 ms) over the whole map.

## The work
1. **What grows sailing in the highlands** (21's findings: joined shape maps 36 MB, walking graphs' node maps 16 MB, two
   joined dressings alive at once: find what holds the second; `tools/heap-paths.mjs` choked on the snapshot: make it
   cope, e.g. stream the snapshot or sample retainers). Goal: the capped highlands run (`tools/low-memory.mjs --url`
   `ready=highlands`) does not crash at 256 MB.
2. **Near land's vertex cost**: smaller vertex formats (packed normals/colours, 16-bit positions per chunk), or no
   page-side copy of each pool once uploaded; and the rock/grass top splitting: merge where it cannot be seen (21 says the
   splitting is the look: keep the look, judge by before/after pictures at the helm in the highlands and from above).
   Goal: highlands graphics at ×2 under 600 MB.
3. **The start's whole-map work**: river field and sea lane worked out only where needed at the start (near home), the
   rest lazily as she sails; the one-time `warmIsland` and `growShapes`/`stepStructure` slices over 30 ms spread.
4. No deleting of cut mechanics (not yet allowed).

## Hard requirements
Free build unchanged (`78d81893…`) and the full digest unchanged (`be24a23f…`) unless the drawn world is identical (say
why); Free speed and memory not worse; `tools/free-graph.test.ts` passes. Pictures before/after (helm in the highlands,
Grey Court, warm banks; the survey) in `.context/platform-22/`, opened. Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the Result: numbers, what
changed, what is left, Asks.

## Result

Branch `studio/platform/22-highlands`, from 6a5934bb. Commits e490ce87 (life's old plans, the heap tools), 6824184b (whole-map
tables a district), 06109347 (the card), c6866275 (the start), then this Result. Nothing merged, pushed or published, no cut
mechanic deleted. Free digest `78d81893…` and the full digest `be24a23f…` the same before and after every commit.

Measured on built games (`vite build --minify false`; `.context/p22/dist-before` = 6a5934bb, `.context/p22/dist-after`), port
5393, 1440 × 900 at ×2, `?empire=new&ready=highlands&seed=7`. The Mac was shared all through.

### Numbers
| | before | after |
|---|---|---|
| `low-memory --cap 256`, highlands, 90 s (15 houses, then sailing) | **crashed** at 46 to 51 s (heap 239 MB at 46 s) | **no crash**; heap 200 to 213 MB from the first sail to the end |
| the same uncapped, heap snapshot at 50 s: JS heap held (what counts against the cap) | 295 MB | **204 MB** |
| of it, old shapes and dressings kept by life's sleeping actors | 86.5 MB | 3.3 MB |
| array buffers' backing stores (outside the heap: page memory) | 1,554 MB | **1,181 MB** |
| graphics at ×2, peak (`page-memory`, 40 s) | 689 MB | **599 MB** |
| live JS heap at the end (`page-memory`) | 190 MB | 175 MB |
| chunk pools' room in the page (vertices) | 13.1 M for 10.8 M | 10.82 M for 10.80 M |
| Free `?seed=7` at ×2: heap live / peak, graphics | 15 / 21 MB, 198 MB | 15 / 21 MB, **195 MB** |
| home start: the river field | 58 ms inside the start (whole chart) | none in the start; about 19 ms in all, after it, group by group |
| home first frame (noise ±0.3 s) | 2.34 s | 2.31, 2.55 s |

### What changed
1. **Life's sleeping actors kept old plans** (`src/life/seen.ts`, nine behaviours and `boats/floating.ts`). A gull, a boat,
   a sheep keeps the shape or dressing it last read to see when a new one comes. Asleep far from the view it never reads
   the new one, so each kept a whole joined shape or dressing of the world alive (with its walking graph): this was 21's
   "two joined dressings alive at once" and more, 86 MB. They hold it weakly now (`seen`/`sawIt`): the same check.
2. **Whole-map tables a district** (`src/resolve/facts/cell.fact.ts`, `occupancy.fact.ts` and its four readers). `cellInfo`
   filled a 1 MB table of tops with −1 for every district (174 MB), now one the size of the scan box. `occupancy`'s
   structure table (up to 16 MB a district, 104 MB) was filled with −1: now stored one up (0 for none), so only touched
   where a block is, read through `structureOf(cell)`.
3. **The card** (`src/render/index.ts`, `pool.ts`, `poolmesh.ts`):
   - the heights' picture `heightRT` keeps its colour (written as 0, read by nobody) in one byte, not four: −48 MB on
     the big chart, −3 MB in the Free game;
   - on a map wider than the island its depth (the heights) is 16 bits: a step of 58/65535, under a thousandth of a level;
     every reading of it allows 0.02 or more. −32 MB. The island's is as it was;
   - a pool where nothing has a slot draws with one shared array of zero slots (`slotted`), its own from the first slot
     taken: −9 MB, and 2 bytes a vertex in the page;
   - a chunk pool that has stood still 3 s is packed tight (`fitStill`), the held ones that keep big pieces built far off
     too (a wonder 112 columns away held 2.07 M vertices with 1 M of room): −59 MB of page memory. Not on the card:
     those were never drawn.
4. **The start** (`src/gen/terrain/terrain.gen.ts`, `src/terrain/land.ts`, `src/resolve/districts.ts`):
   - on a big map the river field is filled in a group of rivers at a time (rivers whose windows would meet are one
     group, worked out over their box and 12 more), as a chunk's drawing asks for its box; one more group at each idle
     `warmTerrainChunk`; whole before a dab works the next field from it. The new test fills it chunk by chunk in a
     scattered order on three river maps and finds every column the same as the whole field;
   - `warmIsland` runs a part a poll (five parts) instead of one 43 to 53 ms piece.
5. **Tools**: `tools/heap-paths.mjs` reads a snapshot of any size (`tools/lib/heap-snapshot.mjs` streams it to a file and
   back into typed arrays) and gives `--top`, `--retained`, `--tree` (dominator tree), `--heap-only`, `--buffers`
   (backing stores by holder), `--props` with holders; `tools/low-memory.mjs --snapshot file --build s`;
   `tools/page-memory.mjs --pools` (each kind of pool's room and use, from the view's stats).

### Pictures (opened)
`.context/platform-22/` in this worktree: `before-`, `after-` (the card's changes) and `final-`
`{highlands,grey-court,warm-banks,survey,home}.png`, `free`, with `compare-*.png` and `compare-final-*.png` (before above
after) and `diff-final-survey.png`. The land, the towns and the chart are the same; what differs is the sea's dashes and
sparkles, floating spars and the storm's flashes (moving things; `diff-final-survey.png` shows only sea pixels). Free:
6 pixels of 1.3 M.

### What is left (measured)
- The sea lane over the whole chart (`laneOf`/`seaLane`, 5 ms in this home start, 29 ms after it; 21 saw 135 ms in other
  scenes), and the `growShapes`/`stepStructure` slices over 30 ms: not done.
- Graphics at 599 MB: under 600, thinly. Next: 16-bit positions per chunk (−6 bytes a vertex, about −40 MB). Not done:
  the generators lift details 0.001 to 0.002 over the surface under them (plaza motifs, house details), finer than a
  16-bit grid over a chunk with tall pieces, so layers could swap; it needs a grid sized to each pool's reach.
- Page memory still held a district: the clipped terrain (two 1 MB tables each, 346 MB counted, mostly never-touched
  pages), `isCountry`'s two tables and the content-keys cache (1 MB each), `mapEdge`'s recent distance fields
  (4 × 16 MB, one more of 16), `TOPS` (14 × 4 MB).
- The capped run's sail from the highlands reaches the north edge (799, 5) after about 20 s: a longer course through the
  ranges would try more of them.

### Tests run (through `tools/turn.sh heavy`)
Typecheck clean; eslint clean on every changed file. vitest: src/life/birds, boats, small, water, runtime, life;
src/resolve/facts, src/rules/decoration, src/rules/urban; src/render/poolmesh (new), pool, stream, slots; src/gen/terrain
(with the new lazy field test), src/terrain, src/resolve/districts, -lazy, -far; tools/free-graph.test.ts;
src/world/big/no-throw/001-010 and src/life/lights/opening/before: all pass. `perf:edit` not run (no edit path changed).

### Traps
- Runtime `getHeapUsage` is the JS heap only; the array buffers (here over 1 GB) are outside it and do not count against
  `--max-old-space-size`, but they are the page's memory: read both (`--buffers`).
- A WebGL attribute with no array reads the location's last generic value, which any program may have set: that is why
  the slots share an array of zeros instead of being left off.
- A held pool is never uploaded: its room is page memory, not card memory.

### Asks
- Look / Render: `heightRT` is 4096² on the 1024 chart (now 32 + 16 MB); 2048 would save 36 MB more but halves the
  grounding's texels a column. And the map (85 MB). Your call.
- Director: an order for the sea lane and the 30 ms slices, and one for the district tables left above.
