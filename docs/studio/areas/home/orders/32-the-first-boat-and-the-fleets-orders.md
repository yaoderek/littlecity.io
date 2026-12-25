# Home 32: at sea within five minutes, armed; send ships home; turn houses
Derek, 2026-12-24. He wants a player "out and about sailing" within 4 to 5 minutes, excited by the size of the map. "cut the 150, repairing the boat should be good enough, buying ships can be later. also have the ship start with a cannon, having no cannon is hella annoying".
1. **One purchase before the sea.** Today she saves 150 gold to mend the boat and then 150 more for a first ship. Now the mended boat is her ship: mend it, take the helm, sail. The shipyard and buying a ship come later, asked for by the guide once she has sailed out and come back with something. Guide, Missions, hints and their order follow (`src/ui/lights/guide/`, `docs/studio/areas/slice/orders/04*`); nothing before the sail may lead elsewhere. The mend stays 150 unless your timing says it must be less.
2. **The first boat has a cannon from the start**, fitted, free, working like the others (aim, reach, reload), drawn on her. Nothing asks her to buy or fit a first gun any more; old saves whose boat has none get it. Early foes stay fair to it.
3. **Measure it**: from a new game on seeds 7 and 12, by the guide alone, to the first moment under sail; and again with a slow player (each step 2x as long). Aim: under 4 min and under 6. Say what still takes longest.
4. **The man floats above the boat in the opening.** Put him on her deck, through the whole opening, in every shot. Pictures at full size.
5. **Send ships home.** On each ship's row and card "Send home", and one for all of them: they sail to their berths by themselves and moor. Say plainly what leaving the helm does. Not in the middle of a fight (Fighting 32 is changing `fleet.rules.ts` now: put your order in a file of its own and touch that one as little as you can).
6. **Sell a ship** for half of what she cost, gold and Blocks, asked once ("Sell for 200?"). Her fitted gear goes back to the store. Never the last ship, one in a fight or one at sea.
7. **R turns a house, and any piece that has a front,** before it is placed, with the turn seen in the ghost, and a turn button on a phone as the works have (`turnWorks` in `src/ui/interface.ts`). A house's front is chosen by the dressing rules today: a chosen side wins where a door can stand, and is kept in the save. The Free game's towns must not change (digest) and old saves must look as they did. If houses cannot be turned safely, stop there and report why.
8. **The house icon on a ruin does nothing.** A click mends it or says what it needs ("Bring a light near to mend it") where she clicked.
**Rules**: `docs/studio/WAVE-2026-12-22.md`. New text in nine languages, phone words too. No other price or rate changes: the economy is being designed apart from this. Home 31 works beside you on the menus. Commit items one at a time; report after 1 to 4, then go on.

## Result, items 1 to 4 (2026-12-24)
- **1.** Mended, she is hers to sail: the note and the Missions go from the mend straight to "Set sail". Her dock, the shipyard, felling a tree, the
  Almanac's second note and the shops' errands wait until she has brought something home (new step `bring-home`). The Almanac step before the
  mend stays: it is in Derek's own start order. The mend stays 150.
- **2.** The first boat's long gun is always fitted, free, in new games and old saves; the Guns row's purchase is gone; a boat given back after a
  sinking has it too. Being armed no longer brings the hunters early: on the first sail in the first boat nothing is dealt that hunts her for
  240 s (`DECK.green`).
- **3.** From opening the page to way on her, the storm watched, the guide followed by a robot (`play-start.mjs --first [--slow]`):
  seed 7 3:06, seed 12 3:06; slow, seed 7 4:17, seed 12 4:05. The robot reads nothing and hardly hesitates: a person will be slower. Longest: the
  wait for the mend's gold (53 to 58 s), then the mend itself (about 13 s on the sand, up to 8 of them her people walking down: `HAND_WAIT`).
  One earlier slow run took 5:43: 152 s on the orchard, cause not found, not seen again.
  Found on the way: her helm could not be taken until she had moored, and her card came up over her and took the click. Both mended.
- **4.** Both men sit on her benches and roll with her; so does the helmsman in play. `Walker.sitAboard`, `RIG.sits`.
- **Shared files touched:** `fighting/duel/duel.rules.ts`, `fighting/fleet/pier-helm.ts`, `sea/met/deck/deck.rules.ts`, `sea/start.ts`, `ships/start.ts`,
  `voyage.ts`, `jobs/helm.ts`, `ui/lights/dock.ts`, `app/main.ts` (each a few lines). Not `fleet.rules.ts`.

## Result, items 5 to 8 (2026-12-24)
- **5.** "Send home" on each ship's row and card, "Send all home" over them: each sails to her berth and moors, "Sailing home" then "Moored at home".
  The card says "Leave the helm and a ship stays where she is." Refused while a foe is near. The order is its own file
  (`fighting/fleet/homeward.rules.ts`); `fleet.rules.ts` has only its hooks. Scene `ready=send-home`.
- **6.** "Sell for N?" asked once, on the card of a ship lying at a dock: half of what building her cost, gold and Blocks. What was paid for her tier or
  her upgrades is not given back. Items, fist and gear go back to the store. Never the last, one at sea or in a fight, and not the first boat, which was
  never bought (`ships/sell.rules.ts`).
- **7.** R turns a house, a stall and a windmill before it is placed, seen in the ghost; the turn button stands for them too. Kept in Empire's save, and
  only when chosen, so old saves and the Free game's towns read as before. A side where no door can stand falls back to the dressing rules' own.
  A row dragged with Shift does not carry the turn. Only in Empire: Free build has no such key.
- **8.** A plain ruin's house icon answers every click: mended, or "Bring a light near to mend it." where she clicked.
- **Shared files touched:** `core/world.ts`, `core/whole.ts`, `world/world.ts`, `world/big/save.ts`, `engine/hash.ts`, rules `J06.main-door` and `R-S01.stall`,
  `ui/actions.ts`, `ui/interface.ts`, `ui/length.ts`, `ui/lights/dock.ts`, `ui/lights/finds.ts`, `ships/fleet.system.ts`, `ships/start.ts`, `fleet.show.ts`.
- **Phone (390x844):** the fleet sheet, the quiet start and the turn button looked at. A tap there places at once, with no ghost, so a turn made before the
  tap is not seen until the house stands. Placing a turned house by tap was not tried. The ship's card with its Sell row was not looked at.
