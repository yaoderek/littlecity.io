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

4. An edit is local (`src/resolve/districts.ts`, used by the game on maps wider than 48). The world is
   split into DISTRICTS: land and built columns within 4 of each other are one (a bridge or pier joins
   two), each owning the water nearest it up to 8 out. Each district is resolved as a town of its own:
   its pieces only, its own land (the rest open sea), and a scan box round it that the rules and facts
   that scan the map, and the ships' "edge of the map", read instead of the map (`SCAN_X0…` and
   `withScanBox` in `@/core/grid`; the whole map on the island, so the 48 digests stay identical).
   An unchanged district keeps its plans; the plans are joined (maps unioned, walking graphs side by side
   with their indices moved on). Ids are block seqs and seeds are cell keys, the same whatever the
   partition. What differs from a whole-map resolve, on purpose: each landmass is a town of its own, with
   its own caps (residents 64 → 253 over four towns, a cloud, a kite, a balloon per landmass, sailboats
   where the whole map had none). Test: `src/resolve/districts.test.ts` (after random edits the cached
   result equals a fresh resolve; the joined walking graph is whole). A district's occupancy arrays span
   only its own keys (arrays held by the plans 321 → 102 MB).
5. Stress world: **`/?size=256&seed=5&towns=4&dense=4`** stands the 2,118-block bench town on four
   landmasses (8,528 blocks, 10 landmasses).

**Numbers** (this Mac, headless Chromium on the shared GPU; phone = 390×844 at 3×, CPU slowed 4×):

| 256 world, seed 5, 4 grown towns (1,721 blocks) | whole-map resolve | districts |
|---|---|---|
| load to first town (desk / phone) | 4.4–5.3 s | 3.3 s / 3.6 s |
| an edit in the page, game.edit (desk / phone) | 35 ms | 16 ms / 77 ms |
| the ghost while hovering, game.preview (desk / phone) | (whole shape, ~35) | 4.3 ms / 24 ms |
| longest frame in the 0.8 s after an edit (desk / phone) | | 133 ms / 400 ms (the dressing landing: next) |
| an edit in Node: shape / dressing | 95–103 / 346 ms | 9.7 / 31 ms |
| first resolve in Node: shape / dressing | 0.2–0.3 / 3.0–3.2 s | 0.17 / 0.6 s |
| frame at doorway, town, landmass, whole world (desk and phone) | 60 fps | 60 fps |
| pan, D held 2 s / fly, F and W | 60 columns / 60 fps | same |
| JS heap in the page | 750–840 MB | 950–1,070 MB (next) |
| people | 401 | |

Stress world (8,528 blocks), an edit in a bench-town district, Node: shape 21 ms, dressing 44 ms; the
same town alone on its island: 13 / 28 ms (`npm run bench`). Free build: `npm run bench` before and
after this branch the same within noise (Node shape 12.8 / 12.3 ms, browser shape 10.7 / 9.5, dressing
18.3 / 16.7, 14 draw calls and 585,621 triangles both, 59.5 fps both).

6. Life follows the view (`src/life/focus.ts`): on a big map the walkers (the cap) are the residents of
   the homes nearest the middle of the view, chosen again when the view moves on 32+ columns.
7. The ships' sea field on a big map is worked out a tile at a time as ships ask (`lazySeaField`, same
   numbers: `src/rules/life/sea-field.test.ts`): the frame where a dressing lands 133 → 100 ms (desk).

**Open** (by what a player feels): the frame where a dressing lands is still ~100 ms on desk (the
whole-world dressing handed to life and the view: crowd re-routing, `waterMask` and lane fields over the
whole sea, troop patrols); the page's heap is 1.0–1.4 GB (`tools/oneworld-look.mjs --heap` samples it;
not yet read); big worlds are not saved (codec still 48).

## Not yet sized (known)
- Saves and share codes still assume 48 (`src/world/save.ts` limits, land section indices). A big world
  is not saved yet; the debug address never writes the player's town.
- Empire's lattice code (`src/empire/sea`, `src/render/sea`, `src/life/empire`) keeps its 48s: it goes away.
