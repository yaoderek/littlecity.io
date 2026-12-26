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

## Result
**It is a tree now**, at the same place, height and spread. Roots down to the sea, a twisting trunk, boughs of wood that fork, great soft heaps of
leaves with sky through the crown. Its lighthouse stands clear of the leaves and is seen from the sea. The white pole was a pier the game grew under an overhanging arch: gone.
**Lived in:** a stair round the trunk, nine lit doors, 22 hung round homes, rope bridges, lanterns; a warm edge under the crown at dusk.
**It moves:** the crown breathes, leaves fall and turn on the water, birds circle and settle, light falls through in shafts.
**On the map** its crown is leaves with a few roofs, not a roof patch.

**How it is made.** `src/life/lights/wonders/world-tree/`: drawn over thin hidden arches ("bones"), which are what stands in the world. Every face
of the drawing goes with its nearest bone, so it breaks where it is hit, falls as it is drawn and grows again. Plainer from afar and on phones; nothing is
made beyond 380 columns.

**Shared files changed**
- `lighthouses/fall/falling.ts`: a bug for EVERY felled tower. Its clock stopped once its stones lay still, so it never went up again. Fixed.
- `wonders/falling/`: the tree falls as drawn. `sea/missile/pilot.ts`: its wood and leaves stop the missile.
- `src/rules/roles/R-H20.bridge-shop.rule.ts`: stops looking once it has its answer; same result, Free digest the same.
- `src/world/big/relay.ts`: old saves get the new tree and keep what is hers. New `save-before-tree.test.ts`; three `save-before-*` tests updated.
- `src/render/map-cover.ts`, `mist.ts`, `index.ts`: the tree's bones are painted as trees on the Empire map.

**Cost, old beside new** (Derek's Mac, headless, dev server unless said)
- At the helm by it: mean 16.9 ms before, 16.7 after; worst 17.
- Flown into by the missile, with pictures being taken: falling worst 317 before, 133 after; regrowing worst 433 before, 117 after (then 83, 83, 50).
- Felled by a direct blast: worst 83 before, 100 to 117 after. In the last run one frame of 100 at the blow and none over 50 regrowing.
- **The aim of under 50 is met for most frames, not for the frame of the blow.** In the missile's case most of that frame is the explosion and the town being worked out again.
- iPhone memory, page + graphics, MB: at the tree 976+792 and 991+768 before, 995+664 and 970+659 after. At home, three runs each: 796+450,
  844+462, 740+432 before; 819+465, 739+451, 732+442 after (the same within the noise).
- Blocks 4,940 before, 2,723 after. The drawing: about 125,000 triangles near, 71,000 on a phone, 35,000 far.

**Checked.** Typecheck, lint, the Free digest (`a3a8703f...`) and on GitHub the tests of world/big (no-throw), wonders, lighthouses, opening, sea, films, fighting,
rules, empire and render. Looked at: helm, below, missile, map, phone, its film, day and dusk, its heart coming down, falling and regrowing.

**Traps**
- `BONE` is written again in `src/render/mist.ts` (render may not import life): change both.
- Changing the drawing's shape moves which bone owns what; the stair's start is worked out ahead (`homes.ts`), a new root line needs it again.

**Not done.** Not played by hand; not measured on a real phone. Pictures are in `.context/world-20` (not committed).
