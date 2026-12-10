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

**Next**
2. A generated 256 world with several landmasses and four grown towns, at a debug address, with the
   Empire map controls and fly mode: commit "One world: playable".
3. Locked land. 4. Make it good to play at size (edit cost, load, pan/zoom, people).

## Not yet sized (known)
- Saves and share codes still assume 48 (`src/world/save.ts` limits, land section indices). A big world
  is not saved yet; the debug address never writes the player's town.
- Empire's lattice code (`src/empire/sea`, `src/render/sea`, `src/life/empire`) keeps its 48s: it goes away.
