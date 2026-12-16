# Platform 21 The big land, fast again      (core)
Branch: `studio/platform/21-big-land`   Worktree: `prague/.context/wt-studio-platform21`   From: lights/main (latest)   Port 5393.
Model: Opus 5.5. No hard turn cap; commit as you go. Beside you: Fighting 14 (kraken), Slice 04e (bread). Never touch
their worktrees.

## Why
World 10 (read its Result: `docs/studio/areas/world/orders/10-a-real-world.md`) gave the Empire a real world: 2.7× the land
columns beyond the near sea, 3.3× the cliff faces, mountain ranges to level 16. Derek wants that world AND speed ("the
game crashed my laptop", "high quality bar"). The cost, measured by World 10 on built games, base → after:
first frame home/open-sea/colossus 2.33/3.90/3.97 → 2.51/4.24/4.19 s; sailing frames over 25 ms 30–57 → 86–87, over
50 ms 4–6 → 12–13; live heap at ×2 206 → 247 MB; graphics at ×2 577 → 630 MB.

## The work
Take back at least the whole cost, without thinning the land (the world's look must not change: before/after pictures
of the chart, the survey, and the helm in three regions must match):
1. Profile sailing past the new highlands and the Grey Court (`tools/empire-speed.mjs --sail/--fast --profile-sail`,
   `tools/profile-tree.mjs`) and the start; find what grew with the land (World 10 suspects: terrain built per chunk with
   more faces, the district split and castle-finding on large landmasses, far silhouettes of tall land).
2. Stream terrain by distance: far land as a cheaper silhouette (fewer faces: merge cliff faces of a column run, drop
   faces hidden behind higher land), near land in full; the survey/high-eye path (`liftOf` in `src/render/stream.ts`)
   kept.
3. Memory at ×2 back to at most 577 MB graphics and 206 MB live heap (`tools/page-memory.mjs`), and no crash at a 256 MB
   heap cap (`tools/low-memory.mjs`).

## Hard requirements
Free build unchanged (`78d81893…`), its speed and memory not worse; `tools/free-graph.test.ts` passes; the full digest's
Empire lines may change only if the drawn world is identical (say why). Pictures in `.context/platform-21/`, opened.
Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the
Result: numbers before/after, what changed, what is left, Asks.

## Result

Branch `studio/platform/21-big-land`, from f8c8d656. Commits 07fd9903 (memory), 7a703c75 (sailing), the low-memory tool, then
this Result. Nothing merged, pushed or published. Free digest `78d81893…` and the full digest `be24a23f…` the same before
and after every commit: no world is made differently (nothing the world is made from was touched).

Measured on built games (`vite build --minify false`): `.context/p21/dist-base` = 3b6809b1 (before World 10),
`dist-before` = f8c8d656 (World 10 merged), `dist-after4` = this branch. Port 5393, 1440 × 900. Other sessions loaded the
Mac all through (load average 5 to 18): read the pairs, not single runs.

### Memory at ×2 (`tools/page-memory.mjs`, 40 s)
| | base (3b6809b1) | before (World 10) | after |
|---|---|---|---|
| open-sea: graphics peak | 582 MB | 616, 635 MB | **567, 572 MB** |
| open-sea: vertex buffers on the card | 161 MB | 206, 214 MB | **150, 151 MB** |
| open-sea: live JS heap after a collection | 207 MB | 249, 250 MB | **167 to 172 MB** |
| highlands (the Crag Sound): graphics peak | (no scene) | 785 MB | **684 MB** |
| highlands: live JS heap | | 447 MB | **191 MB** |
| Free `?seed=7`: heap live / graphics | | 15 / 198 MB | 15 / 198 MB |

- `tools/low-memory.mjs --cap 256`, ×2, 90 s (home, 22 houses, then sailing): **no crash**, heap peak 177 MB.
- The same capped at 256 MB but starting in the highlands and sailing through the mountains: **crashes, before and
  after** (before at 25 s, after at 36 s; uncapped the heap there climbs 190 → 340 MB in 25 s of sailing). Not met: see
  What is left.

### Sailing (JS per frame from the CPU profile, `--sail ahead,400 --fast 6`, 15 s)
| | before | after |
|---|---|---|
| grey-court: frame gaps over 50 ms | 11 | **5** |
| highlands: frame gaps over 50 ms | 16 | **5** |
| grey-court: JS worst frame | 92.5 ms (first run), 79.9 | 85.3, 71.5 |
| colossus (World 10's measure): JS median / p95 / over 50 | 6.2 / 24.2 / 5 | 6.6 / 24.9 / 6 (two later runs: gaps over 50 ms 13 → 8) |

At the colossus the land is not what the frames pay for (its spikes are big pieces built, `stepStructure`, and districts
worked out, `growShapes`): it is about as before. Where the land is (grey-court, highlands) the long frames halved.

### The start (first frame)
Unchanged within the noise: home 2.74 / 3.05 before against 2.79 / 3.10 after in the same pairs, open-sea 4.53 / 4.77
against 4.54 / 4.98, colossus 4.29 / 4.87 against 3.98 / 5.21. The far land is made faster (Node, all 4096 chunks: 199 → 139
ms), but that time was never the start's growth. **Not taken back**; see What is left.

### What grew with the land, and what changed
1. **Every dressing kept every dressing before it alive** (`src/resolve/dressing-delta.ts`). A dressing's delta held the
   dressing before it, which held its own delta, and so on: the whole history of the world's joined dressings, each with
   a joined walking graph of every dressed landmass (one node a land column), stayed for the whole game. World 10's big
   landmasses made each of those graphs big. The delta now holds the one before weakly (the view that still shows it
   holds it). This is the live heap's 80 MB at open-sea and 250 MB in the highlands.
2. **Joined walking graphs share links** (`src/resolve/districts.ts` `joinNavs`): a district's graph that lands at the
   same place in the next join brings the same moved link objects, and the first is not copied at all (links are never
   changed once made). 59 MB of joined graphs alive in the highlands became 11 MB, and the join is cheaper.
3. **The far land with fewer faces, the same picture** (`src/render/stream.ts` `farTerrain`): tops joined into rectangles
   of one level and ground, sides into runs along their cliff. Every unit of every face is where it was with the same
   colour, pattern, ink and normal (the shader draws them from where they are in the world); `stream.test.ts` holds it
   against the old drawing column by column. Seed 7: 2.55 M → 1.14 M vertices (63 → 28 MB a copy, on the card and in
   the page).
4. **Pools packed tight** (`src/render/pool.ts` `fit`, called in `src/render/index.ts`): the far land's pools, filled once,
   kept a third of spare room for good; a whole chunk built in strips too. About 20 MB on the card.
5. **Sailing past mountains**:
   - a town set while a chunk comes in (a far district worked out) built that chunk's whole land in one frame (20 to
     40 ms on a mountain) and threw its strips away; it is now left to its strips while its land is the same, and the
     strips' last step uses the town as it is then;
   - a row a strip (`ROW_STRIPS` 16): two rows of stacked terraces were up to 16 ms;
   - the far land is drawn again only when its land changes, not whenever a piece in its chunk did, and each chunk's land
     hash is kept while the island is the same object (it hashed every column of the chart on every town set). The land
     hash now takes in the ring round the chunk, so a side at a chunk's edge follows a neighbour's change (it did not).
6. Tools: `tools/far-cost.mjs` (the far land's vertices, room and time in Node), `tools/low-memory.mjs --url --retained`
   (what is alive that was made since she set sail).

### Pictures (`.context/platform-21/`, opened)
`before-` and `after4-` `{highlands,grey-court,warm-banks,survey,home}.png`, `-map.png`, `-map-near.png`, and
`compare-*.png` (before above after). The helm in the three regions, the survey over the whole chart (the far land of every
chunk: 34 pixels of 1.3 M differ) and the builder's map near home are the same; what differs is the sea's sparkles, the
rain and drifting spars. The chart itself is painted from the world, which nothing here touches (digests the same).

### What is left (measured)
- **Highlands memory**: graphics 684 MB, the vertex buffers 267 MB: the near land in full. A mountain chunk is about 75 k
  vertices, 94% of them its tops, split up to 64 times where rock meets grass (`splitTop`, `ROCK_DEPTH` 3, per-vertex
  colours from noise): the look itself. Fewer would change the look; a cheaper vertex (26 bytes) or dropping the pools'
  page-side copy is renderer work.
- **The capped highlands run crashes**: what grows while sailing there (`--retained`): the joined shape's maps (`unionInto`,
  36 MB), joined walking graphs' node maps (16 MB) and two joined dressings alive at once (the newest and one other, not
  found: the heap snapshot is too big for `tools/heap-paths.mjs`' JSON string), `meadowFor` (7 MB).
- **The start**: `riverField` over the whole chart (64 to 84 ms, made with the first chunk), the sea lane over the whole
  chart (`laneOf` → `seaLane`, 135 ms in the first frames; `distanceField` grew with the land), the far land 94 ms,
  `mistField` 130 ms. A window round the rivers (as Platform 19b's `riverFieldNear`) and a joinable sea lane are next.
- While sailing: `warmIsland` (52 ms once, the whole chart's materials), `growShapes` and `stepStructure` slices of 30 to
  57 ms, `joinShapes`' map copies (100 ms over 15 s).

### Tests run (through `tools/turn.sh heavy`)
Typecheck clean; eslint clean on every changed file. vitest: `src/render/stream`, `src/render/pool` (new: fit), 
`src/resolve/districts` (new: joined graphs), `dressing-delta`, `districts-lazy`, `districts-far`, `districts-lend`,
`tools/free-graph.test.ts`: all pass. No world-making file touched, so no-throw/opening were not re-run; no fingerprint
re-taken.

### Traps
- A chunk's pool's GPU buffers are sized by its capacity, not its count: a pool grown by halves keeps up to a third spare.
- `pdiff`-style inclusive sums double count recursive names; read `tools/profile-tree.mjs` trees.
- The governor drops the quality level after ~20 s in these headless runs, which halves the canvas: compare graphics at
  the same level (the peak is at level 0).

### Asks
- Director: the highlands' memory (above) needs a Render order (vertex size, or the pools' page-side copies) or a Look
  decision on the rock tops' split depth; and a Platform order for what grows while sailing there and the start's three
  whole-chart works (rivers, sea lane, mist).
- Whoever owns life's sync: two joined dressings stay alive at once; finding the second holder halves what is left of
  the joined graphs.
