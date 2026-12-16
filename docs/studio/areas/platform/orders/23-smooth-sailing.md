# Platform 23 Smooth sailing: no hitch over 50 ms      (core)
Branch: `studio/platform/23-smooth`   Worktree: `prague/.context/wt-studio-platform23`   From: lights/main (latest)   Port 5393.
Model: Opus 5.5. No hard turn cap; commit as you go. Beside you: World 10b (the land's generation and colour, the towers'
look) and Fighting 16 (Red Sails pairs). Never touch their worktrees.

## Why
Derek: the game must be playable and smooth ("you gotta do what you gotta do to improve performance"). Platforms 17–22
(read their Results) fixed memory and the crash. What a player still feels: hitches while sailing. Measured left: the
sea lane worked out over the whole chart; `growShapes` / `stepStructure` slices of 30–57 ms; a first-sight stutter when
new ship meshes are made (Fighting 15: 59 frames over 25 ms at first sight of a patrol); 2–4 frames over 25 ms per 300
mid-fleet-fight.

## The goal
Sailing at full speed (`tools/empire-speed.mjs --sail/--fast`) through home → highlands → Grey Court waters, a fleet fight
(`ready=grey-patrol`), and first sight of a patrol: **no frame over 50 ms after the first 3 s**, frames over 25 ms under
1%. Measure before and after each change on built games at ×1 and ×2; profile with `tools/profile-tree.mjs`.
Ideas: sea lane per region, lazily; time-slice `growShapes`/`stepStructure` under a per-frame budget; warm the new ship
kinds' meshes and shaders at an idle moment after the start (patrols, Red Sails brigs, the kraken, towers); find GC
churn per frame (`tools/page-memory.mjs --alloc`).

## Hard requirements
Free build unchanged (`78d81893…`), its speed not worse; the full digest unchanged unless the drawn world is identical
(say why); `tools/free-graph.test.ts` passes. Nothing looks different (before/after pictures in `.context/platform-23/`,
opened). Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution.
Write the Result: numbers before/after per route, what changed, what is left, Asks.

## Result

Branch `studio/platform/23-smooth`, from d9a94d88. Commits 9df3c40c (castles, sea masks, big pieces packed in parts,
compaction), 1ceeb157 (the frame's spare time shared), 0497a331 (a harbour ship's way in in steps, far silhouettes and
pieces wait, still pools packed a slice at a time), the look's two small commits, then the tools and this Result. Nothing
merged, pushed or published. Free digest `78d81893…` and the full digest `be24a23f…` the same after the work (nothing the
world is made from was touched; `castle.lib.ts` finds the very same castles, see below).

**The goal is not met.** Long JS frames while sailing are fewer and shorter, but frames over 50 ms remain (a few per
15 s), and frames over 25 ms are 2 to 3 % of the highlands' and Grey Court's, not under 1 %. What is left is below, with
whose code it is in.

