# World 17b Rock, not steps      (core)
Follows World 17 (merged). Same builder, same branch.

## Derek
Asked for: "Sharp mountain ridges instead of stepped domes". The ridges are right: real summits, saddles and valleys. But near by the slopes are still
a stack of level layers with a line along each, like a cut cake (`pictures/17-after-helm-ridges.png`), so it still says "steps".

## What the player gets
Wherever the land is steep and bare, it is **drawn as rock**: slanted faces and buttresses running down from the crest, gullies, broken ledges, scree at the
foot, snow lying in the hollows and on the lee side. Lines follow the fall of the rock, not the level. Gentle green land, beaches and all she can build on
stay as they are. Beside the game's trees and houses it must look like one hand drew it.
- **Only the picture changes.** The ground's levels, what can be built, where ships and shots stop, and every save stay as they are, so **old Empires get it too**.
- Where somebody builds on or digs into such a slope, the ground there is drawn as ground again, with no gap at the join.
- It should cost less to draw than the steps do (fewer faces, fewer lines): show the numbers. Near and far must match as she sails in: nothing pops.
- The Free game's picture does not change.
Pictures at full size from the helm at rest and at the horizon, from the town, close by a cliff, at the join with a building, and at night.

## Rules
As World 17, and `docs/studio/WAVE-2026-12-22.md`. Heavy commands through `tools/turn.sh` only.

## Result
Done 2026-12-24 on `yaoderek/empire-mountain-ridges`. Not merged, not pushed. A trial merge with `lights/main` has no conflicts.

**What the player sees.** Steep bare land is slanted rock: buttresses and gullies down the fall, pencil lines down each face, and snow that
lies in the hollows, on gentle faces and on the lee side while ribs stand bare. The rock's foot spills over the grass it meets.

**How.** `src/gen/terrain/crag.ts` lays one sheet through the middles of the columns: the smoothest surface that rounds to their own levels,
roughened along the fall. `src/terrain/steep.ts` says which land: rock ground with two levels of difference within three columns.
- **Only the picture changes.** Levels, building, where ships and shots stop, and saves are untouched. Old Empires get it too.
- **Built on or dug:** that column is ground again, near and far, with the rock closed round it (tested: no open side in the sheet).
- **Near and far are the same triangles** (tested), so the rock does not change as she sails in.
- Boulders no longer land on this rock (they lay half sunk in it).

**Numbers** (the same land drawn both ways)
| corners drawn | steps | rock |
|---|---|---|
| near, five ranges, new land | 31.1M | 13.2M (−58%) |
| near, five ranges, old land | 31.8M | 12.3M (−61%) |
| far, whole chart, new land | 1093k | 1169k (+7%) |
| far, whole chart, old land | 1061k | 1317k (+24%) |
| making the near ground, new land | 14.3 s | 6.4 s |
| making the far land, new land | 0.34 s | 0.47 s |

**The far land costs more, not less**: its flat steps were already joined into large rectangles. Frames at 2560x1440: median 16.7 ms,
95th percentile 16.7–16.8 ms, steps and rock alike, in `ridges` and `survey`. One run each: first frame 6.2 → 4.8 s and 9.2 → 7.7 s.

**Scenes.** `ridges` (mouse up for the skyline) and new `rock-houses`: twelve houses and a tower built into the Hanging Crags, a notch dug.

**Pictures** (`docs/studio/areas/world/pictures/`): `17b-before-` and `17b-after-`: `helm`, `horizon`, `town-view`. Also `17b-after-`:
`houses-in-the-rock` (the join, close by the cliff), `night`, `old-empire` (the old land, not a real player's save).

**Checks.** Passed: crag (new), terrain, stream, tile-build, shader variants, decoration rules, ready scenes, `save-before-ridges`, lands (full),
`tools/free-graph`; types; lint; Free digest `a3a8703f…`; `tools/starts.mjs`: no page errors. No new player words.

**Shared files changed.** `src/render/{index,stream}.ts`, `src/render/tiles/tile-build.ts`, `src/render/shaders/surface.ts` (Empire only),
`src/gen/mesh.ts` (pattern 42), `src/gen/terrain/terrain.gen.ts`, `src/rules/decoration/D24.wild-ground.rule.ts`, `tools/ridge-cost.main.ts`.

**Not done, and to know**
- Green cliffs keep their steps, as ordered (gentle green land stays), and so do slivers of rock under three columns wide and broad bare flats.
  One such stub shows at the waterline in `17b-after-horizon`.
- Very far off, where a column is about a pixel, the map's coarse tiles still use the old blocks. I did not film a sail in from there.
- No new kind of scree was made: the stones at the foot of a cliff are the ones there were.
- The wider Empire tests were not run here: run the gate.
