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

## Result

**Part 1, send home: done.** The card by a ship pointed at has "Take the helm", "Send home" and "Upgrade", a click each, and stands still. The same on her boat on both maps, on each Fleet row, and "All home" at the top of the list. At the helm **H** takes the ship she sails home (on a phone, the button by the ship's), the eye aboard; any steering key takes her back at once; there, the helm is left, the view eases out to the town and she goes in to her own berth. On her way: "Going home" and "Stop here". Her trading ships too, their escorts with them.
The way (`src/empire/voyage/way-home.ts`) goes round land and outside every standing gun and wonder's water. It leans away from where patrols are and will soon be (`fleet/guns-known.ts`); when one is about to cross before her she lies still till it has passed, two minutes at the most ("She waits for a patrol to pass"). In 18 voyages run in the rules with the real patrols, 17 got home without a hit and one ship was lost; the longest wait was 48 s. Only the ship sent home waits and looks out: ships that follow her helm trail behind, and in one voyage of the built game one of two was lost on the way.
**Part 2, ships mend: done**, as ordered (`src/life/lights/fighting/mends/`). Her bar with a small hammer: the card, the helm's tag and own bar, the Fleet row, both maps.

**What else changes**: the old rule (a hit off every ship each 12 seconds while nobody is at a helm) is gone, this one in its place. Pumps mend a hit every 20 seconds besides, in a fight too, and say so in the Shop. The card's Hull bar shows how whole she is, no longer how her hull compares with the best ship's. The fleet lesson's tag waits while the card is open.

**Scenes**: `send-home`, `mending`. **Tests**: `way-home.test.ts` (ten far places; a whole voyage past a patrol), `homeward.test.ts`, `mends.test.ts`. `tools/check.sh src tools tests` passes, Free's digest and the old saves with it.

**Not done**: sending a ship home out of the middle of a fight is still refused (Home 32).
**Not checked**: a phone; the languages by eye; a trading ship sent home in the built game; damage going with the hits by eye (it is drawn for the first boat only); the sounds by ear; `perf:edit`.

**Traps**: `.lc-ui.lc-lights .lc-sea-bubble` has `z-index: -1` (finds.css): a tag put on a card needs `.lc-act-row`, or it takes no click. At a helm the mouse is held: buttons there are for phones. The foes' list has a patrol only near her: read its bag.
**For Home 40 and Fighting 40**: the one tag is `actTag` in `src/life/lights/tag/tag.ts`; as a row on a card add `lc-act-row` in an `lc-act-rows` box (`tag.css`).

**Asks**: (Fighting) the Colossus, the Floating Isles and the Cathedral keep what she did when she sails off; the order takes it that a boss left alone mends. With ships that mend for nothing, those three can be won by going back and forth. Shall they mend too?