### How it was measured
Built games (`vite build --minify false`): `.context/p23/dist-before` (d9a94d88), `.context/p23/dist-after`. Port 5393,
1440 × 900, `--quality 0`, `tools/empire-speed.mjs --sail ahead,400 --fast 6 --settle 3 --seconds 15` (sailing starts 3 s
after the first frame; every frame after it counted), the patrol `--scenes grey-patrol --sail ahead,100 --seconds 20` (her
own helm into the patrol: first sight and the fight). Two readings: **JS per frame** from the CPU profile
(`--profile-sail`, `tools/profile-tree.mjs --frames 0`; the profiler's sampling makes them somewhat larger than real), and
**frame gaps** (vsync steps, and the graphics card is shared with other sessions all through: load average 4.5 to 5).
The same build moved a lot from run to run (what a district, the fight or a gull does differs by timing), so pairs run
back to back are given.

### Numbers (×1)
| route | reading | before | after |
|---|---|---|---|
| home → open sea (fast) | JS frames over 25 / over 50 / worst | 14 / 2 / 72 ms; 14 / 1 / 63 | **2 / 0 / 36; 6 / 0 / 35** |
| | frame gaps over 25 / over 50 (of ~870) | 69 / 6; 27 / 2; 29 / 2 | 23 / 0; 3 / 0; 7 / 0 |
| highlands (Crag Sound, fast) | JS frames over 25 / over 50 / worst (of ~1250) | 50 / 3 / 71; 59 / 2 / 111 | **29 / 2 / 86; 24 / 1 / 52** |
| | frame gaps over 25 / over 50 (of ~800) | 127 / 5; 111 / 2; 115 / 5 | 90 / 3; 53 / 1; 40 / 1 |
| Grey Court waters (fast) | JS frames over 25 / over 50 / worst (of ~1150) | 36 / 8 / 73; 24 / 3 / 61 | 39 / 9 / 146 (a collection of 81 ms); 32 / 2 / 75 |
| | frame gaps over 25 / over 50 | 97 / 6; 61 / 4; 27 / 2 | 47 / 1; 59 / 1; 65 / 3 |
| grey-patrol (first sight and the fight) | JS frames over 25 / over 50 / worst (of ~1550) | 80 / 16 / 184; 27 / 1 / 51 | 23 / 5 / 81 |
| | frame gaps over 25 / over 50 (of ~1100) | 144 / 14; 42 / 2 | 52 / 7; 128 / 4 |

Home is now smooth. The highlands' long frames about halved. The Grey Court and the patrol are within the noise: what
is left there is mostly the pieces below that cannot stop part way. In the paired patrol run the fight itself was
different (at 6 s her ships were in the thick of it in the after run: three's per-draw setup, rings, `projectObject`).

**×2** (`--dpr 2`, new): highlands and Grey Court sailing are bound by the shared graphics card at ×2 with quality 0
(median gap 33 ms before and after, 250 to 330 of ~550 frames over 25 ms in both): no reading of the JS was possible.
Free and the start: first frames unchanged within the noise (home 2.2 to 2.9 s in both).

### What changed
1. **Castles** (`src/rules/life/castle.lib.ts`, `src/life/people/garrison.system.ts`): the garrison's sync looked for
   every castle on the chart and its gate through every node of the joined walking graph, at each dressing (17 to 25
   ms, 17 times in a highlands sail). Groups now merge a pass at a time (the same castles: boxes only grow, so the end is
   the same), a gate looks only at the graph's passage nodes inside the castle's box (kept per graph), and with no
   garrison or rider in the dressing nothing is looked for. Full digest the same (L36 and L37 read it).
2. **Sea masks** (`src/rules/life/ship-routes.ts` `maskOf`): a field borrowing a recent one's tiles compared the two
   masks column by column (a million on the chart, 10 ms a field); now four at a time, a column at a time only in a word
   that differs. Same tiles (new test, aligned and not).
3. **A harbour ship's way in, in steps** (`ship-routes.ts` `graphSteps`, `arrivalSteps`; `src/life/ships/visit.ts`):
   the search of a harbour's window was 40 to 60 ms in the frame her visit began. The search now pauses every 6,000
   columns, and on the big chart her way in is worked out a step an update while her berth's turn waits (no other visit
   begins meanwhile); her way out's search pauses too. The very same voyages (new tests: any number of steps). The
   island's harbours plan whole as before.
4. **Big pieces packed in parts** (`src/render/pool.ts` `packSteps`, `putPacked`; `src/render/index.ts`
   `stepStructure`): a wonder's drawing (up to a million vertices) was packed for its pool in the frame it finished (32
   to 40 ms). It is packed 32,768 vertices a step and goes in whole once packed: the same bytes (test); the old drawing
   shows until then.
5. **Compaction** (`pool.ts`): sent the whole pool to the card again (a big chunk's pool, tens of MB, one
   `bufferSubData` of 50 ms); now only from the first vertex that moved.
6. **Still pools** (`pool.ts` `fitSteps`, `index.ts` `fitStill`): Platform 22's packing of a still chunk pool was one
   piece of 37 to 40 ms; now one array at a time, 131,072 vertices a step, a frame each, given up if the pool changes
   meanwhile. The same result as `fit` (test).
