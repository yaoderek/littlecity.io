# Home 35: ruins are a real thing
Derek, 2026-12-24: "When repairing ruins, it should play the rebuild animation, but at like 10x speed … rebuilds basically instantly, and should give you a non-trivial reward … ideally a cool and unique building type and not just some random houses. ruins should be an actual thing."
1. **Before she mends it a ruin makes her curious**: broken, overgrown, plainly the remains of something particular (half a dome, a great wheel, a stair to nowhere). Named for what it was, not "Old ruins".
2. **Eight to ten kinds, each one of a kind.** Buildings nobody can place from the menu, each bold at the size of a town's landmark and each good for one plain thing. Ideas to beat, not to obey: an observatory (opens the map a wide way round), a clockwork carillon that plays the town's piece on the hour, a great water wheel mill (Blocks), a glasshouse garden, a bathhouse with steam, an old arena, a drowned library (tells where a treasure map lies), a giant's sundial, an aviary, a puppet theatre. Choose by where they stand (region, coast, hill). Drawn to the bar of the game's best single buildings. The nearest to home is the best to look at of the easy ones: it is the first she meets.
3. **The mending is a joy**: one click, and the game's own rebuild (the one that mends a town after a disaster) runs about ten times as fast: stones fly up and set, dust, a ripple out through grass and trees, the last piece lands with a chime. 1.5 to 2.5 s whole.
4. **The reward is real and shown at once**: a sum of gold or Blocks that matters at her stage (about a third of a trip's, `docs/studio/economy/README.md`; Home 33 in `tbilisi` holds the prices), plus the building's own lasting gift, in one line where she clicked. Cost to mend stays small.
Home 32 (`monterrey`) makes the click on a ruin work: build on it. Old saves: ruins already mended stay as they are; unmended ones become the new kinds. Ruins are part of the world's plan: the same for a seed for everyone, the Free game untouched (digest). Look at every kind ruined, mending and mended, at full size, day and night. Scene for each, and `ruins` with all in a row. Rules: `docs/studio/WAVE-2026-12-22.md`.

## Result
Branch `yaoderek/ruins-worth-mending`. Nine ruins stand in the world, each its own building, mended by one click in about two seconds.

| Ruin | Where | Blocks | Gold | Its gift |
|---|---|---|---|---|
| Observatory | home | 5 | 120 | the map opens a long way round |
| Water Mill | home | 5 | 120 | 2 Blocks a minute |
| Carillon | home | 5 | 120 | its bells play four times a day |
| Glasshouse | home | 5 | 120 | 0.4 gold a second |
| Bathhouse | 204, 290 | 12 | 500 | her ships lying within 26 columns are mended, a hit every 2 s |
| Drowned Library | 166, 176 | 12 | 500 | shows the nearest unopened chest on the map |
| Aviary | 224, 480 | 12 | 500 | shows the nearest unlit wonder on the map |
| Giant's Sundial | 174, 608 | 25 | 1,500 | a click turns the day a quarter on |
| Arena | 478, 876 | 50 | 4,000 | 2 gold a second |

- **Any ruin she has seen can be mended**: no light need be brought to it first (`ruins.rules.ts` `lack`). Its price stands on it.
- **Old saves**: a ruin already mended keeps its blocks; an unmended one becomes the new kind; the five outer ones are added. Where hers stands in the way, a ruin is laid beside.
- **Where things are**: drawings `src/parts/lights/ruins/`, places `src/world/big/ruins.ts`, gifts `src/life/lights/ruins/ruins.rules.ts`, show `ruins.show.ts`, prices `pay.ts` `PAY.ruins`, words `ruins.lines.ts` (nine languages).
- **Scenes**: `ruin-observatory`, `ruin-watermill`, `ruin-carillon`, `ruin-glasshouse`, `ruin-bathhouse`, `ruin-library`, `ruin-aviary`, `ruin-sundial`, `ruin-arena`, `ruins`, `ruins-mended`.
- **Pictures**: `tools/turn.sh gpu node tools/ruin-mend.mjs <kinds>`, `tools/ruin-row.mjs`.
- **Not done or not tried**: nobody has heard the Carillon's tune in the running game; the time a frame takes with the ruins in it is not measured (2,000 to 13,000 triangles each).
