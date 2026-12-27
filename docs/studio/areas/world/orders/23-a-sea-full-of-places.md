# World 23: a sea full of places

Derek, 2026-12-26: "instead of like big things, we should start going for small, like environmental world things. So, like, small things in the ocean to find things you can discover"; "We don't need to add like bespoke things, we need to make it like feel cohesive"; today: "+ the environmental fillout".

Between the towns and the monuments the sea is bare terraced lumps, grey rubble and empty water. Make it a natural world, worth looking at the whole way. The generator: `src/world/big/empire-world.ts` and what it calls.

## 1. The islands (first)
Every ordinary island becomes one a child could describe: a palm cay with a lagoon, a pine island with a cove and a jetty, a grazing island with stone walls, sea stacks with nests, a marsh of reeds and herons, a waterfall into the sea, a burnt hill, a ruin that reads as one. Shores with beaches, coves and shallows; outlines that are not terraces; trees in woods, not sprinkled. Each water (docs/studio, the regions) its own plants, stone and colours, so she knows by looking how far she has come.
## 2. The water between
Reefs seen through the shallows, kelp, sandbanks, drifting wood and ice, buoys, fishing boats and their nets, seals on a rock, dolphins, birds over a shoal. Made by a few rules that place things where they belong, not one by one. Few at once, and calm: no new danger, no reward, no words, no card.

## Rules
Empire only, digest the same. Old saves: land never moves under her pieces and ships. If an island's shape must stay in an old save, only its dress (plants, shore, stone) changes there; say what an old save gets. Creation time, frames, memory and what is loaded far off: no worse than now, measured at the helm in three places. Sailing room stays: the ways between islands, the moorings, the race courses, every fight's water.
Borders: Haverstock with its own islands and the towns are World 21's (la-paz), the small lighthouses World 22's (hamburg), named areas and finds with gold Sea 49's (marseille). All four touch the near sea: say to them, briefly, before you change a file they are in, and merge often.
First: one island of each of three waters, old beside new from the helm. Judge at full size, mend, go on without waiting. Scenes: `islands-near`, `islands-far`.

## Result (work in progress, stopped 2026-12-26 for the Mac's battery)
- In: the ordinary islands (landing 12, land 6) and a first pass of the water between (`src/life/lights/sea/life/between.ts`). World 21 merged up to f68e4de2c.
- GitHub check of this work: typecheck, lint, digest and tests pass but one: `src/life/lights/sea/moor/many.test.ts`, Haverstock seed 7, ship:4 gets 4.76 columns away and needs 5. Fails the same on this Mac at landing 12; whether it passes at landing 11 on this branch was cut off.
- Measured so far, built, old then new (one or two rounds, not enough to judge): opening 4.7 / 5.4, 5.0 / 6.0, 5.3 / 5.3 s; script a frame 5.0 / 6.1, 4.6 / 4.4, 3.5 / 3.7 ms; memory 159 / 164, 154 / 154, 146 / 150 MB; every frame at 60 a second.
- To do: that pier; the measuring over (three rounds); opening time if it is really longer; look at the waterfalls from behind and at the heron; pictures old beside new; the report.
- An old save so far: its islands stay as they are; the water between comes to it too (not yet tried on one).
