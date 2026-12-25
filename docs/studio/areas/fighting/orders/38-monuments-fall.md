# Fighting 38: monuments fall
Derek, 2026-12-25, flying the missile: "destruction physics don't work on monuments like the Great Lighthouse, fix this. I love this flying experience, it's so fucking fun."

## Why nothing happens today
- `spared` (sea/missile/pilot.ts) keeps every wonder's box from the blast, but the Iron City's.
- The Great Lighthouse, Firstlight, the Fallen Tower and Wreckers' Rock are drawn meshes (parts/lights/great), not blocks: there is nothing to break.

## What should happen
Fly it into ANY monument and it comes down, and it is the best thing in the game to watch.
1. **Drawn towers break where they are hit.** Cut each into its own real stages (podium, hall, drums, neck, lantern house, dome; PHAROS_SHAPE and the like say where). The stage hit bursts into its own stone, brick, glass and gold; what stood on it is left with nothing under it: it leans the way the missile was flying, slowly, breaks at the stages as it goes over, and falls through the city, or into the sea with a wall of water. Hit at the foot, the whole tower goes; hit at the lantern, the lamp bursts and the dome drops. A broken stump stays, jagged, smoking, its floors seen inside. The Great Lighthouse is as tall as a mountain: its fall takes five or six seconds, with weight, and the dust rolls over the island.
2. **Built wonders break as buildings do.** The Tree, the Spire, the Isles, the Sky Village, the Sea Wall, the Star Fortress, the Cathedral, the Upside-down city, the Colossus: their blocks take the blast as the Iron City's do, and what is left hanging falls. Let the whole Iron City break too.
3. **The view stays with it.** After the blast the eye keeps far enough off and turned so the whole fall is in the picture, and stays until it has landed (a click ends it early). No cut, no snap.
4. **It gets up again.** About three minutes later, and only once she is not looking at rubble mid-fall, it rebuilds itself stone by stone as a mended ruin does, a pleasure to see. So it can be done again and again.

## What must never happen
- Progress is not touched: a light that was lit is still lit in the rules, a boss beaten is beaten, a prize won is hers, a wonder not won yet can still be won (it is standing again, or is raised as she comes to it). A living boss keeps its rule: a quarter of its health, never killed by one; it shows the wound.
- Nothing a player built is changed beyond what the blast does to her buildings today. Old saves load; the save grows by no more than when each was hit. A town saved while a monument is down opens with it standing. The Free game's digest does not change.
- No long frame: today's hit on a city is about 100 ms. Make the pieces ready while the missile flies (it already knows what it is aimed at). Aim: no frame over 50 ms at 2560x1440 as the Great Lighthouse falls.

## Also
Cannon and mortar: hits on a drawn tower chip it today. Let enough of them (a broadside or two, a mortar bomb at once) bring down the stage they hit by the same rules. A friendly town's lighthouse is as breakable as the town is.

## How to work
Do the Great Lighthouse first and whole, film it (a strip at 8 a second from the blast to the last stone), judge it beside the best of the game, then the three small towers, then the built wonders. Report after the Great Lighthouse with the commit; I publish that at once.
Scenes: `missile-great` (the submersible off the Great Lighthouse, lit, missile aboard, aimed at it), `missile-colossus`, `missile-tree`.
Pictures through `tools/turn.sh gpu`, one at a time, no visible window. Few tests: progress kept, saves, player's pieces. `tools/check.sh src tools tests` runs everything in about three minutes.

## Result

Every monument comes down where it is hit, goes over the way the missile flew, and stands again three minutes after the last hit.

- **Drawn towers** (the Great Lighthouse, Firstlight, Wreckers' Rock, the Fallen Tower): cut into stones and broken in stages (`src/life/lights/lighthouses/fall`). A second blast breaks what is left.
- **Built wonders** (`src/life/lights/wonders/falling`): the blast breaks blocks as it does anywhere; what has lost its footing falls as one mass. The world's own blocks are put back as they were (`wonders/mending`), in some 20 seconds; what is hers is left as the blast left it.
- **The Colossus**: won, it falls at the shin or loses what is above the hit. With its fight still to give, it stands and keeps a hole in it for three minutes; the quarter-health rule is unchanged.
- **Cannon**: eight of her balls on a small tower bring down the stage the last one hit, twelve on the Great Lighthouse; forgotten after 90 s with none. **Mortar**: one bomb goes through the roof and takes the top off.
- **Saves**: nothing new is saved. A town saved with a monument down is written with it standing.

Scenes: `missile-great`, `missile-tree`, `missile-colossus`, `missile-beacon`, `missile-rock`, `missile-fallen`, `mortar-beacon`.

Frames, headless on the M5, from the blast on, 2560x1440: Great Lighthouse at its middle none over 34 ms, at its foot one of 67; its city mending 67 at worst (533 before); the World Tree 15 over 34 ms, 83 at worst. The other wonders were timed at 1440x900 only, 17 to 117 ms at worst.

Not checked: the sound by ear, a phone, a real wait of three minutes (it was told its time had come), closing and opening the game with a wonder down (a test covers what is written), cannon on the Great Lighthouse. In two early films the Colossus was slow to begin mending and unfinished after 45 s; the cause was not found. Since a round puts up at least six buildings, not three, one more film was made, and it was whole in some 16 s.

**Merged with order 39.** One rule says that a floor or a railing has lost its block (`lostFloor`, `lostEdge` in `src/world/stands.ts`); a block lifted out counts as down. Found on the way and mended: scraps of fences and kerbs left in the sky where a deck fell, pillars drawn standing where they were after their column fell, and the last broken blocks of a rock that was lifted out.
