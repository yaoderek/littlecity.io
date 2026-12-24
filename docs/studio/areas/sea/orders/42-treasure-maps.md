# Sea 42 Treasure maps      (core)

## Derek, 2026-12-23
"treasure maps are good. have them like superimpose a route so you have somewhat guided exploration to specific things."

## What the player gets
1. **You find a map**: in a wreck, a bottle, a beaten captain's sea chest, a town's gift. The first comes early (within the first voyages)
   and is short, so the idea teaches itself. It unrolls in the game's hand: a torn, inked piece of the real world with an X.
2. **Its route is drawn over the world.** Take the map up and a hand-drawn dashed ink line runs from her over the big map, the mini-map and the
   sea itself ahead of her, to the X. Guided, not a straight line: it goes round the land, by way of one or two things worth seeing
   (a wonder, a wreck, a strait), and the next leg is always plain. Under the mist only the route's own line shows; sailing it clears the way.
   It never sails her by itself and never fights Missions for attention: the map taken up is a mission, and one at a time.
3. **At the X something specific and good**, never a sack of gold alone: a one-off thing she keeps and sees (a figurehead, striped or ghostly
   sails, a golden cannon, a lantern, a flag, a rare shop fitting), a hidden place, or half of a greater map. Digging or hauling it up
   is a moment: a chest, a glow, the thing held up. Some are guarded, and the map hints at it by its drawing.
4. **They lead on.** A few make a chain of four or five maps to one great secret, the best thing in the sea. There is always one more to find,
   and the player always knows where to look for the next.
Make at least ten good ones and the great chain, all from the world's real places, right for any seed and any save. An old save begins
to find them from where it is.

## Mind
The X and the route must be reachable by her smallest ship. Things she finds are for looks or a small gain, never needed and never too
strong. What wonders give is another order (Fighting 31): stay off it.

## Yours
A new folder `src/life/lights/sea/treasure/`, its marks on the maps. Scenes `treasure-found` (a map just found), `treasure-route` (under way,
the route over the sea and the map) and `treasure-x` (at the X).

## Rules
Follow `docs/studio/WAVE-2026-12-22.md` (model Opus 5.6; the queue; pictures at full size; nine languages; the Free digest stays
`a3a8703fb59950ff03cc9336e7dadfab8110c48a`; `tools/free-graph.test.ts` passes; old saves load). Before you report, start the
Free game and the Empire through the dev server (`node tools/starts.mjs <a free port>`): no page errors. Five agents work side by side now:
stay in your own files as far as you can, and name in your Result every shared file you changed.
The helm's view is new since 2026-12-23 (`src/empire/jobs/helm.ts`): the eye about 52 degrees up, down to the horizon as the mouse goes up.
Judge everything at sea from that view. W sails, S backs, A/D steer; the mouse only looks and aims. Do not change that.
Speed was hard won: 60 frames a second at 2560x1440. No allocation every frame, far things sleep; measure your scene before and after.
