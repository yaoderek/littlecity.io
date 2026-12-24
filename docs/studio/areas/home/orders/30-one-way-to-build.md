# Home 30 One way to build      (core)

## Derek, 2026-12-23
"make the gameplay more intuitive as well like some things like the weird one-time build things are cool but unintuitive as a mechanic and
confusing as to how dynamic it can truly be"

## What is wrong (open `?empire=new&ready=harbour-full` and see)
Most things are built from the bar, wherever the player likes. But the Sea fort, the Dry dock, the Great market, the Market post and the Gun
float as tags over spots the game chose, each once, each with its own way: "Lay the first stone", "Build on", a tag that is a price. The
shipyard grows only by filling the pale squares it shows, in one fixed shape. So the player cannot tell what is theirs to shape and what is
fixed, what may be built twice, moved or taken down, or what a tag over the water even is.

## The one rule
**Everything is built the same way: pick it on the bar, see what it will be and do, set it down where it fits, build as many as you like.**
1. These buildings come off the map and onto the Buildings tab, each with its picture, its price and, on hover, the one plain thing it does.
   In the hand it shows itself whole on the ground or the water, says in a few words why a spot will not do, and shows good spots softly.
2. One price, paid once, and it rises before your eyes: no first stone and building on. It can be erased, undone and built again like any
   other building. A second one is allowed and plainly adds something, or if one is truly enough the bar says "Built" and why.
3. **The more you build onto it, the more it is.** Where a building grows (the shipyard, the block works, a dock), any sensible shape counts:
   more slip, a bigger shed, more quay, wherever the player adds them, not only on the pale squares. As a piece is held near, the building
   itself says what it would become ("Shipyard level 3: builds the pathfinder"). The pale squares stay as a hint for the first time only.
4. Tags over the world are only for things already there that can be clicked. None is an advertisement for a building.
5. Look through the rest of the Empire for things with a way of their own (charters, the routes' tab, mending, the first dock, towers taken,
   raising a fallen lighthouse) and bring each to the same rule, or cut it. List each: what it was, what it is now. A lighthouse to mend is
   a place in the story and stays where it is, but the click, the price and the rising are the same as everywhere.
What stands in an old save goes on standing and working; what was half paid for is finished as a gift.

## How to know it is right
Walk through it as somebody who has never played: each building found, understood, placed and grown without a sentence being read twice. Fewer
words than today, not more. The Missions still lead through the start in Derek's order (`slice/orders/04b`), their hints still true.

## Yours
`src/ui/lights/works/`, `src/empire/lights/home/great-sites.ts` and `works.ts`, the tray's Buildings tab, the shipyard's reading of its shape
(`src/empire/lights/sea/yard.ts`). Sea 40 is adding the ironclad's step to that same yard now: leave its step alone, and expect to merge it.
Scenes `one-way` (the Buildings tab open, gold in hand, room to build) and `yard-any-shape` (a shipyard grown in a shape of her own).

## Rules
Follow `docs/studio/WAVE-2026-12-22.md` (model Opus 5.6; the queue; pictures at full size; nine languages; the Free digest stays
`a3a8703fb59950ff03cc9336e7dadfab8110c48a`; `tools/free-graph.test.ts` passes; old saves load). Before you report, start the
Free game and the Empire through the dev server (`node tools/starts.mjs <a free port>`): no page errors. Several agents work side by side:
stay in your own files as far as you can, and name in your Result every shared file you changed.
The helm's view is new since 2026-12-23 (`src/empire/jobs/helm.ts`): the eye about 52 degrees up, down to the horizon as the mouse goes up.
Judge everything at sea from that view. W sails, S backs, A/D steer; the mouse only looks and aims. Do not change that.
Speed was hard won: 60 frames a second at 2560x1440. No allocation every frame, far things sleep; measure your scene before and after.
