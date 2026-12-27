# Home 41: it explains itself, and it is comfortable

Derek, 2026-12-26: "get some performance, qol, bugfix, and general intuitive agents going". Earlier: "intuitive gameplay"; confusing = wrong; text only where it does something; missions wait for a click; no ordering around.

You are a new player's eyes. Play the first hour from an empty game, and then an hour of a middle game (prepared scenes: docs/studio/play.txt), by script, with pictures at each step. At each step ask: would someone who was told nothing know what to do, what this is, what just happened, and why they can't? Write the list (worst first, at most 25) into this file, then mend from the top.

## Look at least at
- Building: what a click will do before it is clicked; why a place is refused, said where the hand is; undo, take back, turn; the price against the gold; how long until she can afford it.
- The town's income: what earns, what would make it earn more, all from pointing at it.
- The ship: taking the helm, leaving it, mooring, changing ships, sending home, buying, the keys shown when they matter and gone after.
- The Shop, Fleet, map, Missions and Almanac: closing with Esc and with a click outside, staying where they were, no card moving under the pointer, the same words for the same thing everywhere.
- Coming back to a saved game: where was I, what was I doing.

## Rules
Mend by making the thing itself clear (its look, its place, its answer to the pointer) before adding a word. No new mechanic, price, tutorial, card or message series. Small finished mends, a commit each.
Borders: phone layout is Platform 35's, the Graphics menu Platform 36's, areas and the map's areas Sea 49's, crashes and wrong behaviour Platform 37's, plain looks Look 09's. What you find for them, send to the director in your report.
A mend that changes how something is played, not only how clear it is: do not build it, put it in the report as a proposal of two lines.

## The list (2026-12-26, played by script: the first minutes from an empty game, `earning-town`, `map-fleet`; worst first)

1. No Blocks left with a House in hand: the note says "Click a tree", and the click only answers "No blocks left", which also says to buy some before there is any gold.
2. While a new ship waits to join the fleet, no building in town says its name or what it earns.
3. The Buildings bar is pictures and prices: what does not earn (Dry dock, Sea fort, Cannon, Lighthouse) has no name anywhere but the browser's own slow label.
4. "Not enough gold" never says how much, nor how long until she has it. A Dock refused for gold said "No blocks left".
5. Esc does nothing on the town's map; on the same map at a helm it closes it.
6. A click on the town leaves the ship menu and the shipyard's card open; every other card closes.
7. With no Blocks the square is a red cage, with no word why until it is clicked.
8. "Nothing in hand: just look around" comes up when she only opens another tab of the bar.
9. Two refusals in a row lie over each other.
10. The fire's price is a bare red "60": of what, for what?
11. The Missions in town and at the helm name different lighthouses ("The Fallen Tower", "Wreckers' Rock").
12. "Tap the bubble" on a computer, where everything else says click.
13. The guide's hand covers the name of the Buildings tab.
14. The second house empties her hand without a word: the next click on the ground does nothing.
15. After Esc at the helm, out at sea: nothing says how to take the helm again until the pointer finds the ship.
16. "R turn" by the pointer lies over what the piece in hand would earn, and over why it does not go there.
17. A saved game always opens at the fire, wherever she had been looking.
18. The boat's tag says "Mend 50 · 22 short": short of what, and in other words than everywhere else.

## Result (first part)

Mended: 1 to 10, 12, 14 to 18. How much more gold and how long is said by one maker, `src/ui/lights/short.ts`, wherever gold refuses.
Left alone: 11 is on purpose (the goal is the light nearest to her ship when she is at a helm, `lighthouseNext`), see the proposal.
Still open: 13 (the hand has to stand over the tabs to point at the bar; the name shows again as she takes the piece).
For Platform 37: closing the page loses up to the last 15 seconds. The empire's save on leaving is a read and two writes one after the other (`src/app/lights.ts` `write`), and the browser ends the page before the last one.

Proposals, not built (they change how it is played):
- The next lighthouse stays the one she set out for, instead of changing to the nearest as she sails. She would never see her goal swap on the way.
- Buying Blocks: the first costs 14, ten together 590 in `earning-town`. The first ten could cost alike, so "Buy 10" is not such a shock.

## E answers what waits for her at the helm (Derek, 2026-12-27)

One piece: `ask(id, { words, act }, { key: 'X', words, act })` in `src/life/lights/ask/ask.ts` (`askClose(id, close)` for "E Close", `unask(id)` puts it away, `keyCap('E')` is the drawn key alone). At the foot of the screen in the middle, always. While it is up, E and Enter are its alone; the helm's own E and its tags wait. A click does the same; on a phone it is the button without the key.

