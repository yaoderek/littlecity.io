# Sea

Sailing, exploring, finds, weather afloat, things met on the water, shipwreck, the shipyard and ship kinds.
The first area to open. This top section is what every Sea agent reads; keep it under 60 lines.

## Direction (Derek's words; newest first)

- 2026-12-13, the campaign: "You can rebuild your boat with gold and you buy stuff for your explorers and
  you go out and sail your boat around, and then you're like oh shit, this is new territory, and any new
  territory you discover, you can build in this." "The map should be big, [not] so big that it's boring to
  explore: you want to be continuously chasing a new objective, which is lighting a lighthouse." "You
  should build shipyards out of four pieces… you click it and then you can buy a boat to build… different
  types of boats to man… move them around, dock them to harbour." "Third person sailing is good."
- 2026-12-13: "You want to have first a very solid core, which is: sailing gameplay is good and fun to play.
  Then you could have a lot of easy small sub-teams working on small stuff": "if I'm sailing around maybe
  I'll fight random bandits, maybe there'll be sea monsters to fight, maybe there'll be storms, maybe you
  could get shipwrecked. What happens then? Is the behaviour good?" Sea monsters and tornadoes are "easy
  things to add for a single sub-agent".
- 2026-12-09: "I like the vibe of this unexplored game. Take inspiration from Sky… capture that magic and
  energy." The mist is warm cloud; exploring carves it away for good.
- 2026-12-09: "Boats should blaze a path outwards… WASD… a little bit faster… the whole point is to actually
  explore." "When sailing around we should have click-drag to look around… and allow you to click, because
  eventually we will have boats with cannons, and you need to do actions like explore wrecks."
- Earlier the same day: "getting in a boat to look round and discover territory" is one of the mini-games
  that add playtime; "this map exploration and building your empire is really a big important piece."

The previous director's reading, not Derek's words: the sea is where the campaign's hours come from. A
voyage should always have something on the horizon to steer for and something that happens on the way.

## The core (a proposal for the Survey to test and rewrite)

Sailing is fun with nothing else in it when: she answers the keys at once and carries her way; wind and
swell can be felt but never fought; the cloud parts ahead of her and stays parted; there is always a shape
at the edge of sight; and getting home is never a chore. To settle in the core:

- What a voyage is: how far a skiff may go, what makes the player turn back, what a bigger ship changes.
- Danger at sea and what losing looks like. Shipwreck must be a story, not a punishment: the design's rule
  is that nothing is lost for good.
- Acting from the helm: one way to act on whatever is in reach (E or a click), which ship guns will reuse.
- The slots below, each proved by two real pieces.

## Slots (for the core to define)

- **A thing met at sea**: appears by place, weather and chance; plays out; ends. Bandits, a monster, a
  waterspout, a storm front, becalmed, castaways.
- **A kind of find**: something lying in the world to come upon and act on. Five exist.
- **A kind of ship**: what the shipyard can build. Cog, skiff and galleon exist in the rules.

## What exists

- The boat and helm: `src/life/lights/sea/` (WASD, 2.6 columns a second, drag to look, wheel to zoom, E or a
  click acts on the nearest thing, a 16-column explored swath kept in the save, wind and a wake).
- Finds: `src/life/lights/finds/`, `src/parts/lights/finds.ts`, `src/ui/lights/finds.ts` (wreck with a
  chest, old ruin, dead beacon, shoal, bottle with a chart fragment; reefs; marks on the map).
- Ships: `src/life/lights/ships/` (shipyard, hulls built on the slip, the launch, cogs on routes).
- Scenes: `ready=voyage`, `beacon`, `shipyard`, `launch`, `route`.

## Known faults

- Hulls overlap at the pier and the slip; a ship casting off passes through its neighbour.
- The wreck's salvage bubble sits about 1.5 columns off the hull; a chest bubble shows on the map.
- A stretch of empty sea toward the near map corner (27–53 columns out): nothing to find there.
- The first ship leaving a pier costs 86–115 ms once. The rough sea's look and the sea stacks are plain.
- The design promises a dive for a wreck's chest; check whether anything of it exists.

## Card ideas (seeds only; the Cut run decides)

Bandit sloop; sea serpent; waterspout; squall; fog bank with a bell buoy; whales; a drifting castaway; a
ghost light; flotsam after a storm; a message in a second bottle that points at the first; a sunken bell;
birds ahead of the bow that lead to land (asked for in the art review); the light that answers when a
beacon is relit; shipwreck, washing ashore, and the walk or the rescue home.

## Share of the campaign

About three hours of play, most of it in the near sea and on the way to each nation.

---

## Log

- 2026-12-13: brief written from the first build's notes. No survey yet.
