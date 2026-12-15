# First principles (the director, 2026-12-14; Derek's yes, same day)

Derek, after playing: everything is confusing; the Red Fort is "a bunch of stick huts"; "I'm thinking like giant
mega structures, like castles. You want a feeling of wonder." And: "this kind of rule about wonder should really
apply to the whole world ... the upside-down city, the floating cities ... I don't expect like random
auto-generated cities just all around. I want actual megastructures. If you're gonna build an explorable world, it
better be interesting." And: "a lot of the primitives you could just be reusing ... when you shoot a cannon, it
should just be like a bomb explosion ... then if I shot a bomb out of a cannon, it could blow up buildings."

Nothing here is built until Derek has said yes to the loop. Then the first slice is built plain, he plays it, and
only then is anything added on top.

## The game in eight lines (the plain version)

1. Your island. You build with blocks. Every building pays gold every second; bigger pays more.
2. Gold buys blocks, ships and cannons. That is the whole shop.
3. You sail your ship (W/A/D, the mouse looks, a click fires). Your other ships follow you and fire at what you fire at.
4. The sea is mist, and in it stand wonders: each one a hand-built megastructure with a lighthouse.
5. One explosion for everything. A cannonball is a bomb. It breaks whatever blocks it hits: a ship sinks, a wall
   crumbles, a tower falls. Theirs breaks yours the same way.
6. Take a wonder by blowing up its guns. Then its lighthouse is yours: it lights, the mist around it clears, and
   the next wonders show.
7. Wreckage floats. Sail through it and gold and blocks go straight into your inventory.
8. Your ship sinks: it is gone, you are home, you buy another. Raiders come and shell your town; your cannons fire
   back; you rebuild what they broke by paying for it.

The goal: light every lighthouse, then the Great Lighthouse.

## The primitives (one of each, reused everywhere)

- **The blast.** The Free game's mischief blast already turns blocks to rubble with flying chunks
  (`src/world/damage.ts`, `src/life/mischief/`). A cannonball, a bomb, a raider's shot and a fort's gun all make
  that same blast. Ships take it as hits until they sink. No separate "duel damage", "fort damage", "squads".
- **The pickup.** Anything floating (a wreck's planks, a sunk ship's cargo, a smashed fort's stores) is touched
  and added. No boat, no tow, no carrying.
- **Gold.** Earned per second, paid for things. One number.
- **Wonders are blocks.** Built with the same pieces as Global Village's showcase towns (`server/showcase-kit.ts`,
  `TownBuilder`), so the blast breaks them like anything else and the world needs no new art per place.

## The world: wonders, not generated towns

The survivor towns grown by the town maker (`src/world/big/towns.ts`) and the mesh forts (`nations/`) go. In
their place, one wonder per lighthouse, each a different idea, each a landmark seen from far off through the mist.
Showcase scale: about 48 × 48 columns, up to 32 levels, thousands of blocks. The bar is
`prague/.context/wt-showcase/.context/showcase/` (`upside-down.png`, `sky-village.png`, `babel.png`,
`world-tree.png`, `star-fort.png`, `angkor.png`, `hanging-temple.png`, `great-wall.png`, `tidal-abbey.png`).

A first list, guarded ones marked: the Red Sails' sea fortress, a star fort of cannon bastions (guarded); the
upside-down city hanging over its island; the sky village on pillars joined by bridges; a Babel tower with the
light at its top (guarded, gun galleries up its sides); the world tree; a great wall across a strait with gun
towers (guarded); a drowned Angkor; a hanging temple on a cliff; the Great Lighthouse itself, the biggest thing
in the world.

The world is no longer random per seed where it matters: the wonders are designed, placed by hand on the chart.
Empire saves exist only on the dev site and Derek's machine (it has never been live), so the world can change.

## Cut (gone, not hidden)

Casks and carrying blocks up a lighthouse; oil and the Dry Lamp; the salvage boat and the tow; fit-outs
(spyglass, grapnel); squads, landing with E and the garrison; tide keepsakes; the storyteller, the lamplighter
and the fire circle as mechanics; wishes, chains, the Flag and the almanac (deleted, Slice 03b); take-on, give
and the alongside-pier rules; chapter cards and the mood. Friendly towns joining for a price: parked.

Kept because they are already plain: gold per second, the coin on a paying click, the helm and the mouse aim,
the fleet that follows and fires, sinking for good and buying another, the mist and relighting, raids.

## The first slice (what is built first, after the yes)

One playable thing on the dev site, from a new game: home, a ship, one guarded wonder (the Red Sails' sea
fortress at showcase scale), the one blast (ships sink, its walls and gun towers crumble), wreckage picked up by
sailing through it, the fortress's light taken, sunk and bought again. Then Derek plays it. Nothing else first.

## Derek's answers (2026-12-14)

The world is designed by hand first, a real, cool world; the playable slice and the progression are worked
backwards from it. The Red Fort's meshes are fine: it is an early enemy. The wonders are the mid and late game,
far beyond it in scale. Cut oil, the Dry Lamp and the cask carrier: E at a lighthouse lights it. The wish bubbles
over houses (a pink thought bubble with a fish that does nothing on a click) go (gone, Slice 03b). A world that big needs dynamic
rendering: performance is designed in, not found later. Small details may stay or come back later; no runs are
spent on them now.

## The world chart (the director's design)

A new world, 512 a side, open sea under mist. Home at the south, the scale growing outward like rings in water:
- **Near home (early):** town-1, Wreckers' Rock, the Red Fort (meshes; early enemies, kept as they are).
- **The middle sea:** the World Tree (a town in its boughs, the light in its crown), the Upside-Down City
  hanging from its stalk, the Sky Village on stilts and arch bridges, the Drowned Cathedral (spires and a rose
  window out of the sea, its light in the tallest spire).
- **The far sea (guarded, late):** the Sea Wall across a strait, gun towers along it, blown through to pass; the
  Colossus astride a harbour mouth, the light in its raised hand, sailed between its legs; the Babel Spire in
  tiers with gun galleries; the Floating Isles chained to the sea floor, waterfalls off their edges; the Red
  Sails' Star Fortress, dozens of guns, their flagship.
- **The north, last:** the Great Lighthouse, a tower the size of a mountain, seen from everywhere once the mist
  thins.
Each wonder is seen from far off as a silhouette through the mist: that is what makes you sail.
