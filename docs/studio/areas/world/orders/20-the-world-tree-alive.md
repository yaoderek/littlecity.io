# World 20: the World Tree, alive

Derek, 2026-12-26: "the world tree looks a little bit stiff it's pretty cool it's really good in its current state but i think you could definitely do some polishing".

So: the same tree, the same place, height and spread, its houses and bridges; but a living tree, not a building in the shape of one. See it first yourself: `?empire=new&ready=world-tree` (its look-round), from the helm, from below, from the missile (`missile-tree`), and on the map.

What makes it stiff today, as I see it:
- **The trunk is a square block of flats**, one window repeated in a flat grid. It should be a trunk: broad roots gripping the rock and running down into the sea, a slow twist, buttresses and hollows, bark drawn in long inked lines; the homes sit in knots, hollows and on ledges, here and there, lit within at night.
- **The boughs are grey stone shelves seen from below.** Boughs should be wood, thick at the trunk, thinning, curving up and out, forking; under them moss, hanging roots, lanterns.
- **The leaves are a row of bushes on an edge.** It wants a crown: great soft heaps of leaves in several greens, lit from the sun's side and deep beneath, gaps where the sky shows, round against the square boughs. From far off a tree must be the first thing anyone sees.
- **Nothing moves.** The crown breathes in the wind, slow, in great waves; leaves come down now and then, and turn on the water; birds circle and settle; ropes, washing, lifts and lanterns swing; light falls through it in shafts.
- One straight white pole runs from the crown to the ground: find what it is, and make it a hanging root, a waterfall or nothing.

How: the houses, gardens and bridges stay the game's own pieces in `src/life/lights/wonders/world-tree.ts`; trunk, boughs and crown may be drawn as things of their own over a plainer core (as the Colossus's body is), if it looks better and costs less. Whatever you do:
- it still falls where it is hit and grows again (`falling/`, `mending/`); its fight, its heart and its light still work; what is drawn falls and breaks with what stands;
- old saves get it without losing a piece of the player's own (`version`, `src/world/big/relay.ts`);
- it costs no more than now, better less: falling, its worst frame is about 150 ms today and regrowing 163; aim for under 50. Memory on phones may not grow (Platform 35 is cutting it: `docs/studio/areas/platform`);
- the Free game stays as it is, digest and all.

**First** one still picture of the new Tree from the helm at day, with the old one beside it, then at dusk; send me those before the falling, the fight and the saves. Then the rest in one go. One browser run at a time on the Mac.
