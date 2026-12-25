# Sea 45: a treasure map takes you somewhere, and pays
Derek, 2026-12-24: treasure maps "should always orient to have your boat face right side up", "when it's open it should open up initially and then move to a small corner of the screen", "clicking M should be main map … it could just be superimposed into the main map, just toggle it off", "it should drop items that are equippable, I don't know if the captain's flag is an equippable thing", "everything's just too close together … should lead you to an actual region".
1. **How it is read.** A new map unrolls large in the middle for a moment, then slides down to a small corner and stays there while she hunts (N folds it away and back; click makes it large). In the corner it is turned so her bow is always up, she a small boat in the middle or at her true place, the trail and X turning under her smoothly; words stay upright. It never covers the small chart, the Missions, health or keys at 1280x720 or on a phone.
2. **On the main map** (M): the trail and the X drawn on it as ink, with a small toggle. M always means the main map.
3. **Far.** Today's hunts are a stone's throw. Rework where they lead: the first map a short one (2 to 3 min of sailing) so she learns it; each later map leads into a REGION she has not been to or barely knows, 4 to 8 min away by a cog, the trail passing two or three things worth seeing (use what the world has: `src/world/big`, regions, towns, ruins, wonders seen from afar), and ends in a place with character (a cove, a lagoon, under an arch, a wreck's lee), never open flat water near home. Danger at the end grows with the prize. Measure: for seeds 7 and 12, each map's distance, sailing time and region, in the Result. An old save's open map stays valid.
4. **It pays in things she can use.** Fighting 33 (`sydney`) is building items a ship can equip that change what she does: read its order and code, and use its slot and its store, no second system. The keepsakes of today (the captain's colours, parrot, golden gun, fireflies…) become such items: each looks as it does AND does one plain thing said in a few words (for example the captain's colours: towns greet her as a friend; fireflies: she sees further by night; the golden gun: every tenth shot hits triple). No two the same as each other or as a boss's item. Gold beside it by `docs/studio/economy/README.md` (a windfall for her stage, about half a trip's worth).
5. The dig itself: a moment. She stops at the X, the crew hauls it up, it bursts open, the item is held up big with its name and one line, and one click fits it to her ship.
Rules: `docs/studio/WAVE-2026-12-22.md`, nine languages, phone. The B key and M key are Home 31's work, on `lights/main` already. Scenes for each step; judge it by playing one hunt whole from the helm.

## Result
Built on `yaoderek/sea-treasure-maps` (2026-12-24); `fix/next-check` (ed792f0ff) is merged into it, the branch itself is not merged anywhere.

**How it reads.** A new map unrolls large, stays 3.6 s, and slides to a torn piece over the small chart (under the ship button on a phone).
There her bow is always up and the land, trail and X turn under her; the letters stay upright. N folds it away and back, a click makes it
large. M is the main map: the trail and X are on it in ink, with a button in its corner that puts them by.

**The dig.** E at the X: she stops, the view goes in one move to her and the X, her crew heave on ropes, the chest bursts open and the thing
is held up with its name and one line. "Fit it" (E, or a tap) puts it on her and her sail drops open. The view flies back and she sails on.
By night the open chest lights her crew. Nothing sees or fires on her meanwhile. The old whale at the end has the same move, from further off, with one closer look as it comes up.

**What they do.** All in Fighting 33's slot and store, one item a ship; her first boat has the slot too.

| Map | Item | Does | Sloops at its X |
|---|---|---|---|
| 1 | The old captain's flag | every town she sails up to is a friend | |
| 2 | Fireflies | she sees twice as far at night | |
| 3 | Striped sails | 15% faster | |
| 4 | Parrot | robs each ship she hits, once, a fifth of its worth | 1 |
| 5 | Golden cannon | every tenth shot is a gold ball and hits three times as hard | 1 |
| 6 | Ghost sails | enemies do not see her until 20 columns, or until she fires | 1 |
| 7 | Golden figurehead | gold and Blocks in the water swim to her | 1 |
| 8 | The Moon Pool | a place, not an item | |
| 9 | Fishbowl | a shot that just misses her flies back | 2 |
| 10 | Star kite | storms and whirlpools cannot hold her | 2 |

Beside each, gold worth half a trip for her stage (`PAY.places.treasure`). Older saves keep what they found: the last thing goes on her biggest
ship with a free slot (or her first boat), the rest into the store. An open map stays valid; a first map still lying near home is laid again once.

**Far.** Along the drawn trail, steering counted. Seed 7, and seed 12 where it differs. (Map 1 is not in this measure: it was changed after,
and is given as sailed in the game, seed 7, by her first boat.)

| Map | Columns | By a cog | X in | Passes |
|---|---|---|---|---|
| colours | 534 | 156 s, first boat | between the cliffs by the Gull Arch | Mossback, Otter Reef, World Tree |
| fireflies | 968 | 4.5 | the far north-west shore | World Tree, Cathedral, Sky Village |
| stripes | 957 | 4.4 | the west, Stilt Shallows side | Sky Village, Star Fortress, Colossus |
| parrot | 984 | 4.7 | the middle of the world | World Tree, Upside-Down, Greenhaven |
| goldgun | 1006 | 4.7 | the south-west | Floating Isles, Red Harbour, Colossus |
| ghost | 878 | 4.1 / 4.0 | the far south | Sky Village, Star Fortress, Colossus |
| goldhead | 881 / 856 | 4.1 / 4.0 | the south-east | Sea Wall, Floating Isles |
| moonpool | 1044 | 4.9 | open water in the middle, inside the Sea Wall | Upside-Down, Babel, Sea Wall |
| fishbowl | 879 / 887 | 4.1 | the north-east | Floating Isles, Sea Wall, Upside-Down |
| kite | 976 | 4.5 | the far north-east | Star Fortress, Floating Isles, Babel |
| great | 1127 | 5.3 | open sea in the east | Babel, Floating Isles, Iron City |

After this was measured, places where a map lies were moved a few columns further off the shore.
Getting to where a later map lies is a sail of its own, 100 to 780 columns from the last X. The first map drifts off the first town she met,
never within 70 columns of home.

The town lies between the wreckers' sloop and the Red Sails' longships, so where the short way runs under a gun the trail bends wide round it.

**Played.** The first hunt whole from the helm with real keys, headless, seed 7: bottle to X in 156 s, not fired on, then dug, fitted and on.
Sailed again after the merge: 157 s, not fired on, the flag fitted. The later maps were measured, not sailed whole.

**Scenes.** `treasure-found`, `treasure-route`, `treasure-x` (`&at=night` too), `treasure-guarded`, `treasure-moonpool`, `treasure-great`, `treasure-items` (a fight), `treasure-galleon`.

**Not done, or not seen.**
- Seen working in a fight: parrot, fishbowl, gold ball. Not seen in play: the flag's friendship, fireflies' sight, ghost sails, figurehead, kite against a storm.
- Seed 12's first trail was not measured or sailed after its last change; the test only shows that her boat fits along the trail without that bend.
- An older note can speak against the trail in a rough sea ("Better turn back"): it came up once on the way to the first X.
- Striped sails were seen fitted and drawn; the speed was not timed.
- The other eight languages were not looked at on screen.
- Frame time was not measured.
- Only the English was read on screen; the other eight languages are written, not seen in place.
