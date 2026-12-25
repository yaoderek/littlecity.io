# One thing each

A proposal for the director, from Sea 44 (2026-12-24). Nothing here is built by this note.

The chart is sixteen blocks. A player remembers a region by one thing done there and nowhere else, so each gets one.
"Now" is what the code holds today: only the Greenwood, the Stilt Shallows and the Red Sails' Waters have a table of
places (`src/world/big/regions/`); the others have their land, and a wonder where one is named.

| Region (block) | Now | The one thing | To do |
|---|---|---|---|
| Home (0,0) | the harbour, the first fire | **Build**: the town, the yard, the fleet | nothing |
| the Greenwood (1,0) | the World Tree, Greenhaven, places | **Gather**: timber and blocks, the friendly first trip | nothing new; keep it safe |
| the Stilt Shallows (0,1) | the Sky Village, places | **Fish**: the best shoals, over pale sand | put the rarest catch here and nowhere else |
| the Drowned Reach (1,1) | the Drowned Cathedral | **Dive**: what lies under the water | the submersible's and the salvage barge's home waters: drowned streets to search |
| the Hanging Crags (2,0) | the Upside-Down City | **Look**: the high seat over the map | one climb that opens the chart for blocks around |
| the Strait (2,1) | the Sea Wall | **Break through**: a gate that shuts the way east | nothing more than the Wall; no small fights beside it |
| the Banks (0,2) | land only | **Treasure**: maps, cays and digging | send most treasure maps here |
| the Red Sails' Waters (1,2) | the Star Fortress, Red Harbour, outposts | **Conquer**: take a region place by place | nothing; it is the pattern for conquest, so do not repeat it elsewhere |
| the Middle (2,2) | the Floating Isles | **Trade**: every road meets | the one great market, with prices found nowhere else |
| the Wreck Coast (0,3) | land only | **Hunt monsters**: black water, hulks | the kraken's and the serpent's lair, met here by choice as well as by chance |
| the Colossus Harbour (1,3) | the Colossus | **Duel a giant** | nothing; the Colossus is enough |
| the Stacks (2,3) | the racers' dock, races 1 and 2 | **Race** | races 3 to 6 (Sea 44); the Raiders' Nest once planned here goes elsewhere or is dropped |
| Babel's Reach (3,0) | the Babel Spire | **Riddle**: old stones that say where things are | one trail of clues, ending at the Spire |
| the Iron Anchorage (3,1) | the Iron City and its fleet | **Siege** | nothing; the largest battle on the map |
| the Grey Court (3,2) | mountains and fjords | **Sneak**: narrow water under watching guns | one run up a fjord by night, unseen |
| the Great's Waters (3,3) | the Great Lighthouse | **The end**: all she has, at once | nothing beside it |

**What I would do first**: the Banks (treasure maps are built and only need pointing there), then the Wreck Coast (both
monsters are built and need a home). Both give an empty region its thing with almost no new code.

**What I would stop**: spreading the same outposts, wrecks and hermits over the thirteen regions without a table. They
make regions alike, which is the opposite of this list.
