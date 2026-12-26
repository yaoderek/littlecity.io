# Sea 48: home and healed

Derek, 2026-12-25: "have like a button on hover or like maybe in the ship card to like return it to base. That way like you can return your various ships to base like much easier, like return them to home base (with autonav) […] there needs to be a way to heal the ships maybe like mooring a ship like heals it back to full health and also like ships should heal over time like as you sail otherwise like your ship is just low HP forever and it's like kind of sucks"

1. **Send home, where she looks.** It is there (`homeButton` in `src/ui/lights/dock.ts`, Home 32) and he never found it: it lies in the ship's full card. Bring it out: point at any ship of hers and the small tag by it has "Send home" beside what it says now ("Take the helm", "Join your fleet"), one click; the same on her small boat on the maps (Sea 47), on each row of
   the Fleet list, and "All home" at its top. At the helm: a key and a button beside M and B that takes the ship she is sailing home by itself, the eye staying aboard, any steering key taking her back at once. On her way she says "Going home" on that tag with "Stop here". It must work from anywhere in the world: found round land and through straits, not stuck, not
   led through a town's guns or a wonder's; if a foe comes she runs on, and says so once. Her own trading ships as well. She moors at home by herself, beside the others (Sea 47).
   No more than two or three things on one tag, in the game's own look, never jumping about; on a phone a tap shows it.
2. **Ships mend.** Every ship of hers, the one she sails, her fleet, those lying alone:
   - **At a pier or at anchor in a harbour of hers or a friend's:** back to full in about ten seconds, with small hammers, planks and a sound, the bar filling up. Free.
   - **At sea, out of a fight for about ten seconds:** she mends by herself, steadily, full in about two minutes, faster never needed; a hit stops it for ten seconds. Shown quietly by the bar filling, and a small mark on it, no words after the first time.
   - A missing mast, torn sails, fire: they go with the hits as she mends.
   - What mended before stays worth having: her pumps also mend in a fight; the explorer mends twice as fast; the tug's rope mends as in port. Say what else changes.
   - Never a foe, a boss or a wonder's wall by this rule. A sunk ship stays as it is today. A fight must not be won by waiting it out: a boss that is left mends as well, as it does now.
   - The bar of a hurt ship is seen on her tag, the Fleet row and the map card.
   Old saves: a ship that was hurt opens hurt and mends.

Free game unchanged. Few tests: the way home from ten far places, mending in port, at sea, after a hit. Nine languages. Scenes: `send-home` (far off, three ships, one hurt), `mending` (two hurt ships, one at the pier, one under way).
Send 1 and 2 apart, as each is ready.
