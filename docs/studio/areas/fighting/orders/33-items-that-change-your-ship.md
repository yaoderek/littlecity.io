# Fighting 33: beaten giants drop items that transform your ship
Derek, 2026-12-24: "the fights should drop special items that do things (e.g. the garden ship … should actually be an item that transforms your ship, when equipped.) i dont like the idea of the custom ships. item is better."
**The change**: the wonders' three ships (living ship, bell ship, isle ship: Fighting 31, `src/empire/lights/sea/gifts/`, `src/life/lights/fighting/wonder-gifts/`) become items. An item is fitted to any ship of hers from cog up, and the ship is visibly transformed, whatever her kind: known at a glance from the helm's view.
| From | Item | The ship becomes | It does | Its price |
|---|---|---|---|---|
| World Tree | Living Heart | green wood, leaves on the yards, vines, blossom, a small garden on deck | mends herself at sea, even under fire | slower |
| Drowned Cathedral | Drowned Bell | pale and barnacled, weed on the rigging, a great bell amidships, ghost lamps | its toll makes near enemies aim wide | thinner hull |
| Floating Isles | Sky Anchor | a little isle floats over her on a chain, its windmill turning | aim and drop its bomb over anything | fewer guns |
| Colossus | Bronze Fist | bronze plates and the fist at her bow | the ram, as now | as now |
| Kraken | Kraken's Arm | two arms coil along her sides | seizes an enemy close by for some seconds | wants a rest after |
| Sea serpent | Serpent's Crest | scales and a finned crest down her keel | a sudden dash through the water that throws up a wave | turns wide in it |
One such item a ship, in a slot of its own beside her gear; moved between ships at any dock; one of each. The first kraken's and serpent's present rewards stay with it. Balance as Fighting 31 did: a table of fights with and without; none simply the best.
**The drop is a moment**: it floats up out of the wreck, glowing, and she sails through it; the picture, the name, what it does in one line, and "Fit it" there and then (the change plays on her ship before her eyes). The Almanac shows those still to win as dark shapes. Leave one-file slots for the wonders to come.
**Saves**: whoever owns a gift ship keeps everything: the item in her store and the ship turned into a galleon with her name, damage and gear. The yard no longer lists gift ships; the code of the three ships goes.
**Look**: judged at full size beside the plain ship, for a cog, frigate, galleon and ironclad each. Performance: 60 frames with five transformed ships at 2560x1440.
Scenes: `item-<name>` for each drop, `items-fleet` (five ships, each changed). First report after the Living Heart and the Drowned Bell, whole. Prices and gold are Home 33's; Fighting 32 is in `fleet.rules.ts`, the bosses and reach: touch those lightly.
