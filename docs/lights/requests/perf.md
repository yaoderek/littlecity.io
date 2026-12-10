# Perf: running note (placing a block in Empire)

Branch `lights/x-perf` (worktree `wt-lights-x-perf`), cut from `lights/main` at 203c7251. Owner: Perf.

**The target** (Derek's M5, 1440p at 1x): in `?empire=new&ready=town` and `?empire=new&ready=chains`, a house
placed by the landing: the edit plus its frame at or under 20 ms (25 at worst), no frame over 33 ms in the two
seconds after, steady frames at 60 fps with life at or under 2 ms and render at or under 8 ms. Free build
exactly as before (`node tools/digest.mjs | shasum` identical; its bench no slower).

## How it is measured

- **In the page**: `.context/perf/edit.mjs` (kept in the worktree's `.context/`, not committed):
  `tools/turn.sh gpu node .context/perf/edit.mjs [--scenes town,chains] [--edits 20] [--profile 10] [--tag x]`.
  Opens the scene, settles 7 s, 3 s of steady frames (life and render from `__lc.costs`, each frame's own work
  from a wrapped `requestAnimationFrame`), then a house at twenty free cells nearest the fire through
  `__lc.edit`, two seconds apart: the edit's own time, the next frame's work, the worst frame's work and the
  worst gap between frames in the two seconds after; then a CPU profile across ten more edits and of 2.5 s
  steady (raw `.cpuprofile` files beside it; `top.mjs`, `kids.mjs`, `long.mjs`, `within.mjs` read them).
  Long animation frames (over 100 ms) are listed with the scripts in them.
- **In Node**: `npm run perf:edit` (`tools/edit-cost.mjs --check`): the same scenes opened as the shell opens
  them, twelve houses by the landing, each part the shell runs for an edit timed on this thread's CPU clock:
  `resolve` (the game's edit and the district resolve), `look` (lights, field, the rules' `see()`), `dress`
  (the district's dressing), `dressed` (the rules' look at it), `mist` (the view's field patch). Fails over
  budget (ms of CPU in Node, medians: 9, 6, 36, 4, 2, all 52; Node runs this code about a third slower than
  the page). `--prof <dir>` profiles only the measured edits, `--alloc <dir>` samples where they allocate.
- **The rules' budget** (`src/empire/lights/budget.test.ts`): `see()` under 3 ms on the 2,000-block town, now on
  this thread's CPU clock (`tests/helpers/cost.ts`), not wall time: it failed under load at 3.9 ms for work that
  takes 0.7.

## Numbers

| | before (trunk 203c7251) | after |
|---|---|---|
| town: edit (median / worst) | 18.6 / 26.8 | (see the final table) |
| town: edit + its frame | 21.6 / 30.2 | |
| town: worst frame in the 2 s after | 52.5 / 280.6 | |
| chains: edit | 21.6 / 48.0 | |
| chains: edit + its frame | 25.2 / 56.0 | |
| chains: worst frame in the 2 s after | 56.1 / 279.2 | |
| steady life / render (both) | 0.5–0.6 / 0.3–0.4 ms | |
| Node, town: look / dress / all | 15.8 / 55.5 / 82 ms | 4.3 / 29 / 42 ms |

(The "before" frame after the edit was not the slow one: the dressing came a frame later, 45–77 ms.)

## What each fix was

1. **Facts of a district world are the districts' own, joined** (`src/resolve/joined.ts`; land use, orchards,
   roofs, berths, meadow): the joined plan's facts started empty, so `see()` worked out the land's uses of the
   whole 256 world on every edit (10 ms), a house's roof the whole world's content keys, the harbour the whole
   world's berths, the sheep the whole world's meadow. Now each district's value, asked in its scan box where
   its dressing asks it too. Tested equal to the whole world's (`joined.test.ts`). Node look 15.8 → 4.1 ms.
2. **Water mask** without a kinds look-up per column (same bytes).
3. **A district's dressing**: `findBerths` skips lines of the map with no quay (262,144 steps with a closure
   each for a few quays); the fishing boats' lane is kept while its exact obstacle mask is the same; the
   picnic finds shade by column, not by asking every tree. Node dressing 37.8 → 28.9 ms.
4. **`see()`**: the columns near homes on a grid, not a Set (half of `see()`): 1.01 → 0.68 ms on the budget town.
5. **The harbour's ships** are checked again only when the sea's mask or the berths changed (a house ashore
   changes neither); sea fields compared four bytes at a time. About 5 ms of an edit's frames in the page.
6. **The dressing handed on** (`src/app/main.ts`, Empire only): a dressing that took over 6 ms to work out is
   given to the view, life and the rules in the next frame, so the dressing frame is two frames of 15–20 ms,
   not one of 45–57. Dropped if a newer edit came meanwhile.
7. **Ship route graphs**: each column's room read once, a typed queue (same graph, 80 → 52 ms in Node), and
   the last four graphs kept by field and start (a ship leaving the same berth on the same sea again).
8. **No garbage per column** in `columnDistance` (every distance fact) and in the rules' walks: allocation in
   an edit and its dressing 53 → 44 MB in Node (15–20 ms collections were landing in the frames after edits).
9. **Checks**: `npm run perf:edit`, the CPU-clock budget test.

## Left, and whose

- **The district's dressing** is still 15–17 ms in the page for the home district (81 × 85 columns): a long tail
  of rules (picnic, creepers, street lamps, rowboats, passing sails, buildNav, beaches, courtyards). Logic.
- **The joined plans** (`joinShapes`, `joinDressings`, `joinNavs` in `src/resolve/districts.ts`) copy every
  district's maps and re-base every walking link of the world on every edit: about 2.5 ms and 5 MB a house.
  An incremental join (a district's re-based graph kept while its offsets stand) is Logic's.
- **`setDressing`** visits every prop of the world on every dressing (4 ms; `src/render/index.ts`
  `syncDressing`): Look/render's. The terrain layer's hash walks all 256 chunks on every edit (0.8 ms).
- **A ship leaving a berth** searches the whole sea once per sea (100+ ms the first time). Life (ships).
