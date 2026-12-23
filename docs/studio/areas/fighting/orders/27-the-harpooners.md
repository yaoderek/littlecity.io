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