What waits for her at the helm, and what it did before:

| What | Before | Now |
| --- | --- | --- |
| The shipwrecked's talk, each line | the word "Next", no key | E Continue |
| Their question | two buttons without keys (E said yes) | E Come aboard, X Not now |
| A giant's item, or one hauled up from under the X | a small E in the card; "Later" had no key | E Fit it, X Later |
| The same on a ship too small for it | no key shown, E did nothing | E Keep it in the store |
| The board of the races | an Esc in its corner (E closed it, unsaid) | E Close (a race by its number, as before) |
| How a race ended | an Esc in its corner, R in its foot | E Close, R Again |
| The treasure map, large | nothing shown (N or Esc) | E Close |
| The world map (M) | a cross | E Close |
| A ship of hers chosen on it | a button without a key | E Take the helm, X Close |
| The ship menu (B): ship, shop, fleet, trade | a cross | E Close |
| A lighthouse lit: its picture and what it gives | any key ended it, unsaid | E Continue (it still goes by itself) |

Do not wait for her, so they have no answer at the foot: the films (they play on; their quiet corner says "E Skip" with the same drawn key), the passing lines (a town's words, an unlock, a fight won or lost, her ship sunk and brought home), a new area's name, the Missions, the fleet lesson's note (X skips it, as it said), the raid's alert. What she sails up to (moor, talk, take, raise, tow, cargo) had its E on its own tag already.
In the town: a launched ship's line "Take her helm?" shows the same key.

## The first boat, buying, and the middle game (2026-12-27; `first-launch`, `next-ship`, `first-road`, `golden-town`, `guard-harbour`, `sent-trading`), worst first

1. "Buy a fishing net" clicked: nothing seen. Mended: the ship menu opens on its Shop, at the net, its row glowing a moment ("Buy a mortar" the same).
2. "Light The World Tree" clicked: a map of white mist with a mark alone in it. Mended: far enough back that her boat is on it too, ashore and on the helm's map.
3. A Cannon in hand from the Missions, while the guide still said "Click the shipyard and build a ship" with its hand there. Mended: another mission begun lets go of the one before.
4. Ten Blocks too dear said "None left. More for 5,898 gold, or beat a raid" with 267 Blocks held, over the prices. Mended: how much gold is missing and about how long that takes, above the card.
5. The guide's hand on Path still covered the N of "Nature", and its gap stayed after the hint had gone. Mended.
6. The next lighthouse's name twice on the town's map ("Light The Fallen Tower", "The Fallen Tower"). Mended: once.

Left alone: "Build a ship" clicked says nothing while a passing line is up (one message at a time, on purpose). Clear as they are: the boat mended and launched ("Take the helm" under the hand), the shipyard's card, the trade menu, the Fish market and the Mint from the Missions.

## The new things of 177, and more of the middle game (2026-12-27; `golden-town`, `wreck-net`, `wreck-rare`, `new-area`, `map-fleet`, `fleet-command`, `race-1`), worst first

1. The menu open: the town's hand, tags and glow were drawn over it. Mended: the menu lies over them.
2. The shipyard's card stood over the lower half of the gold count while a ship was on the slip. Mended: it ends under the count.
3. A ship too dear was only grey: not which of the two she lacks, gold or Blocks. Mended: the half that is short is red.
4. A foe's name as it comes in sight ("Longship") lay over the name on the health bar. Mended: a passing line stands under the bars.
5. "Found in wrecks" on the Shop looked like something to buy. Mended: each says "Yours".
6. The Ironclad's price ran to the edges of its button. Mended.

Clear as they are: the Firecracker from Unlock to Build, the slip's time, "Wren is launched · Take the helm", "E Take her helm?", her first rocket; a wreck's find ("E Put it on") and the mission after it; the Graphics menu (Auto and what it chose, the tick, the town changing behind it); a new area (its name, the gold, what the town earns more, "2 of 45 areas"); a mission's place on the helm's map; a race's start and "Race called off".

## The mortar, the end of a race, and a new game in the rebuilt world (2026-12-27; `mortar`, `race-1`, `firecracker`, `ashore-chest`, `ashore-hermit`, `ashore-village`, `new`, `set-sail`), worst first

1. The first voyage lost its goal after eight seconds: the coins afloat at the harbour's mouth counted as "brought home", and "There's a dark lighthouse out in the mist" and its pin went, with nothing after them. Mended: at the helm the errand stands till a wreck is emptied or a beacon lit.
2. "You need a fishing net: right-click your ship, then Shop", said at the helm, where a right-click does nothing. Mended: "B, then Shop", there and under the helm's Missions.
3. Two or three things at the foot of the helm's view: the keys, a passing line, "E Open the chest". Mended: one at a time. A passing line takes the keys' place; it waits while an answer or the first "W to sail" is there; "E ..." stands over her hull's bar.
4. A new area's name over a foe's bar and the pointing hand, under a race's count and under its result. Mended: bar and hand wait for the name (the first shot brings the bar at once), the name waits for the count and the card. The hand never lies on the bar.
5. The mortar and the glider: "Frigate or galleon only", but an ironclad takes them too. Mended.
6. In the Shop and on the Ship tab a price too dear was only grey. Mended: what is short is red, as at the shipyard.

Clear as they are: the mortar's ring and "Mortar · click", the blast, "Tower taken"; a race to its end (place, times, the next medal, E Close, R Again); the chest, the hermit's chart and the village's rockets; the new game up to the boat's mend (house, house, tree, new land, stall, 50 gold).

Proposal, not built (the pin is Sea's): the pin of a mission points straight at the place. The very first one, the dark lighthouse, lies over her own island's hill, to the left, while the harbour opens ahead: who follows it turns into the shore. It could point along the water to the first turning, with the distance as now.

## From the mend to the first ship, and the warship's wreck (2026-12-27)

Played by script in the rebuilt world: `boat-mend`, `first-launch`, `dock-guide`, `yard-guide`, `wreck-warship`; the low title in `firecracker` and `penmarsh`, wide and at phone size.

Mended, worst first:
1. The first dock. The beach lies over the lower half of the first pale square, and a click there said "A dock goes on open water". A click anywhere on a pale square now lays its Dock.
2. The shipyard laid, the Dock stayed in hand, and the click on the yard for "Build a ship" laid one more. The Dock goes back on the bar as her first yard stands.
3. The hand for "Click the shipyard" stood at the deck's edge, where a click a little under it missed. It points at the middle of the slip.
4. The first launch asked for two things at once: "Add her to your fleet" by the hand, "Take the helm" on the open card. The hand waits till the card is closed.
5. The small card of a ship pointed at stuck out from behind the shipyard's card. It does not come while another card is open.
6. "Click the shipyard and build a ship" and its hand lay behind the card she had just opened. They stand aside.

Seen and clear: the mend, her slide to the water and "Take the helm"; the skiff's build and launch; "Your ship is sunk"; the warship's wreck (the ram comes up, E puts it on). The low title and what waits for it do not meet on a wide screen.

For Look 09: at phone size the title lies across her ship for its whole time (`penmarsh`, `firecracker`, 390 by 844).

## The first dock's notes, dock and shipyard on a phone, and one unbroken game to the first light (2026-12-27)

Played by script: `dock-guide`; `dock-guide` and `yard-guide` at 390 by 844 with taps; `new` from the beach to Firstlight lit, unbroken, by the pin that leads by water: 4 min 37 s, of it 40 s on the water.

Mended, worst first:
1. Firstlight could not be lit from the side the way leads in from. A fishing shoal off its foot lay nearer, and only the nearest find counted: "Light it" was grey, E did nothing, and no word why. The dark light in reach now comes first (one test).
2. "Light it" lay under the Missions card, or was gone with the lamp behind the view. It keeps off the card, and stands over her boat when the lamp cannot be seen.
3. "Sail over and light it" ended when a wreck beside the lighthouse was emptied, the lamp still dark. It stands till a light is lit.
4. Four notes after the first Dock. Now what was unlocked and "R turn, take back"; "4 more: Dock level 2" waits till the pointer goes on, and the length tip till she next picks a piece without the guide.
5. On a phone "Add her to your fleet" was cut off at the screen's edge.

Clear as they are on a phone: the arrow to the pale squares, the squares, "Tap the shipyard", the skiff's build.

Proposal, not built: the boat's 50 gold is a wait of three minutes at 17 a minute, with 10 Blocks in hand and nothing asked; a second stall adds only 4 a minute. Either 25 gold for the first mend, or a mission in between that pays.
For Sea: the pin's distance can lie half under the small map ("90 m" by its right edge, after Firstlight is lit).

## The first boat at 25 gold, two other worlds, and on to the first fight, raid and further areas (2026-12-27)

Played by script: world 23 at 390 by 844 with taps and world 7 with the mouse, each unbroken from the beach to Firstlight lit; world 12 on from its first light, about 20 minutes in kept pieces; `first-raid-tools`, `fight-from-town`.

| World | At the helm | Firstlight lit |
| --- | --- | --- |
| 12, mouse | | 3 min 21 s |
| 23, phone | 2 min 4 s | 3 min 48 s |
| 7, mouse | 2 min 13 s | about 3 min |

Mended, worst first:
1. A wreck emptied on the first voyage ended the errand wherever another wreck lay nearer than the dark lighthouse: no pin, no line, out at sea (world 23). It goes on to the lighthouse.
2. "Defend your harbor" clicked under attack opened the chart and hid the attack. It goes to the raiders as "See" does. A mission in her own town goes to its place, never to the chart.
3. A mission's click says how it is done (the hint it had at the helm), on the chart too, where nothing was said.
4. Her ship's fight out of the view was a bare red arrow for seconds, then "The Gull has sunk". The arrow says "The Gull is in a fight".
5. Phone: three places where taps came to nothing (a marked square by the light's edge, a tree at a finger's tip, the hammer off the screen); a tap on the boat takes the helm when that is asked.
6. A ship lost ticked "Frigate: 1,812 more gold" as done. The keys' tag shows no more over what lies behind an open card.
7. "You need a fishing net" waits while a dark lighthouse is within 20 columns.

Waits, with nothing asked of her but to wait:

| Wait | Length | What fills it |
| --- | --- | --- |
| The boat's 25 gold | 63 to 91 s (was about 3 min) | the Almanac, trees |
| A cog on the slip | 29 s | road, field, mill |
| The frigate's 2,900 gold, from about 2,100 after the second light | about 8 min at 97 a minute; a lost cog adds 6 | fish market, counting house, traders, areas at 500 each |
| The first raid | 33 to 58 min in (Platform 37's figures) | never announced, so nobody waits for it |
| At sea, first light to the fourth area | none over 30 s | |

An untouched town rests after about two minutes and earns a quarter: 97 fell to 24 a minute while the chart was open.

Proposal, not built (how it is played): the Red Sails pair leaves her home water alone till she has sunk something smaller or has a frigate. It is the first enemy she meets once she has a yard: two brigs, 31 hits each, faster than her first boat and her cog. In world 12 it sank four of her ships (her first boat and three cogs; one cog lay off Saltash while she stood in her town, and was gone about ten seconds after they reached it; the last had the wreckers' sloop on it too). A cog is 600 gold and 25 Blocks. The script fights badly; a person may do better.

For Sea 52 (told): the pin goes out 12 columns from the lighthouse, "Light it" comes within 6.

### The Red Sails pair, the first raid's sails, a trip that always pays

- **The pair** (`red-pair.rules.ts`). The chart's pairs leave her first water (150 columns from her landing) alone until she has sunk a foe of a brig's hits or fewer, or has a frigate. Until then they do not go for a ship of hers there, a lookout cannot call them in, their routes pass it over, and the lane that is nearly all home water is not laid. If she fires on them from home, they fight. Further out they are met as before. Old saves too: a pair already out there goes by the same rule.
- **Their first coming** is told at 60 columns, and they go for her no sooner than 12 seconds after. Once in a game.
- **The first raid** (`fighting/rules.ts`). Its sails are seen up to 5 minutes before, from where it will really come, and never fewer than 3 (a raid due sooner is put off to that). Said once, when she is home. "Place a Cannon by the shore" stands in the Missions from then on. Its step up is asked for after the raid, as before.
- **A trip that pays** (`sea/jobs`). While a next ship is being saved for, the nearest one has its own line in the Missions with its gold: a cargo, a raider with a price, or new waters (the nearest area not found, in water her best ship is made for). A cargo goes to a nearer place when she knows none 60 columns off. In world 12 both her lights lay just short of that, and no cargo was ever offered.
- **"Sink the pair"** is no mission until she is ready for them, but while they are on her.
- **The cog's bounty can be won**, so its strength stays. By the duel's own rules, 16 fights each, a cog alone at a shot in 7 seconds: turning, 15 of 16 won with half her shots hitting (about 3 minutes) and 16 of 16 with three in four (under 2). Going round and round one way, 8 and 13 of 16.

Agreed with Fighting 46: they add their siege hooks to `red-pair.rules.ts`; the conditions above are apart from those lines.

Scenes: `red-pair-coming`, `sails-seen`.
