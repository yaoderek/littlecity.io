# Fighting 27 The Harpooners: pirates to be afraid of      (core)
Rules: `docs/studio/WAVE-2026-12-22.md`. Port 5429.

## Derek, 2026-12-22
"Add roaming pirates that are actually scary, like they'll lance your ship and then drag it in, pretty strong. Make it a real
threat. Powerscale it to your current fleet level."

## The hunt
Black-hulled pirates that roam the open sea and hunt *her*. Not the Red Sails: their own ship, low and mean, a great harpoon
gun on the bow, a winch amidships, hooks along her side, a lantern in a skull. As good as our best hulls.
1. **Dread.** You see them first: a black sail on the skyline and one low horn. They turn toward you, and keep coming.
2. **The lance.** In range, the harpoon gun swings and a line shows on the water for a clear second or more. Turn out of it, or
   put an island or another ship between you. Hit, the lance bites into your hull with a thump and the rope snaps taut.
3. **The drag.** The winch turns. You are hauled in, stern swinging, sails straining; the rope is a real rope with sag and
   strain. Fight it: sail hard away to slow the winch, shoot the winch or the rope to break it, or let your fleet do it.
4. **Alongside.** Reached, they hook on, fire a close broadside and board. You have a few seconds to cut loose with guns.
5. **It costs.** Boarded, she loses real gold (a share, capped) and much of her hull; an escort left hooked is towed off as
   their prize, marked on the chart, and can be won back. Never her last ship, never anything built, never a lost save.
- Beaten: they sink with a hold of gold (what they stole comes back), and the first win gives **their harpoon** as an item for
  her own ship: lance an enemy and haul it in. Make that fun; it is the best reward in this order.

## How strong
- Scale on `fleetStrength` (`src/life/lights/fighting/kraken/fair.ts`), read once as the hunt begins: strength 1 to 2, one light
  hunter; middle, a big one with two harpoons; a big fleet, a pack of three with a flagship that lances two ships at once.
  Always a little stronger than she is: standing still loses, a good captain wins hurt. Test that at every step, with a simple
  careful player and with one who does nothing.
- **Fair:** none in home waters or by a friendly harbour (they break off at the harbour mouth), none in the first hour's
  steps, never with a kraken, serpent or wonder fight, nothing fired from off screen, no second lance on a ship already
  held. About one hunt every 12 to 15 minutes of open sea, nearer in dangerous waters. She can outrun them with a good start.
- Roaming is real: they show on the chart when seen, can be met hunting a trader (help it for gold), and can be avoided.

## Uses what is there
The one health bar (their winch as a small segment), fight music, `helmsman.ts` for sailing, ships' solid hulls, the raider and
trade-route code. Read the serpent (`fighting/serpent/`) as the model for signs before attacks. Mind the frame: no frame
over 25 ms with a pack of three. On a phone the same fight works with the stick and the fire button.

## Scenes and tests
`ready=harpooner` (one, coming at her), `harpooner-drag` (just lanced), `harpooner-pack` (a big fleet against three),
`harpooner-won` (one hit from the reward), `harpoon-hers` (her own harpoon and something to use it on).

## Result

**What the game now does.** On open water away from home a black sail shows with one low horn; near enough, the Harpooners turn
on her. In range the gun swings and a line lies on the water for about two seconds. Hit, a rope hauls her in and she is swung
alongside; irons go over the rail, a broadside, and boarders eight seconds after the hooks. Sail hard away to slow the winch;
shoot the winch, the rope or the ship. Boarded, she loses 15% of her gold (120 at most) and about 70% of her hull. An escort left hooked is
towed to a lair, red on the chart, in the Missions, and is hers again when she beats its keeper and sails up to it. Beaten, they
sink with their gold and what they stole. The first win gives their harpoon: F (a button on a phone) throws it at the ship she
points near; it is hauled to her side and boarded for a third of its hits and gold; dragged into another enemy, or aground, it is
stove in. Sometimes they are met hauling in a merchant: save it for 70 gold.

**Strength.** By `fleetStrength`: to 2 a hunter; 3 to 8 a big one with two harpoons; 9 and more a flagship and two hunters. Hits go by
the guns that meet them. Tested at six fleets, from her first boat to a galleon with four consorts: standing still loses at each,
and a careful captain wins, hurt. With the biggest fleet the escorts screen her: standing still may cost ships towed off instead of her own
boarding, and in one of four probe runs the escorts won it late anyway, after she had been boarded and two ships taken. The careful captain won
three of four probe runs there.

