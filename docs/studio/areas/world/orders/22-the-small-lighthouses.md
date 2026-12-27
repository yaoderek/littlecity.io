# World 22: the small lighthouses, each a little place

Derek, 2026-12-26: "the individual small lighthouses kind of are neglected, they don't have a lot of love. We don't need to add like bespoke things, we need to make it like feel cohesive."

`src/life/lights/lighthouses` (Firstlight, the Fallen Tower, Wreckers' Rock) and the ordinary lights the near sea is given. World 21 (branch in la-paz) rebuilds Haverstock, its own islands and then the other towns: leave those files to it. Sea 49 gives islands their one thing to find (`places`): keep those reachable from the water.

## What each becomes
- A place you would sail to: the tower standing well on its rock, a keeper's cottage with a lit window, a small garden and washing, a stair down to a landing, a boat drawn up, waves about the foot, gulls. Grass, rock and shore that belong to the islands near it.
- All from the game's own pieces, one hand over all of them; yet no two alike: tall on a needle of rock, squat on a sandbank, half ruined with the keeper still in it, two on one reef.
- Unlit it looks asleep; when she lights it the windows go on, the keeper comes out, and its beam turns over the water at dusk. That change must be plain from the helm.
- The bare islands beside them get the same care where they stand in view of one: a beach, a path that goes somewhere, a ruin that reads as one. No bare lumps with grey rubble.

## Rules
Empire only, Free digest the same. Old saves lose nothing: her pieces, lit lights, their rewards. The fall when hit, the mending, the light over the mist, the map's picture go on working. No slower to make, draw or keep in memory. No new text for the player.
First: old beside new from the helm, by day and at dusk, for two lighthouses. Judge them at full size beside the best of the game, mend what is weak, then do the rest without waiting. Scenes: `small-lights` (day), `small-lights-dusk`.

## Result (2026-12-27)
A new Empire's world is landing 12: 11 (Haverstock) and the lights' own islands. Older saves keep their land; a dark lighthouse is dark by night in them too.

- **Six islands**, none alike (`src/life/lights/lighthouses/places/recipes.ts`): Firstlight on a headland over a cove; the Fallen Tower in a meadow with its old gate, the keeper living on beside it; Wreckers' Rock a needle with a stair cut up it; two lights on one reef with a footbridge; one squat on a sandbank; one at the top of a garden. Each has a landing, a lamp, a cottage; most a boat drawn up.
- **Asleep, then awake** (`places.show.ts`): dark, the tower's and the cottage's windows are out, no smoke, no washing, no keeper. As the lamp catches they come on and the keeper walks out. Only the three she lights (1, 3, 4) change; the other three burn from the start.
- **Bare islands within 38 columns of those three** become a cove, a wood, standing stones, a ruined chapel, pines on a rock or a fisher's isle.
- **How they are laid** (`src/world/big/near-lights.ts`): in place of the drawn island, its ruin carried over; if there is no room, once more closer to other land; else the drawn island stays.
- World 23 builds on this at landing 13: the two go live together. Once live, the recipes must not change under 12.
- Scenes: `small-lights`, `small-lights-dusk`. Pictures: `.context/world-22/`.
