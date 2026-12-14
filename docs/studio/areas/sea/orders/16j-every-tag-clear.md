# 16j every tag clear            (fix card, by eye)
Model: Opus   Branch: studio/sea/16j-every-tag-clear   From: lights/main at the 16i merge or later
Starts: now. Browser: yes, port 5347 (Neighbours 04 runs beside on 5348). About 60 turns: stop at 80, Result written.

## Why
16i set the pier tags over their crates with `src/life/lights/sea/tag-spots.ts`. Two tags still sit wrong in
`ready=harbour` (seed 7; 16i's `.context/sea-16i/harbour.png`): "Gun · 250 gold" (drawn by
`src/life/lights/acts/gun.show.ts`, not by `tag-spots`) half under the trader's "Trade" chip, and its stalk ends on
open water; "Load 2 casks of oil · 100 gold" covers a cog's sail because its crate stands among the berthed ships.

## What the player gets
Every price tag in the harbour, the Gun's too, over its own thing on dry planks, on a short stalk, clear of every
hull, sail, chip and other tag.

## Done when
Seen at 1440 × 900, every picture opened, in `.context/sea-16j/`. A commit after each line.
1. Look first: `ready=harbour`, `ready=boat-oil`, `ready=gun` on seed 7, and `ready=harbour` on seed 12. `before-*.png`.
2. The Gun tag placed by `tag-spots` with the others, its stalk ending on its crate or gun on the pier.
3. The oil crate set on the pier or quay inshore of the berths, so its tag stands clear. Where it stands in a saved
   world must not move: change only where a new crate is set, or decide where it is drawn, not the save.
4. The same four scenes after: `harbour.png`, `harbour-12.png`, `boat-oil.png`, `gun.png`.
5. Targeted tests (`src/life/lights/sea`, `src/life/lights/acts` where touched), typecheck, eslint on your files, the
   Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
`src/life/lights/sea/tag-spots.ts`, `start.ts`, `src/life/lights/acts/gun.show.ts`, where the oil crate is set.

## Not in this order
What the tags say or cost. The chapter card at the bottom (it covers pier tags when zoomed: name it, no more).

## Result   (the builder fills this in, then stops)