**Solid.** Every test fight looks at every tick for a hull in another hull or in land: her ships, the pirates, tows, moored boats,
islands, a mole. Hulls: 0.000. A hauled ship stops at a hull or the shore, and the rope parts. `keepoff.ts` is untouched;
`helmsman.ts` takes one more argument (more hulls to keep off).

**Scenes.** `harpooner`, `harpooner-drag`, `harpooner-pack`, `harpooner-won`, `harpoon-hers`.

**Checks.** Typecheck and lint clean. Tests of the harpooners, her harpoon, scenes (LC_FULL), ships, bar, fleet, duel, foes, wreckage,
serpent, kraken, met, touch, chart and words pass. Free digest `78d81893…`, free-graph passes. Not the whole suite.

**Frames** (`frame-stutter --suite --scenes harpooners`, new; 2560 × 1440, the Mac shared): the show itself 0.25 ms a frame, 13 ms at
its worst. Quieter run: p95 16.8, p99 33.3, max 50.1 ms, 17 of 649 frames over 25 ms; the Grey patrol beside it 26 of 708. Busier run: 61 of
525 against 24 of 580.

**Not done, or not known.**
- "No frame over 25 ms" is not met on this Mac as loaded today. It wants a measure on a quiet one. The interface costs 0.5 ms a frame more than in the
  Grey patrol; not looked into.
- Nobody has played it by hand: the fights were by scripted captains, the pictures by stepped frames. Sounds were not listened to.
- Her crew are not seen leaping when she boards with her own harpoon: smoke, a crash and the gold only.
- The lair itself, with its keeper, is tested in the rules but not pictured.

## 27b, "actually scary" (Derek, 2026-12-22): Result

**The dark.** As they close the day goes down round them over two seconds or so: purple sky, dark sea, town windows lit. A bank of
black cloud stands behind each ship and travels with it, black fog lies about its hull, its lanterns burn red. The calm music falls
silent and a low drum beats like a heart, quicker as they near and as she is wound in. When they sink or run it lifts, over three
or four. It reaches from 52 columns to whole at 20 (`dread.ts`, `src/render/gloom.ts`). Only the Empire's picture is touched.

**The ships.** Every hunter is longer than the longest ship of hers it is after (1.45 times, the big one 1.6, the flagship 1.9) and
taller: black sails, a bow of blades and tusks with a skull lantern, a much larger harpoon gun.

**The bite and the haul.** Planks fly, the view shakes once, the rope snaps taut with a crack. Held, she heels to the rope and drags
white water; the winch clanks quicker as she nears. From the bite to alongside: about 9 seconds left alone, 12 to 15 sailed hard
away.

**The boarding.** Hooks fly, planks drop, men swing over, a fight by torchlight on her deck, her gold carried back; then they cast
off. Cut loose, her boarders leap for their own ship. Her crew do the same with her own harpoon.

**Strength.** One against one at the first is as it was. Each gun of hers adds a little less (the flagship's hits 4 a gun, from 4.6;
the hunter's 3.2, from 3.6), and the most they can take is higher (200, from 150; 72, from 62), since the biggest fleet was winning
by itself about half the time while she stood still. New: a pirate towing one of her ships off, shot for a seventh of its hits,
casts her loose and turns on her. One with her gold runs. Eight seeds each, a scripted captain: a galleon and two frigates, standing
still won 0, careful won 6, mostly in about 85 seconds; a galleon and four, standing still won 1, careful won 8.

**Solid.** The tests found her own fleet's ships could be eased into each other, or into hers, after a fight: fixed in
`fleet.rules.ts` (`clearOfOurs`). Ships of hers cast loose are hulls to the pirates too.

**Frames.** Her fleet laid a whole new way every tick for each ship that was eased a hair off another: up to 20 ms a frame in a
crowded fight, and there before this order. A nudge now shifts the way with her (207 layings to 62 in one fight).
The rules' worst frame there fell from 22 to 33 ms to 8 to 10. `frame-stutter`, 2560 × 1440, the Mac shared, two runs: 4 and 9 of
about 560 frames over 25 ms, against 16 and 14 before; the plain fight beside it had 5 in the second run. The Harpooners' own
drawing: 1 ms at worst.

**Not known.** Nobody has played it by hand or listened to the new sounds. "No frame over 25 ms added" cannot be shown strictly on a
shared Mac: the counts lie near the plain fight's. The lair is still not pictured.
