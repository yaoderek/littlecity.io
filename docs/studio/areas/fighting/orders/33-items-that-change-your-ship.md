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

## Result (2026-12-24): the Living Heart and the Drowned Bell
**What the game does now.** The World Tree and the Drowned Cathedral give an item, not a ship. It floats up near her, glowing; she sails through it; a card gives its picture, name and one line, with "Fit it" (E) and "Later". Fitted, the change sweeps over her ship in 2.6 seconds: the Heart from the bow aft, the Bell from the water up. Every kind from the cog up is changed, in her own hull's shape.
**The slot.** One giant's item a ship (the bronze fist counts as one), above her gear on her card; put on, taken off or moved from another ship at any dock, at once and free. A ship gone down: her item is in the store again. Not for the first boat, the skiff or the boatyard's boats. The Almanac shows those still to win as dark shapes.
**Numbers.** Heart: a hit mended every 4 s, pace ×0.7. Bell: enemies within 17 columns aim wide for 6.5 s of every 14, hull ×0.6. The card's speed and hull show it.
**Saves.** A bell ship or living ship is a galleon with her name, damage, gear, upgrades, place and orders; the item is in the store. One that had gone down: the item is in the store. The two ships' code is gone, and the yard no longer lists them.
**Balance**, a galleon with and without (8 fights a cell; won, time, hull left), measured with the Bell at 8 s of 12.5:

| Fight | Plain | Living Heart | Drowned Bell | Isle ship |
|---|---|---|---|---|
| alone, a man-o'-war | 75%, 45 s, 31% | 100%, 48 s, 80% | 100%, 45 s, 88% | 100%, 89 s, 60% |
| alone, eight longships | 100%, 70 s, 66% | 100%, 92 s, 100% | 100%, 70 s, 77% | 63%, 160 s, 93% |
| with a galleon, three men-o'-war | 50%, 70 s, 15% | 38%, 117 s, 60% | 75%, 67 s, 35% | 13%, 165 s, 33% |
| with two galleons, five men-o'-war | 63%, 105 s, 6% | 50%, 173 s, 69% | 75%, 111 s, 15% | 25%, 195 s, 68% |

The Heart pays for itself in time. The Bell was better than plain in nearly every row, so its toll was cut to 6.5 s of 14; the table has not been run again since.
**Scenes.** `item-living-heart`, `item-drowned-bell`, `items-fleet`, `lineup-living-heart`, `lineup-drowned-bell`, `gift-yard` (the card). The board's links to `gift-world-tree`, `gift-cathedral` and `gift-fleet` want the new names.
**A new item** is a file in `src/empire/lights/sea/items`, one in `src/parts/actors/ships/items`, its line in each index and in `gifts.ts`, its picture and its words.
**Not done.** Sky Anchor (the isle ship is still a ship), the bronze fist's new look, Kraken's Arm, Serpent's Crest; so `items-fleet` has two ships changed by the new items, the fist's ship, the isle ship and a plain cog. The speed at 2560×1440 with five changed ships is not measured. The fist still goes down with its ship and is cast again for gold.
