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

## Result
Done on `yaoderek/empire-treasure-maps` (2026-12-24), not merged.

**What the game does now.** Eleven maps, found one after another; each find puts the next place to look in the Missions.
- *Finding.* A bottle adrift 13 columns off home's harbour is the first (its X is a 43 to 48 column sail); later ones lie in wrecks, bottles,
  a beaten captain's chest and towns' gifts, each off a place that is named. The map unrolls: a torn, inked piece of the real chart with its X, a
  drawing that hints at what is there, and little watchtowers where lookouts watch. M brings it out again and puts it away.
- *The route.* Dashed ink on the water ahead of her, on the mini-map, on the big map (over the mist too) and on the parchment. It goes round
  the land with her smallest hull's room, by the World Tree, the Colossus, the Floating Isles, otter reef and so on. Stray, and it is drawn
  again from where she is. It is one mission in the Missions; it never sails her.
- *At the X.* E hauls up a chest and the thing is held up over it, then goes on her: a sun flag, a jar of fireflies, striped sails, a parrot, a golden
  gun, ghost sails, a golden figurehead, the upside-down fish in its bowl, a star kite on a line. They go over to whichever ship she steers,
  and each can be put away (the row under the map, keys 1 to 9). All looks, no strength. One X is a place: the Moon Pool, a moon over
  lilies, hers to come back to.
- *The chain.* Striped sails, golden gun, golden figurehead and kite each have a quarter of the great map under them. The great map's X has no chest:
  she rings her bell, and the old whale with a garden and a lighthouse on its back comes up and swims beside her from then on, going
  under where the sea shoals or a fight starts.
- *Guarded.* Ghost sails, golden figurehead and kite lie inside a lookout's reach: time to dash in and haul, not to lie there (her first boat
  is sunk if she idles). The Moon Pool and the great X are out of every lookout's sight; a test holds this.
- *Phone.* A map button by the chart; the thumb's button at an X shows a map and says Treasure.

**Scenes.** `treasure-found`, `treasure-route`, `treasure-x`; also `treasure-moonpool` and `treasure-great`.

**Tests.** `treasure/` 20 pass on the full tier (seeds 1, 7, 12, 23 and landings 1, 3, 7: every map, X and route reached by the first boat's
hull; saves, broken saves); chart, acts, touch, dress, ships, voyage, canvas and sea scenes pass; lines, tap words, i18n content and the free
graph pass. Types and lint clean. Free digest `a3a8703f…` unchanged. `tools/starts.mjs`: Free, Empire new, harbour-full and voyage up, no page errors.

**Speed**, 2560x1440, sailing 9 seconds on the same water and heading, base then this (two runs each): 60 a second in all, no frame over 20 ms;
script a frame, median 4.9 and 5.9 ms before, 6.7 and 4.8 after; 95th percentile 9.7 and 10.5 before, 10.7 and 8.1 after. Within the noise of a
busy Mac. `perf:edit` reads over its budget on this Mac now, the same without this work (town 59.7 ms before, 59.0 after): nothing here runs on an edit.

**Pictures**, by `treasure/testing/seq.mjs`: every keepsake hauled up, on her first boat, a cog and a frigate; the found map, route and
night route, big map, Moon Pool by day and night, the whale; a phone both ways up.

**Not done.** No one has played the whole chain in one sitting: each step is seen from a scene set up at it, the order of them by test. Not timed
on a phone. The wandering whale may blow near the great X as the old one rises. No sound of its own: it uses the sea's.

**Shared files changed:** `src/empire/voyage/voyage.ts` (`way`), `src/vocab/ships.vocab.ts`, `src/parts/actors/ships/sail.part.ts` (and new
`empire/canvas.ts` beside it), `src/life/ships/body.ts`, `src/life/lights/ships/fleet.system.ts`, `src/life/lights/ships/dress.ts`,
`src/life/lights/sea/meshes.ts`, `boat.system.ts`, `start.ts`, `chart/chart.ts`, `chart/source.ts`, `acts/acts.test.ts`,
`touch/controls.ts`, `touch/pictures.ts`, `touch/touch.lines.ts`.
