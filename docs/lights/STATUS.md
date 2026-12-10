# The Lights: run log

Plan: `docs/superpowers/plans/2026-12-09-little-empire-lights-swarm.md`.
Design: `docs/superpowers/specs/2026-12-09-little-empire-lights-design.md`.
Newest at the bottom.

## Stage 0 — Foundation (started 2026-12-09, evening)

| Owner | Branch | State | Last known |
|---|---|---|---|
| Engine | `empire/oneworld` | building | one world playable at 256 (`/?size=256&seed=5&towns=4`), an edit at island cost (9.7 ms), life follows the view; next: the designed world, the `?empire=1` shell, the light hook |
| Look | `empire/calm` | building | sea clutter removed; flicker measured with the clock running; next: the calm sea on one world, the mist, the flat map |
| Light | `lights/0-light` | building | started: great and small lights, the masks, the gate on edits |

Also running: the boats-and-docks fixer (`empire/harbour`), engine-independent.
Stopped and kept unmerged: the lattice branches (`empire/onemap`, `empire/fly`,
`empire/bugbash` after round three, and the first build's feature branches).

Previews: `:5198` the one-world engine as it stands (the Engine owner's
worktree); `:5199` the old stitched build (retired).

Gate 0 needs: the three owners' rows done, joined on `lights/main`; the art
director's scores on the mist, the sea, the map and the light's edge; then Derek.

**Joined (2026-12-09, 17:15)** on `lights/main` (worktree `wt-lights`): `empire/oneworld` (with `lights/0-light`) + `empire/calm`, no conflicts. Typecheck clean; 138 tests pass (light, the big world, districts, app, translations); a smoke run of `/?empire=new&seed=7` shows the landing lit in the mist, no page errors.

| Owner | State | Notes |
|---|---|---|
| Light | done | 28 tests; full mask 1.5 ms, an edit 0.03 ms |
| Engine | done except the boat (left to Stage 2) | an edit 16 ms in the page on a full 256 world; Free build's digest identical; open: a 100 ms frame when an edit's decoration lands, memory about 1 GB, 3 s load |
| Look | mist and flat map in; still to report | flicker check on the one world, nav and fly checks retargeted, frame times |
| Art director | scoring | report to `docs/lights/art-0.md` |

**Derek pinged for Gate 0** with the preview on `:5198` (`/?empire=new&seed=7`).

**Gate 0 passed (2026-12-09, about 17:30).** Derek played the empty world: "world 0 is pretty solid i like it". He asked for one change, done on the trunk: in Empire a right click (no drag) erases again; a right drag still turns the view.

Stage 0's Look owner finished after the join and is merged: mist, flat map, `nav-check` 39/39 and `fly-check` clean on one world, 60 fps at every zoom. Open: `tools/sea-flicker.mjs` is not at zero (the town's own smoke, oars and gulls crossing the water; the shore's pencil lines while panning); the art director's Stage 0 report is still to come (`docs/lights/art-0.md`); the boat waits for Stage 2; a 100 ms frame when an edit's decoration lands; the lattice code is still in the tree (to be removed at Stage 1's join).

## Stage 1 — Chapters 1 and 2: Landfall, Staying (started 2026-12-09, about 17:40)

Trunk `lights/main` at 16984e83. Contract: `docs/lights/CONTRACTS.md`, Stage 1.

| Owner | Branch | State |
|---|---|---|
| Rules | `lights/1-rules` | building; first cut (`Stage 1: the rules' first cut`) awaited by the other three |
| Town | `lights/1-town` | building |
| Interface | `lights/1-interface` | building |
| Jobs | `lights/1-jobs` | building |

Gate 1 needs: the four joined; the lattice code removed; the art director on what Stage 1 drew; then Derek plays landfall to the flag.
