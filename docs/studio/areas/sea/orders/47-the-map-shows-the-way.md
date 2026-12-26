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
3. **Many ships at one pier.** E takes a free side of the pier, then the side of a ship moored there, then open water close by at anchor; nobody already lying moves, and a place that would close another ship's way out is not taken.
Ships that lie at home by themselves keep the exact places they had, saved. `voyage.ts` (`mooringsBeyond`, `pensNobody`, `getsAway`), `fleet.system.ts`.
Five causes of ships shifting or lying in each other, each put right:
- E beside a moored ship did "Join fleet" on it (no "Moor" with the sides taken; with "Moor" offered, the crosshair still picked it): she sailed off and left her place. Where "Moor" is offered no moored ship is sent for; from farther off, by pointing, she is.
- The fleet's keeping apart (`fleet.rules.ts`) eased a moored ship off its neighbour: a moored ship is never eased now.
- A town's trader in port as the page opens was laid at its berth without asking for hers: it gives way to a ship of hers saved there (`src/life/ships/visit.ts`; never in Free).
- A ship could be closed in by the next: the way out is now searched to 8 columns.
- Her first boat went to a new pier's berth though a ship of hers was moored on it: she stays where she is then.

**Scenes**: `map-fleet`, `map-mission`, `moor-six` (Haverstock), `moor-six-home`. Pictures looked at in the built game, 1280x800, headless.

**Tests**: `moor/many.test.ts` (six mixed ships, Haverstock and home, two worlds: each finds a place, clear of land and of each other, none moves, each sails away). `sail-in.test.ts` "crowded pier" expects a place now, on purpose. The whole of `tools/check.sh src tools tests` passes, Free's digest and the old saves with it.

**Not checked**: a phone; the maps in any language but English; a real old save with several ships moored, by eye (the save tests pass); more than seven ships at one pier; the frame rate with many ships. `npm run perf:edit` is over its budget on this Mac, and so is the commit this began from, by more (town all: 76 ms here, 106 ms there, budget 52; load near 100).

**Traps**: in a scene `st.g.world` is the world it began with, `st.b.world` the one with what the scene built (`homeBerth` and `mooringSpots` read the first). The `fleet` scene says home has a pier and has no planks there. `sea.fighting` is true near any guard ship: `underFire` is the fight.

**Asks**: none.
