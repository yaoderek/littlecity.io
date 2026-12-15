# World 05 The Sea Wall, the Star Fortress, guns on every guarded wonder      (core)
Model: Opus   Branch: studio/world/05-wall-fort-guns   From: lights/main (World 04, Slice 02 merged)
Browser: yes, one, port 5375. Slice 03 (the cuts) runs beside on 5377 and owns deleting cut mechanics, the helm
camera and the fleet's pathfinding. About 130 turns, stop at 150.

## Why
Read `docs/studio/FIRST-PRINCIPLES.md` (the world chart), World 04's order and Result
(`04-babel-isles-great-lighthouse.md`), and Slice 02's (`../../slice/orders/02-one-blast.md`). Slice 02's guns are
plain blocks: a `cannon` block on a storey in a guarded slot is found by `src/life/lights/fighting/wonder-guns/` and
fires the one blast; rubble under it and it is lost; the wonder's light waits until none stands. No new gun code.

## Build
1. **The Sea Wall** (`ready=sea-wall`): a great wall across a strait between two cliffs, battlements, gun towers
   along it (six to eight cannons), a gate arch in the middle too low for her ship until a tower beside it is
   blown down. Its light on the tallest gate tower. Wilder than `great-wall.png`.
2. **The Star Fortress** (`ready=star-fortress`): the Red Sails' seat, a star of five bastions on its own island,
   a keep in the middle with its light, a cannon on every bastion point (a dozen or more), a harbour inside.
   Wilder than `star-fort.png`.
3. **Guns on the other guarded wonders:** Babel's six gallery ledges (World 04 exported them) and the Floating
   Isles' rims each get cannons on a short stone tower, so every guarded wonder is taken the same way.
4. **The Colossus pass:** it reads as a robot. Make it a giant robed figure of stone: a head with a face, a
   cloak, a raised arm with the light in the hand, legs as two great pillars either side of the channel.
5. **The Great Lighthouse's foot:** the chain's plain dark beacon stands in front of it (`great-lighthouse.png`
   on the dev site). Draw no plain beacon for the Great: its light is the wonder's own top.
Each guarded wonder gets a `ready=<id>-guns` scene, her galleon at the helm with her fleet, the guns in range.

## Not yours
Deleting cut mechanics, the helm camera, the fleet's pathfinding (Slice 03). Free line
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged; nine languages.

## Done when
Pictures at 1440 × 900 in `.context/world-05/`, every one opened: `<id>-far.png`, `<id>-near.png` for the two new
ones, `colossus-near.png`, one `<id>-guns.png` per guarded wonder with a gun firing, `great-foot.png`. Targeted
tests (`src/world/big`, `src/life/lights/wonders`, `src/life/lights/fighting/wonder-guns`), eslint on your files,
every-scene for your scenes on seed 7. A commit after each item.

## Asks

## Result   (the builder fills this in, then stops)
