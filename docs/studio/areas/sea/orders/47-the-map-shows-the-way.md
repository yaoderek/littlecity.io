# Sea 47: the map shows the way, and room at the dock

Derek, 2026-12-25:

- "on the map to show like all the boats that you have. Right now, it only shows the current boat in your fleet, but it'd be good to show all the boats that you have, like in all when you're fully zoomed out"
- "On the map, when you try to access a new point where it shows you so you can unlock more land, it doesn't show you where it is, so you have to guess and try and find where it is. […] it would be nice having a point on the map that you
  can see where your next destination is. Like in the missions, when like the mission is like [Hail] Haverstock, […] it should tell you where the Haverstock is on the map."
- "when you go to a city and you try to [dock] your ship, only one ship can [dock at] one port. Otherwise, if you try to dock the other ship, the places will swap. So, yeah, so being able to dock multiple ships at one point would be nice"

## What to make

1. **Every ship of hers on the map** (`src/life/lights/sea/chart/world-map.ts`, `source.ts`; her ships: `src/life/lights/ships/dock.ts` `dockShips`): each by its own small ship drawing, the one she steers standing out, at every zoom, all the way out too.
   Ships close together gather as one mark with a number and part as she zooms in. Those on trade routes too. The small round chart shows them when near. A click on one names her and offers the helm where that already exists.
2. **Every mission has a place.** Each row of Missions that is somewhere gets a point on both maps: a clear mark (one look, the same everywhere) with the mission's name on the big map; on the small round
   chart held at the rim, pointing the way, when it lies beyond. A click on a mission opens the map there. Shown through the mist, even where nothing is explored (the mark, not the land). "Light …", "Hail …", treasure, "something glints",
   the next light that opens more land. At the helm one chosen mission (the nearest until she picks) also has a quiet arrow at the screen's edge with its distance. No ordering about: it points, it does not nag. Rows without a place stay as they are.
3. **Many ships at one pier.** Docking a second ship must never move the first. A berth holds as many as come: along both sides of the pier, then alongside one another, then at anchor close by, each clear of the others and of the land, each able to leave. `src/life/lights/ships/harbour.ts`,
   `src/empire/lights/sea/berths.ts`. At towns and at home. Old saves open with their ships where they lay. Test with six ships of mixed sizes at Haverstock and at home.

Ready scenes: the map with a fleet spread out; a mission's mark in the mist; six ships docking at Haverstock. Player words through `t()` in nine languages. Send part 3 by itself if parts 1 and 2 take longer, and the other way round.
Another agent (Home 38) works on what buildings and trade pay: not yours. Do not touch `pay.ts`.
