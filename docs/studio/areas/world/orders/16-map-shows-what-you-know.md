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
