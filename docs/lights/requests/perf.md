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

**Before and after in one browser, the same minutes of a busy Mac** (`edit.mjs --base ../wt-lights-x-perf-base`:
the trunk 203c7251 and this branch served one after the other; 15 houses each; steady life 1.0–1.2 ms in all
four, about twice a quiet machine's: every number here is about twice what Derek's Mac gives):

| ms (median / worst) | town before | town after | chains before | chains after |
|---|---|---|---|---|
| the edit | 26.2 / 38.2 | 16.9 / 34.4 | 31.0 / 46.8 | 19.8 / 32.9 |
| the edit and its frame | 29.9 / 42.3 | 21.2 / 38.4 | 35.1 / 53.0 | 23.8 / 38.9 |
| worst frame's work in the 2 s after | 49.3 / 249.5 | 24.9 / 91.5 | 48.3 / 263.5 | 23.1 / 101.7 |
| frames over 33 ms of work (15 houses) | 16 | 4 | 16 | 2 |
| steady life / render | 1.1 / 0.7 | 1.0 / 0.6 | 1.2 / 0.8 | 1.1 / 0.7 |
| the scene up (s) | 21.5 | 13.8 | 17.2 | 12.6 |

**On a quiet Mac** (separate runs, steady life 0.4–0.5 ms): town before, 20 houses: edit 18.6 / 26.8, edit and
its frame 21.6 / 30.2, worst frame after 52.5 / 280.6; town after (run `fix3`): 9.5 / 20.2, 12.5 / 27.6,
21.1 / 86.3. The worst of each is the first house of the session (code not yet warm) and, about 1.8 s after the
fifth house in both scenes, the first big ship leaving the player's pier (see Left).

**Profile** (town, ten houses 0.7 s apart, the page's CPU): busy 1,534 → 1,033 ms; the edits 198 → 102 ms, the
dressings 206 → 143, life's syncs 124 → 46, garbage collection 81 → 30. Top self time before: the collector 81,
querySelectorAll 80 (the hand buttons, every frame), three's needsUpdate 54, getBoundingClientRect 42,
findBerths 42, the crowd's follow 28, content keys' mix 27, seaField 25 (the whole sea's field, every edit).
After: querySelectorAll 73, getBoundingClientRect 34, the collector 30, follow 24, findLinks 17 (the dressing's
look), the drawing's item visit 15, three 14, poolmesh 13. By owner after: render 105, three 92, people 74,
rules/life 59, resolve/facts 47, life/lights 46, gen 41, empire/lights 39.

**In Node** (`npm run perf:edit`, ms of CPU, town): the shell's look 15.8 → 3.5, the dressing 55.5 → 29, all
82 → 41. `see()` on the budget's town 1.01 → 0.68 ms. Free build: `node tools/digest.mjs | shasum` identical
(11b2ee234e9d…) after every change; `npm run bench -- --no-browser` resolveShape 10.9–12.0 before, 11.2–11.8
after, resolveDressing 24.5 before, 23.2 after (noise either way).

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
9. **`see()` keeps the chains' links** while the producers and the walking graph are the same (the look after
   an edit reads the last dressing's graph): 0.9 ms of the edit in the page.
10. **Checks**: `npm run perf:edit`, the CPU-clock budget test.

## Left, and whose

- **The district's dressing** is still 15–17 ms in the page for the home district (81 × 85 columns): a long tail
  of rules (picnic, creepers, street lamps, rowboats, passing sails, buildNav, beaches, courtyards). Logic.
- **The joined plans** (`joinShapes`, `joinDressings`, `joinNavs` in `src/resolve/districts.ts`) copy every
  district's maps and re-base every walking link of the world on every edit: about 2.5 ms and 5 MB a house.
  An incremental join (a district's re-based graph kept while its offsets stand) is Logic's.
- **`setDressing`** visits every prop of the world on every dressing (4 ms; `src/render/index.ts`
  `syncDressing`): Look/render's. The terrain layer's hash walks all 256 chunks on every edit (0.8 ms).
- **A ship leaving a berth** searches the whole sea once per sea (86–115 ms the first time, was 230–280; kept
  after). A Dijkstra over every column to every map edge: to go under a frame it must be sliced over frames or
  bounded. Life (ships, `src/life/ships/visit.ts`, `src/rules/life/ship-routes.ts`).
- **The hand buttons** (`src/empire/jobs/hand.ts` `obstacles`) query the page and read six boxes every frame
  (querySelectorAll and getBoundingClientRect, the top of the profile: about 0.2 ms a frame and a forced
  layout). Jobs.
- **The first house of a session** is about twice the rest (code not yet warm): 34 ms with its frame on a busy
  Mac.
