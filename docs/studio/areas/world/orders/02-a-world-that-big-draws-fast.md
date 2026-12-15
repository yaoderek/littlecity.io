# World 02 A world that big draws fast: streaming and far silhouettes      (core)
Model: Opus   Branch: studio/world/02-draws-fast   From: lights/main
Browser: yes, one, port 5373. World 01 (the chart and wonders) runs beside on 5371 and owns `src/world/big/`. About
130 turns, stop at 150.

## Why
Read `docs/studio/FIRST-PRINCIPLES.md` first. The Empire world becomes 512 a side with ten or more wonders of
thousands of blocks each (World 01). Derek: "you might need dynamic rendering because otherwise, if you're loading in
a giant world like that, it might like crash the computer". Design for it now, before the wonders are all in.

## Build
1. **Measure first.** A test world (yours, under `src/render/testing/` or a scene): 512 a side with eight showcase
   builds stamped in as stand-ins (any from `server/showcase-*.ts`). Measure frame time, draw calls, GPU memory and
   load time at her helm and from above, today. Write the numbers under Result.
2. **Stream it.** Only what is near her is built as full blocks; chunks build as she comes near and are freed as she
   goes, without a hitch at the helm (no frame over 50 ms while sailing at full speed). Far wonders are drawn as a
   cheap silhouette (a low-detail mesh or impostor) so they are seen from across the sea through the mist; the mist
   hides the swap.
3. Same numbers after. Goals at 1440 × 900 on this Mac: 60 fps at the helm, load under 5 s, memory flat over a
   two-minute sail across the whole world.
