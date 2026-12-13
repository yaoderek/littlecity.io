# Sea

Sailing, finds, weather afloat, things met, shipwreck, the shipyard, ship kinds. Every Sea agent reads this top section.

## Direction (Derek's words; newest first)

- 2026-12-13, after sailing the dev site: "I prefer cursor-based look around instead of drag to look
  around. Dragging is kind of annoying" (this replaces click-drag below; Fighting 10b). "The salvage
  animation is so clunky and it glitches through other ships, and your ship glitches through other ships as
  well" (Sea 14, 17). "I really like the E to interact… I'm a big fan." The first boat: "you repair the
  boat, and then you're really confused as to what to do. You should have to build a pier first to repair
  the boat, and it should be a very obvious quest, and buying the lamp oil should also be very obvious. It
  should just sit in the dock until you repair it" (Sea 15, 16).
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

## The core (decided by the Survey 2026-12-13; numbers may move a third once played)
- **A voyage.** The sea within 30 columns of home's pier or a lit lighthouse is lit: calm, bright. Her lamp carries
  her 45 columns past it, thinning as the sea darkens and rises in plain sight; at its end she ships water, 8
  columns on she founders. The player always holds the helm. Each lighthouse lit pushes the dark back.
- **A bigger ship** is steered the same (click her: Take the helm). Ketch and cog: lamp 80, heavy sea. Galleon: 140.
- **Fitted out.** The beached boat is mended for 150 gold. Three crates then stand on the pier, each a click, seen
  aboard, kept for good: lamp oil 60 (needed to cast off), spyglass 80 (Space: far shapes), grapnel 80 (salvage).
- **The lighthouse to chase.** Any within 90 columns stands above the mist: dead, a dark pencilled tower with birds;
  lit, a warm glow. One lit, its beam swings once to rest on the next dead one, which pencils in on horizon and map.
- **New ground.** As the lamp catches, colour runs out to the light's reach, the rower plants the player's pennant,
  the view lifts over the shore and the build bar opens on it, once. The map draws it as theirs.
- **Shipwreck is a small voyage home.** The crew take to the dinghy and the player steers it (slow, cannot sink) for
  the nearest light. The hull lies where she sank, on the map, kit and cargo kept; any boat may Raise her for gold.
- **One way to act.** The nearest thing in reach wears one ring and one word; E, Enter or a click does it. Acts are
  files in `src/life/lights/sea/acts/`: Fighting adds `gun.act.ts`, offered on a foe, and fills a ship's `guns`.
- **The shipyard**: slip, shed, sail loft and quay set touching on a shore. Click it: each kind drawn and priced;
  her hull grows on the slip, then berths, one hull a berth. Click a ship: Take the helm, or Send her to a harbour.
- **Never:** 20 seconds with no shape to steer for; an unseen wall; words alone; a timer or bar; a loop; a boat
  stuck, or through land or hull; a panel over the sea at the helm; a loss for good.

## Slots (one entry: one folder of new files found by name: rules, drawing, nine languages, test, scene)
- **A thing met at sea**, `sea/met/<name>/`: when and where it appears, how it moves, what it does to a ship, its
  act, its end; seen from 20 columns off. Proofs: squall, castaways' raft. After the gun: bandit sloop, sea serpent.
- **A kind of find**, `finds/kinds/<name>/`: place, look in mist, act (price, kit, pay), map mark. Proofs: bell
  buoy, dive. **A kind of ship**, `ships/kinds/<name>/`: price, slip, lamp, guns, hull. Proofs: ketch, lightship.

## Known faults (seen 2026-12-13, pictures in `.context/survey/`)
Open sea: a blank mist wall, 50 s with nothing to steer for. Rough sea looks calm: words, the helm wrested round,
turned back beside Shingle's calm pier. W into a beach notch: stuck 110 s. Two panels over the sea. Mend costs
blocks; no fitting out; shoal offers nothing; no dive; relight is small; yard card shows minutes; ship card far from
her; hulls crowd the pier; a map bubble hides a wreck's name; grey slab sea stacks. ~~Salvage bubble off.~~

---

## Log

- 2026-12-13: brief written from the first build's notes. No survey yet.
- 2026-12-13, the Survey (order 01). Played the built copy, seed 7, in nine scripted runs of about two minutes:
  `ready=voyage`, the seaway and its finds, `beacon` relit, two sails past the edge and home, `shipyard`, `launch`,
  `route`, houses built on lit ground, the shoal. Kept as good: she answers in a second and glides; drag and wheel;
  near land the pencilled town through warm mist, the wreck and its rowing boat, the climb to the lamp.
- Decided: the dark is set by lights, not by a band across the map. The band turned her back by an unseen hand beside
  a calm pier; a lamp is read off the boat, and makes every lighthouse lit the reason the next is in reach. Kit is
  bought once and never burns down: oil used by the second would be a timer. Shipwreck is steered, not shown, so
  losing is play, and the hull waits. Met proofs are one harm and one kindness (squall, castaways); the waterspout
  is a card; bandits and the serpent wait for the gun. Orders 02 to 08 are in `sea/orders/`.
- For the director: at 2.6 columns a second the 256-column world is 100 s across; see the Asks in order 01's Result.
