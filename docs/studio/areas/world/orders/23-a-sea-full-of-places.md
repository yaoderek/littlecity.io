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
- New Empires are landing 14 (Haverstock 11, the lights' islands 12, these islands 13, Penmarsh 14: live together as v178). Once live, the shapes must not change under any of them.
- **Making time.** The waters kept clear round Haverstock (44 columns) and the home bay (46) left the two wrecks no room, so a world was thrown away and made again, up to 21 times, from landing 11 on. Now a last search in the same try may use the outer part of both (33 and 38 columns kept, the wrecks 11 apart, not 14); what no try changes is made once. Slowest of starts 11 to 30, before (one run) and now (best of three): landing 12 22.5 to 3.6 s, landing 13 15.1 to 1.9 s, landing 14 14.7 to 1.6 s (1.7 over starts 11 to 60).
- **So most starts are laid out anew from landing 11 on, start 7 too** (13 of starts 1 to 16 at landing 14): those that were made again before. The rest, and every landing up to 10, are as they were.
- An old save keeps its islands to the last piece (28 worlds of landings 2, 3, 6, 9 and 10 made by the code before the mend and by this code: identical). It gets the water between, and falls and nests where its own hills suit. Two landing 10 saves opened in the browser through the game's own store: 3.1 and 3.6 s, no error, town, dock and ships where they were.
- For Sea 49: `plan.isles` lists each island (`kind`, middle, and `stop`, a level empty place by its shore; seed 7: 93 of 112 have one).
- Cost, built, v175 then this branch, middle of three rounds, at 440,393 / 556,548 / 987,706: opening 4.8 to 4.5, 4.5 to 4.7, 4.6 to 4.6 s; script a frame 5.1 to 4.9, 4.7 to 4.3, 4.0 to 3.5 ms; every frame at 60 a second; **memory 157 to 167, 152 to 162, 144 to 152 MB: 8 to 10 MB more**, about 2 of them the world itself, the rest not traced (this branch also carries World 21, World 22 and 176).
- GitHub check: digest, lint, typecheck and the tests of every folder touched pass, the pier test too.
- Scenes: `islands-near`, `islands-far`, with `&isle=x,z,columns off,side in degrees`. Pictures: `.context/world-23/`.
- Seen in two fights (`hard-fight`, `frigate-duel`): nothing of the water between hides a shot, a ship or a red circle; 60 a second.
- Not checked: Derek's own save; a real phone; Safari and Windows; frames and memory again since Penmarsh and the new layouts.
