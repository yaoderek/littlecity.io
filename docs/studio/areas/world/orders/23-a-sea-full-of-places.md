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

## Result (2026-12-27)
- **The islands.** Every ordinary island, near and far, is one of eleven kinds (palm cay, pine island, wood, grazing island, sea stacks, marsh, burnt hill, ruin, orchard, heath, scrub), by the water it lies in, and no two of a kind side by side. `src/world/big/isles/`. Hills are a few flat bluffs, never rings; crests are grass, so no stone spire is drawn on them.
- **The water between.** Corals, kelp, sandbars, buoys, fishing boats at their nets, gulls over a shoal, seals, nesting birds, herons, reeds, waterfalls, by a rule each and few at once. `src/life/lights/sea/life/between.ts`. No danger, reward, words or card.
- New Empires are landing 13. It sits on World 22's 12 and World 21's 11: the three go live together. Once live, the shapes must not change under 13.
- An old save keeps its islands to the last piece (landings 3, 6, 8 and 10 made with the old and the new code, seed 7: identical). It gets the water between, and falls and nests where its own hills suit.
- For Sea 49: `plan.isles` lists each island (`kind`, middle, and `stop`, a level empty place by its shore; seed 7: 92 of 112 have one).
- Cost, built, v175 then this branch, middle of three rounds, at 440,393 / 556,548 / 987,706: opening 4.8 to 4.5, 4.5 to 4.7, 4.6 to 4.6 s; script a frame 5.1 to 4.9, 4.7 to 4.3, 4.0 to 3.5 ms; every frame at 60 a second; **memory 157 to 167, 152 to 162, 144 to 152 MB: 8 to 10 MB more**, about 2 of them the world itself, the rest not traced (this branch also carries World 21, World 22 and 176). Making a world is faster on all five seeds tried.
- GitHub check: digest, lint, typecheck and the tests of every folder touched pass, the pier test too.
- Scenes: `islands-near`, `islands-far`, with `&isle=x,z,columns off,side in degrees`. Pictures: `.context/world-23/`.
- Not checked: a real old save opened in the browser; the water between during a fight; a real phone; Safari and Windows.
