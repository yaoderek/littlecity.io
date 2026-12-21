# World 16 The map shows what you have found, with every place's name      (fix + core)
Branch: `w/world16` in worktree `/Users/yaoderek/conductor/workspaces/littlecity/worcester/.context/wt-world16`.   Port 5416.
Model: Opus 5.5. About 150 turns. Commit after each unit, no attribution lines.

## Derek, 2026-12-20 (his words)
"The map just kind of sucks. The red sails indicators show even when you haven't even discovered them yet. And the
other areas don't either. Every area should have a label, and when you've discovered it and zoom out, you should be
able to see the label of that area. For example, [once] you see Haverstock, you can see the label Haverstock on the
map; that would be very helpful. Also, these things should show up on the minimap."

## 1. Nothing undiscovered on the map
Every mark on the big map (zoomed-out view; `src/render/mapmarks.ts`, `src/render/worldmap-pass.ts`, the far tiles
under `src/render/tiles/`, the pins in `src/life/lights/fighting/pins/`) shows only once the player has discovered
it (seen it from the helm or uncovered its mist; use the game's existing explored/seen record, e.g. what the mist
and `discovery.system.ts` keep; "Seeing a wonder reveals it on the map" is Derek's approved rule). The Red Sails,
the Grey Court, the Iron Fleet, towers, towns, forts, wonders, lighthouses: hidden until found. Audit every mark
kind and list it in the Result with its rule.

## 2. Every place has a name, shown when found
Every named area (towns, e.g. Haverstock; foes' homes: the Red Fort/Red Sails, the Grey Court, the Iron City; the
wonders; the lighthouses; home with the town's own name; any named sea/island region the world already names in
`src/world/big/**`) gets a label on the map once discovered, in the map's own lettering (match the existing map
labels and the paper look; never a new style). Labels never overlap each other or her marks: when crowded at a
zoom, the less important hides first (home and wonders over towns over the rest). Readable at 1440×900 ×1 at every
map zoom where the place's mark shows.

## 3. The same on the helm's chart (the minimap)
`src/life/lights/sea/chart/chart.ts`: the same discovered-only rule, and the names of found places on it (small,
turned upright as the chart turns; only those inside the rim; never overlapping).

## Done when
- A fresh game's map shows only home and what is round it; after sailing to Haverstock its mark and name appear on the
  map and the chart; the Red Sails' marks appear only after they are seen.
- Prepared scenes: `ready=map-fresh` (map open, nothing far found) and `ready=map-found` (map open after Haverstock, the
  Red Fort and a wonder are found; and the helm chart near Haverstock). Tests for the discovered-only rule of every
  mark kind and the label crowding.
- Built-game pictures at 1440×900 ×1 in `.context/world-16/` (far zoom, mid zoom, chart), looked at honestly.
- The map's speed: `tools/map-speed.mjs` no worse than before (say both numbers). Lines through t(), nine languages;
  place names already go through the names code: reuse it.

## Yours to touch
`src/render/mapmarks.ts`, `src/render/worldmap-pass.ts`, `src/render/tiles/**` (labels only), `src/render/chart-window.ts`,
`src/life/lights/sea/chart/**`, `src/life/lights/fighting/pins/**`, the map's UI under `src/ui/` that draws map labels.
Not the helm, voyage or fleet (Sea 35) nor Missions/towns rules (Neighbours 09): Asks.

## Read
`docs/studio/HOW-TO-WORK.md`; the header comments of the files above.

## Result   (fill in, then stop)

**Done.** Branch `w/world16`. The big map and the helm's chart mark only what she has found, and every found place has
its name in the map's own lettering (600 12px ink on a paper edge; 10px on the chart), laid so no name covers another
name or a mark; when crowded the least hides first.