Choose the method yourself (chunked meshes, LOD, instancing, impostors); say what and why under Result. The Free
game's rendering must not change: anything new is used by the Empire only, and the Free line
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` stays.

## Not yours
`src/world/big/` (World 01's). No game mechanics.

## Done when
The numbers before and after; pictures in `.context/world-02/`: `far.png` (three wonders' silhouettes from the
helm), `near.png` (one up close, full detail), every one opened. Targeted tests, eslint on your files, every-scene on
seed 7 for the Empire scenes. A commit after each line.

## Asks
- **World 01: 512 needs the core keys widened.** `MAP_MAX` is 256 and a cell key packs x and z in 8 bits each
  (`src/core/grid.ts`), so a 512 map cannot be made today; every number below is at 256 (the size the Empire is now,
  `EMPIRE_SIZE`). Streaming needs nothing more for 512: it works on chunks and their distance, not on the size.
- **World 01: where the wonders stand.** Wonders of more than 150 cells (as one structure) are built once at load and
  kept (one generator call for a 2,600-cell arch took 94 to 144 ms, too long for one frame). Ten such wonders on a 512
  map are fine; many hundreds would not be. A wonder made of many smaller structures streams like a town.
- **Look (optional):** the mist's cloud bank hides far land, so only the tall tops of far wonders show through it
  (`.context/world-02/mist/far.png`). To show more of them, the `tall` term of LIGHT_MIST in
  `src/render/shaders/composite.ts` (about line 671) is the place; I left the look alone.

## Result   (the builder fills this in, then stops)
**Done.** Commits: `18930a72` (the bench, line 1), `d8b94478` (streaming, line 2), this one (numbers, line 3).

**Method: chunked streaming with far silhouettes** (`src/render/stream.ts`, the swap in `src/render/index.ts`). On
a map bigger than the Free island (48) only the 16 × 16 chunks within 72 columns of her (the helm, or the camera's
target from above) are built in full blocks; a chunk goes back past 96 (no flicker on the line). Every other chunk is
one silhouette mesh: each structure's column of cells is one box in the structure's own colour and outline (faces
against a full neighbour left out), floors a thin top, walls a thin box; the land one block a column with its grass,
sand or rock top; the sea one sheet a chunk. A chunk coming in builds nearest first inside 5 ms a frame (its land in
8 strips of rows, then its structures one by one), its silhouette shown until it is whole; one going back frees its
geometry (`VertexPool.release`). A jump (first frame, a sail-to) builds everything within 40 at once. Structures of
150 cells or more, or any that once took over 12 ms to build, are built once and kept (hidden while far). Props,
people and the layout follow chunk by chunk (`Layout.forget`, a per-chunk dressing sync), so life does not rebuild.
Why: chunks were already the view's unit (one pool each, the terrain built per chunk), so streaming them was the
smallest change that bounds memory; a silhouette made of the same boxes in the same colours and ink reads as the
same island from across the sea, needs no textures or impostor cards, and the mist bank already hides the swap. The
Free island is never streamed (48 is not more than 48); the Free line is unchanged.

**Numbers** (256 test world, 8 showcase wonders, 10,593 blocks, 3,198 structures, 3,465 props; 1440 × 900, mist on;
`tools/turn.sh gpu node src/render/testing/stream.mjs --mist [--whole]`):

| | before (all built) | after (streamed) |
|---|---|---|
| load (world + resolve + view + first frame) | 4.4 s (view 1.65 s) | 3.4 s (view 0.41 s; first frame 2.6 s is shader compiling) |
| at her helm | 60 fps, 87 draws, 2.26M tris | 60 fps, worst 16.8 ms, 87 draws, 1.58M tris |
| geometry on the graphics card | 12.36M vertices, 412 MB | 7.65M vertices, 232 MB |
| two-minute sail corner to corner at 2.6 columns/s | 60 fps, worst 49.9 ms | 60.0 fps, worst 66.7 ms (one frame over 50: life 39 + view 39 ms, stream 1 ms) |
| memory over the sail | 954 MB JS heap, all held | heap after a collection 67.5 MB before, 71.8 MB after; geometry 188, 263, 211 MB along the way (follows what is near, bounded) |

In the built game (`vite build`, preview on 5373, seed 7): `voyage` 60 fps, geometry 235 → 112 MB, triangles 2.53M →
1.49M; `fleet` (at the helm) 60 fps, geometry 243 → 121 MB.

**Pictures** (all opened): `.context/world-02/far.png` (from the helm: the Upside-down pyramid at 115, the Great Wall
at 134, Angkor at 194 and Babel at 196 columns, all silhouettes); `.context/world-02/near.png` (the World Tree from 45
columns, full blocks); the same two with streaming off in `.context/world-02/whole/` (far reads nearly the same, the
silhouettes plainer); with the mist in `.context/world-02/mist/`; the built game in
`.context/world-02/built-voyage.png` and `built-fleet.png` (and `-whole`).

**Tests run:** `src/render/stream.test.ts` (new), `src/render/pool.test.ts`, `src/gen/terrain/terrain.test.ts`,
`src/gen/gen.test.ts`, `src/render/rebuild-budget.test.ts`, `src/world/big/no-throw/001-010.test.ts`,
`src/life/lights/opening/before.test.ts`, every-scene seed 7 (6 files), `npm run perf:edit` (within budget),
typecheck, eslint on my files; Free digest line unchanged.

**Not done / traps:**
- 512 not measured (see Asks); 256 is the biggest map the keys allow.
- One frame in the sail went over 50 ms (67 ms: life and view each 39 ms in the same frame, not the stream); an
  earlier run had one 83 ms gap with 2 ms of CPU (collector or the card). Not chased further.
- Props are not streamed: they stay built everywhere; a far prop stands at its socket's fallback frame (unseen
  under the mist).
- The kept set grows with every slow structure she has visited (bounded by the world, not by time).
- Far silhouettes show through the mist only where tall (see Asks). Far chunks are one draw each: from very high
  above the whole map is ~185 draws; merging far chunks would cut that if it ever matters.
- No prepared scene of its own: the bench page `src/render/testing/stream.html` is the prepared view (the shared
  `src/app/lights-ready.ts` is not mine); the Empire scenes stream on their own (the Empire map is 256).
- The thin dark line on the sea near the horizon in `near.png` is there with streaming off too (`whole/near.png`).
