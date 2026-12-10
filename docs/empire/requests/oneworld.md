# One world (branch `empire/oneworld`)

Empire runs on ONE bigger world: one grid, one game, one resolver, one life, one view, exactly like
the sandbox island but larger, with parts of it locked. Decided by Derek; this is the foundation.

## Running note (newest first)

**Done**
1. Size as data, to 256 (commit "One world: the map's size is data..."). `SIZE_X`/`SIZE_Z`/`COLUMNS`/
   `CHUNKS_X/Z`/`KEY_LIMIT` in `@/core/grid` are live bindings set by `setMapSize(n)` (16–256).
   Keys: `(x & 63) | (z & 63) << 6 | y << 12 | (x >> 6) << 18 | (z >> 6) << 20`: bits 0–17 are the old
   layout, so on a 48 map every key is the number it was; `± 1 << 12` still steps a level. Every raw
   decode (`& 63`, `>> 12`, `x | z << 6 | y << 12`) outside the grid now goes through key/keyX/keyY/keyZ;
   module-level copies of the size are live; literal 48s in resolve, rules, life made SIZE_X/SIZE_Z.
   The town maker and the island generators stay 48-only on purpose (they are run inside 48 windows of
   the big world and stamped).
   Proof Free build is untouched: `node tools/digest.mjs` (every scenario's shape, dressing, meshes,
   parts, walking graph, share code; islands of gen 1 and 2 for seeds 1–40; grown towns 1–12):
   **identical, all 422 lines**, before and after. Core, resolve, terrain, world tests: 34 files green.
   `npm run bench` before/after: queued (the GPU turn queue is long).

2. Playable (commit "One world: playable"). `npm run dev`, then **`/?size=256&seed=5&towns=4`** (any seed;
   `towns=0–12`). `src/townmaker/oneworld.ts` stamps 8–12 islands from the island generator across a 256
   sea (the town islands as generated, the rest drawn at 0.55–1.45 their size, 7+ columns of water
   between any two) and grows towns with the town maker on the 48 island, moved onto the big map (seed 5:
   10 landmasses, 1,721 blocks, 940 structures; 0.7 s). The ordinary game runs on it: one game, one
   resolver, one life, one view. Empire's map controls (`src/ui/nav.ts`: drag, wheel, WASD, Q/E, H home)
   are on (`InterfaceHost.mapControls`); fly mode (F) works across the whole world with no change to its
   code. Never saved; the player's own town is never written; New island leaves for the plain game.
   Renderer: zoom keeps meaning "48 columns in the view's height" (`MAP_DEFAULT`), the widest view fits
   the whole world, clip planes follow the view (Empire's sea reach) on maps over 48, the grounding
   picture grows with the map (to 4096, 2048 on phones), the map-edge cut follows the size.
3. Locked land. `LandGate` in `src/world/world.ts` (set for the world open now, like the size): each
   column's territory (each landmass and the sea nearest it) and the open ones; `canApply` refuses the
   player's pieces, floors, edge pieces, erasing and land shaping there with "that land is not yours yet"
   (the game's own refusal ghost and shake); damage and repairs go on. Only territory 1 is open; **U**
   opens the territory under the middle of the view. Test: `src/world/land-gate.test.ts`.

**Numbers so far** (this Mac, 1440×900, headless, shared GPU):

| 256 world, seed 5, 4 towns | |
|---|---|
| load to first town | 4.4–5.3 s |
| an edit in the page (game.edit: shape + geometry) | 35 ms median, 57–60 worst |
| an edit in Node: shape / dressing | 95–103 ms / 346 ms median (the whole map's sea passes) |
| first resolve in Node: shape / dressing | 0.2–0.3 s / 3.0–3.2 s |
| frame at doorway, town, landmass, whole world | 16.7 ms (60 fps) at all four |
| JS heap | 750–840 MB |
| people | 401 |
| pan (D held 2 s) / fly (F, W) | 60 columns / 60 fps |

**Next**
4. Make it good to play at size: the edit (dressing a frame later costs ~350 ms on the whole map),
   heap, first load, many people; then the phone page.

## Not yet sized (known)
- Saves and share codes still assume 48 (`src/world/save.ts` limits, land section indices). A big world
  is not saved yet; the debug address never writes the player's town.
- Empire's lattice code (`src/empire/sea`, `src/render/sea`, `src/life/empire`) keeps its 48s: it goes away.