How: one rule for "found" (`src/render/maplabels.ts` `seenNear`/`placeFound`: explored ground, the mist's own record,
round the thing) and one label board (`publishLabels`/`resolveLabels`/`labelChoice`): the view's marks
(`src/render/mapmarks.ts`), the chain's rings (`src/ui/lights/finds.ts`) and the places and regions
(`src/life/lights/places/marks.show.ts`) each hand their names and mark boxes every frame the map shows; the view lays
them all at once by rank (home 0, wonders and lighthouses 1, towns and foes' forts 2, regions 3, places 4, finds 5)
and each writer reads back where its name goes. The chart lays its own names the same way (`layChartNames`: upright,
wholly inside the rim). Home's name is "Home" (`chart.home`, nine languages, from the glossary).

**Every mark kind and its rule now** (before → now):
- Map, view's marks (`marksOfMask`): home and her own great lights: always. The boat: always. Finds (wreck, ruin,
  timber, beacon, lit beacon; the chain's lighthouses and the wonders are finds): when the rules say found, unchanged
  (seen; "Seeing a wonder reveals it on the map" kept). Town: was smoke over the mist for an unmet one (all towns from
  chapter 4) → banner and name once met or its island explored (10 columns). Smoke: never drawn now. Raid's longship:
  was anywhere → explored within 6. Fort (Red Sails' fort): was seen or "noticed" → explored within 8 (taken: always).
  Assault's sails: were anywhere → explored within 2. The goal star: was always → explored within 6. Nation smudge
  ("heard of"): was drawn on the mist → never (heard of is not found).
- Map, chain rings (`finds.ts`): a find lighthouse's ring when found, unchanged; a fort's lighthouse (the Star
  Fortress) was ringed with swords from the start → only once explored within 10. Great tower: when found, unchanged.
- Map, places (`marks.show.ts`): guarded places (outposts, armed watchtowers, raiders' camps) were always marked red
  → only once marked (chart bought, hermit), done/taken, or explored round them (box half-width, 5 to 14); every other
  place now also shows, named, once explored. Lookouts: same rule. Region names were always written → once any of the
  block was explored or a place in it shown.
- Map, conquest washes: only what is hers, unchanged. Pins (`fighting/pins`): helm only, never on the map, near a
  place she is at; unchanged.
- Helm chart: the map's marks (same rules as above, so the same discovered-only set), with names; lighthouses lit or
  explored, now named (`nameOf`); places by the map's rule (guarded ones were always red dots → found only), named;
  foes' dots on explored water, unchanged.

**Scenes:** `?empire=new&ready=map-fresh` (map open over home on a fresh voyage), `ready=map-found` (map open after
Haverstock, the Red Sails' fort and the World Tree are found), `ready=map-found-helm` (the same, at the helm off
Haverstock: the chart). Opened as the shell does in `src/life/lights/sea/chart/map-scenes.test.ts`.

**Pictures** (built game, 1440×900 ×1), in `.context/world-16/`: `shots/fresh-map-0.png` (fresh: Home, the wreck,
timber, ruined hut; nothing far), `shots/found-map-0.png` (mid zoom 0.1: Home, Haverstock, The Red Sails' fort, The
World Tree, Firstlight's ring, Mossback, The Greenwood), `shots/found-map-4.png` (far zoom 0.034: the less important
names hidden, home/Haverstock/fort/World Tree kept), `shots/helm-map-0.png` and `chart-crop-3x.png` (chart: Haverstock
and Firstlight named, upright). Before/after on the old voyage scene: `before/before-map-6.png` (Red Sails' outposts,
watchtowers, raiders' camp, three region names and the goal star all over the mist) vs `after/after-map-6.png`.
Judged: clean and readable; names sit on their paper edge; nothing overlaps at either zoom.

**Map speed** (`tools/map-speed.mjs`, voyage, stages 0/3/6/9/12, JS a frame median, ms): before 9.0 / 4.0 / 4.7 /
6.0 / 3.4, after 3.6 / 3.7 / 3.8 / 3.9 / 3.4; run back to back later (machine load 15 to 21): before 34.2 / 13.4 / 4.4
/ 3.2 / 3.1, after 4.0 / 3.1 / 3.1 / 3.1 / 3.1. Frame gap median 16.7 throughout. No worse.

**Tests run** (through `tools/turn.sh heavy`): `src/render/maplabels.test.ts`, `src/render/mapmarks.test.ts`,
`src/life/lights/sea/chart/chart.test.ts`, `src/life/lights/sea/chart/map-scenes.test.ts`,
`src/life/lights/nations/red-sails/red-sails.test.ts`, `src/life/lights/lighthouses/chart.test.ts`,
`src/life/lights/places/places.test.ts`: all pass. `tsc --noEmit` clean; eslint clean on every file touched. Free
digest unchanged (`78d81893…`). `npm run perf:edit` reports over budget on resolve/dress/mist with the machine at load
15 to 21; it measures the town's edit path, which this order does not touch.

**Files touched:** `src/render/maplabels.ts` (new), `src/render/mapmarks.ts`, `src/ui/lights/finds.ts`,
`src/ui/lights/index.ts` (`mapTowns`: every town goes to the map with its `met`; the map decides), 
`src/life/lights/places/marks.show.ts` (the places' and regions' map marks: World's own, not in the list but they were
the Red Sails' marks Derek saw), `src/life/lights/sea/chart/**` (chart, source, lines, scenes, tests).

**Traps:** the label board is laid by the view's frame; a writer whose names the view has not laid for 0.5 s shows
them at their first place. The map's "held still" skip (`src/render/index.ts` `mapUnchanged`) keys on the marks'
positions, not names: a name appearing while nothing moves waits for the next change (only when something is found
with the map open and still). Unmet towns now tap as `smoke:<id>` (their line), as before.

**Asks:**
- Director/Neighbours: the Empire has no town name; home is "Home". If a name comes, hand it with
  `nameHome(name)` (`src/render/mapmarks.ts`).
- Neighbours (nations): `nations.marks().smudges` is still worked out but no longer drawn; drop it or give "heard of"
  a place outside the map (Missions/logbook) if Derek wants that knowledge shown.
- World/Content: the geography's ranges and banks (`src/world/big/geography/chains.ts`) are named in English "not
  shown"; with t() names they could be region-like labels on the same board (rank 3). The Grey Court has no place,
  slot or region on the chart yet, so nothing to label; once it has one, these rules label it.
- Director: the goal star (the capital's hint) now shows only once explored; if the far hint is wanted back, it is a
  design call, not a mark of what she found.
- Platform: `mapUnchanged` could key on the marks' names too (one string join a frame) to close the trap above.
