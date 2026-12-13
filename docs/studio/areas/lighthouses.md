# Lighthouses

The chain of lesser lighthouses and the Great Lighthouse: the campaign's unit and its standing objective.
The director's own slot (STUDIO.md section 9). This top section is what every agent working on a lighthouse
reads; keep it under 60 lines.

## Direction (Derek's words; newest first)

- 2026-12-13: "The map should be kind of big, [not] so big that's boring to explore. You want to be
  continuously chasing a new objective, which is lighting a lighthouse, and it takes a good amount of
  resources to light a lighthouse."
- 2026-12-13: "Sometimes the lighthouses will be guarded by enemies… with different types of enemies, and
  some of them should be actually kind of hard, that will require significant investment into shipyards."
- 2026-12-13: "It should just kind of be different too, it shouldn't be the same type of gameplay every
  time. Some lighthouses could be heavily walled off so you can't just use traditional tactics, maybe you
  have to do some of the creative stuff to get around it, or there's some interesting mechanic, or it's
  just a lot of enemies… or requires intervention from you with nukes or whatever."
- 2026-12-13: "The old nations, the Red Sails, the Iron Fleet, are part of this as well, where they're
  defending some of the sub-lighthouses to get up to the Great Lighthouse."
- 2026-12-13: "Finally you get to the Great Lighthouse and that's kind of your boss fight, and then you've
  conquered the whole map, and from there you just free build and continue."
- 2026-12-13: "Any new territory you discover, you can build in this."
- Third person everywhere. A campaign of several days, not ten minutes.

## The director's calls (2026-12-13; a proposal until the Survey decides the detail)

- **About ten lesser lighthouses, then the Great one.** They are a chain outward from home. Sea's measure:
  each stands within 70 columns of one already lit for the first boat (lit water 30 plus her lamp 45), 105
  for a ketch or cog, more only for a galleon. The chain's order is what `nextLighthouse()` answers, and
  the relit light's beam comes to rest on the next one (Sea order 03 draws that).
- **One lighthouse is four things:** a place (a headland, a rock, an islet, a town's mole, a fort), a price
  (gold, and for some a thing that must be made or carried: oil, blocks, a good), a guard (none, weather,
  beasts, bandits, walls, a nation), and a trick (the one thing about winning it that no other shares).
- **Relighting one always gives the same four gifts:** its water is lit (Sea), its ground comes out of the
  mist and can be built on, something of its own comes home (a keeper, a find, a good, a ship), and the next
  one is pointed out. The gifts are how the empire grows; the guard and trick are why it takes an evening.
- **Each is one folder of new files found by name** (HOW-TO-WORK.md): its rules, its drawing, its lines in
  nine languages, its test, its prepared scene. Adding the eleventh edits no shared file.
- **The first three need no fighting** (Fighting's core is not built yet): they teach the chain with price,
  place and a peaceful trick. Guarded ones come as Fighting's gun, squads and fleet command land.
- **Today:** the world places one dead beacon (`src/world/big/finds.ts`, id `beacon`) at 900 gold, growing by
  half (`BEACON` in `src/empire/lights/sea/tuning.ts`), and each beaten nation fort relights its own. Those
  become lighthouses of the chain; nothing already playable is lost.

## Log