7. **One frame's spare time, shared** (new `src/render/frame-work.ts`, `frameBegins` first in `main.ts`'s frame): the
   big world's work that may wait had its own budgets (life's share of a dressing 5 ms, chunks streamed 5, pieces built 6,
   …) and in a busy frame all of them ran at once. Each now asks what is left of the frame's 12 ms and waits for a later
   frame if nothing is (at most 2 frames in a row, so all of it goes on): life's share of a dressing, the chunks streamed
   in, the pieces built a step at a time (render and a far district's sync), still pools packed, far silhouettes. The
   rules' look at a dressing (10 to 18 ms in one piece) starts only with 10 ms left, waiting up to 20 frames. Free:
   nothing reads it (its rebuild budget is as it was).
8. **A far district's silhouettes** (`index.ts` `syncFar`, `stepFar`): a district worked out while she sails drew the
   silhouettes of the chunks it changed in that frame; now a few a frame in the spare time, from the shape as it is
   then. The start and an edit draw them at once as before (17's lesson: the colossus must not be missing).
9. **Tools**: `tools/empire-speed.mjs --dpr 2`; `tools/profile-frames.mjs` (each long JS frame and its parts) and
   `tools/profile-culprits.mjs` (what the long frames were made of, by how often).

Not done from the ideas: the sea lane per region (it did not show among the long frames of these routes); warming the
new ships' meshes and shaders: no new shader program or texture showed at first sight in these runs (every ship and
figure is drawn in the shared pools with the one material; the patrol's meshes are made in the scene's own start).

### Pictures (opened)
`.context/platform-23/` in this worktree: `before-` and `after-` `{home,highlands,grey-court,survey,free}.png` (8 s after
the first frame, still), `compare-*.png` (before above after). Survey: 0 pixels differ; Free: 5; Grey Court and the
highlands: sea sparkles only. Home: the opening's camera is a little further along its move in the after picture (timing);
the land, the wreck, the river and the trees are the same.

### What is left (measured, JS in a long frame, profiled)
- Generators' single steps, which cannot stop part way: an arch's one cell (`archSteps`, 15 to 37 ms), a whole house or
  shipyard (`buildHouse` 24 ms, 17 ms), `MeshBuilder.build` of a big piece (13 to 25 ms). Town maker / gen code.
- A chunk's terrain row on a mountain (`terrainRows`, 13 to 21 ms; a row is already one strip).
- Single steps of a far district's shape (`resolveShapeSteps`: the shipyard rule's `find`/`onBridge` 24 to 31 ms, up to
  39 ms) and its `commit` / `joinDressings` (5 to 8 ms).
- The rules' look `see` (`src/empire/lights/shared/look.ts`, owner Platform), 10 to 18 ms in one piece each dressing:
  `countWants`, `restaff` (`greenCols` walks every block of the chart into a set of strings), `discover`'s
  `playerContents`, `findLinks`, `findProducers`, each a whole-chart walk for the player's few things.
- Collections: 14 to 81 ms inside frames (the garbage of the steps above).
- In the fight: three's per-draw `setup` (VAO checks) and `projectObject` with many things in view (10 to 27 ms); the
  dynamic pool growing by half (`drawItem` → `grow`, 19 ms).
- The frame she takes the helm (67 to 117 ms: the chunks within SNAP built at once).

### Tests run (through `tools/turn.sh heavy`)
Typecheck clean; eslint clean on every changed file. vitest: `tools/free-graph.test.ts`, `src/render/pool` (new:
compaction sends only what moved, packed in parts = put, fitSteps = fit and gives up on a change), `poolmesh`, `stream`,
`frame-work` (new), `rebuild-budget`, `src/rules/life/sea-graph` (new: a way in in any number of steps, a search that
pauses), `sea-field` (new: borrowed tiles), `ship-routes`, `berths`, `sea-lanes-kept`, `src/life/people`, `src/life/ships`:
all pass. `node tools/digest.mjs`: free `78d81893…`, full `be24a23f…`. `perf:edit` not run (no edit path changed). No
world-making file touched, so no-throw/opening were not run.

### Traps
- Frame gaps on this Mac are the shared graphics card's as much as ours, and at ×2 with quality 0 they are nothing but
  that. Read JS per frame from the profile, and pairs.
- A whole-frame budget only helps work that can stop: most of what is left is one piece each (a generator step, a rule
  step, the look). Splitting those is the next step, not more budgets.
- `new Uint32Array(buffer, offset, n)` throws on an offset that is not a multiple of 4, even for n = 0.

### Asks
- Director: an order (Platform) to make the rules' look work in steps (or skip the far districts it does not own), and
  one for the garbage made while sailing.
- World / Look (town maker): generator steps that stop within a few ms (an arch cell in parts, a house in steps,
  `MeshBuilder.build` of a big piece in parts), and `terrainRows` by half rows; and the shipyard rule's `find`/`onBridge`
  step.
- Director: judge sailing smoothness on Derek's Mac rather than here; this Mac's numbers moved by ±50 % between runs.
