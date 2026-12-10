# Little Empire: The lights went out — design

Date: 2026-12-09 (evening). Status: awaiting Derek's approval.
This replaces the gameplay and the engine architecture of
`2026-12-09-little-empire-design.md` (parts one and two). What that build
got wrong, in Derek's words after playing it: "playing the game is a dog
shit experience"; "it just kind of looks like tacked on random bullshit to
the existing sandbox mode. This needs to be truly its own story"; "your game
engine was just wrong ... Empire is just a large island, a world, a big
world"; "we didn't really plan out mechanistically how the progression of
the game would go". This document is that plan, worked out with him.

## 1. Intent

Little Empire is its own game on the Little City engine: **an idle empire
builder with a story.** You land with one boat on a small clearing in a
world under mist. You build with blocks, the town comes alive and earns gold
by itself, everything you build pushes the mist back, and you spread across
a big world: finding wrecks and ruins, meeting survivor towns, fighting the
nations that live in the mist, until you relight the Great Lighthouse at
the far end of the map.

Derek's words for the feel: "building your empire on a bigger world than
just the island, with progression"; "this thriving, thriving city, almost
like Factorio. Factorio without the factories"; "kind of like an idle
empire builder. This is great."

## 2. Goals, non-goals, anti-goals

**Goals**
- One story from landfall to the Great Light, in seven chapters; every
  mechanic exists because the story needs it.
- One big generated world. The mist is the fog of war; light is territory.
- Two resources: **blocks** and **gold**. Gold comes in by itself, shown as
  gold per second. Things are bought with gold.
- Discovery is progress: the first of each building pays.
- Mini-games as the active way to earn and explore (they add playtime; they
  are never required).
- Hostile nations as bosses: hands-on fights, at home and at sea.
- A happiness score that matters: it multiplies what the town produces.
- It is still Little City: placing a block is the main verb; what happens,
  happens in the town and on the map.

**Non-goals (this build)**: other players in your world; accounts; anything
sold for money; a tech tree; unit-by-unit army orders; changing Free build.

**Anti-goals**
- Glitches. Derek stopped all feature work over flicker, seams and a broken
  camera. Each chapter ships only after an agent whose only job is to break
  it has run out of things to find.
- Mechanics bolted on without a reason in the story.
- Losing what you built for good. A burnt town can always be mended.
- Being attacked while away. Nations and raiders move only while you play.
- Chores. If the player must do something by hand every few minutes for
  the town to work, it is wrong: the town works; the player's hands add.

## 3. Decisions

**Derek decided** (2026-12-09)
1. One world: a big map, not islands stitched together. Parts of it you
   cannot build on yet.
2. The loop: start small with a handful of blocks; discovering buildings
   pays; people move in and the town earns by itself; you push outward; new
   land brings new things; other towns and enemies are met as you spread.
3. The story of the lights (section 4), including the Great Lighthouse at
   the end of the map that clears most of the mist.
4. The world is big and generated so the player meets things in order:
   uninhabited places with free resources, then friendlies, then a hostile
   nation with many ships and cannons, then a couple more.
5. "Building lighthouses, building houses and stuff are beacons of
   civilisation and they clear the fog."
6. Fights are hands-on and need the player. The worst an enemy can do is
   burn your town; nothing rebuilds by itself; Mend is limited and costs
   blocks or gold.
7. Powers (lightning, bomb, nuke) are one-time things bought with gold.
8. Clicking a shipyard opens a menu to build a kind of ship for gold; ships
   can be commanded; galleons and more. In general, things are done by
   paying gold, and some things make gold by themselves (windmills, bread,
   commerce, trade, fishing).
9. Happiness comes back, with a purpose: gardens, fun things and temples
   raise it, and it raises productivity and the rate of gold. The gold rate
   is shown (gold per second).
10. Mini-games for exploring and earning: fishing, cutting down a tree,
    hunting, taking a boat out to find territory. Later, bridges to other
    islands.

**My calls** (each stated so it can be struck out)
- Light is territory: you may build only on land your lights have cleared.
- Scouting shows shapes in the mist before you can reach them.
- Ordinary pieces cost blocks; special pieces, ships, soldiers, powers,
  mending and gifts cost gold; ground and greenery are free inside your
  light.
- Income is automatic; ripe bubbles and mini-games are bonuses on top.
- Three hostile nations, each holding a dark part of the map.
- Earnings go on while away for up to eight hours; nothing else moves.
- Names (the Red Sails and so on) are working names.

## 4. The story

There was an empire here once. Its lighthouses kept the sea clear. Then the
lights went out, the mist came down over everything, and raiders moved into
it. Generations later, one boat comes through.

| Chapter | What happens | What the player learns and gets |
|---|---|---|
| 1. Landfall | The boat runs aground at dusk on a clearing in the mist. A few timbers from the wreck. Get a roof up and a fire lit before dark. | Placing blocks. The first house lights a little circle in the mist. |
| 2. Staying | People must eat. Fish from the rocks yourself, cut the first tree, set up a stall. More families arrive by boat. The flag goes up. | Gold, and gold per second. The first mini-games. Discovery pays. People and happiness. |
| 3. Into the mist | Take the boat along the coast; shapes show in the mist: a wreck, a river mouth, a dead beacon on a headland. Relight the beacon and that shore stays clear. | Scouting. Salvage. Light as territory. The lighthouse piece. |
| 4. Not alone | Smoke on the horizon: a survivor town in its own small clearing. The first trader comes. So do the first raiders, out of the mist. | Trade. Cannons. Mend costs. Powers. |
| 5. The town works | Mill to bakery to market; timber to the yard; fish to the inn. The town does by itself what you did by hand. | Chains, the shipyard's menu, bigger ships, happiness as a multiplier. |
| 6. Across the water | Bridges to the near islands. Survivor towns befriended or taken. The first hostile nation comes for you, and you go and end it. Then the next. | The fleet, soldiers, sea battles, taking a fort. |
| 7. The Great Light | Past the last nation, the old capital's lighthouse stands in ruins. Rebuild it over days and light it: the mist lifts off the world. | The ending. Afterwards the world is open: keep building. |

The story is told by what the player finds and what the town's people do,
and by **The town asks** (one card: the current chapter's goal in a
sentence, what would help next). No cutscenes, no dialogue boxes.

### The chapters' goals

A chapter ends when its goal is met; the next goal then appears in The town
asks. Chapters lock nothing by themselves: prices, what has been found and
the great lights do the gating. Special pieces join the tray when their
chapter begins (Stall, Windmill and Fountain in 2; Lighthouse in 3; Cannon
in 4; Flag and Monument in 5).

| Chapter | Its goal |
|---|---|
| 1 | a house built and the first night passed |
| 2 | 12 people, a stall earning, the flag raised |
| 3 | the boat repaired and a dead beacon relit |
| 4 | a trade made with a survivor town, and a raid seen off or mended after |
| 5 | 80 people, happiness 60, a shipyard, a ship launched |
| 6 | the three nations beaten |
| 7 | the Great Lighthouse lit |

The first survivor town lies within a skiff's reach (in the 25–30% band),
and once the first beacon is relit its boat comes to the player.

The Great Lighthouse is a great ruin: it is mended in five stages, each
paid for in blocks and gold and then built by the town over an hour of
clock time. After it is lit the game goes on: the far 40% of the world is
still to be cleared by ordinary lighthouses, raiders remain, and the
empire keeps growing.

## 5. The world

- **One world**: a single grid, one game, one resolver, one life, one view:
  the sandbox's own engine on a bigger map (target 256 × 256 columns; the
  engine owner picks what stays smooth). Free build's 48-column island is
  untouched.
- Generated from a seed so that distance from the landing sets what is met
  (the landing is near one corner; the Great Lighthouse near the opposite
  one):

  | Band (share of the way across) | Holds |
  |---|---|
  | 0–10% | the landing clearing: a small cove, woods, a stream |
  | 10–30% | empty land and islets: **wrecks**, **old ruins**, **dead beacons**, woods, shoals, a river; nobody |
  | 30–50% | two or three **survivor towns** (friendly or wary), more ruins |
  | 50–65% | the **Red Sails**: a raiders' nation; palisade forts, longships |
  | 65–80% | survivor towns under the next nation's thumb; the **Iron Fleet**: warships with cannons, a stone harbour fort |
  | 80–95% | the **Grey Court**: the strongest, holding the approaches to the capital |
  | 95–100% | the ruined capital and the **Great Lighthouse** |

- Land is several landmasses and many islets with sea between; near ones
  can be bridged (arches already make bridges across six squares of water;
  in Empire a bridge may be any length the player can pay for).
- Everything outside the player's light is under **mist**.

## 6. Light and mist

- **Great lights and small lights.** A **great light** is the landing's
  fire, a Lighthouse (reaches 22 columns), a relit old beacon (16) or the
  Great Lighthouse (everything within 60% of the map). A **small light** is
  any building people live or work in (houses, towers, windmills, marble
  buildings; not fences, walls, paths, docks, stairs or bridges): it reaches
  5 columns, but only **within 45 columns of a great light**. A column is
  **clear** when a light reaches it.
- So a town spreads freely round each great light, and getting further
  takes another lighthouse or beacon: that is what paces the game. The
  Lighthouse's price in gold rises with each one bought.
- **Only clear land can be built on.** Over mist the ghost is crossed out
  with one line: "The mist is too thick to build here: bring a light
  closer." The edge of the light is the edge of the empire, and it is
  drawn: a soft ring where the mist begins.
- **Mist** is a still, soft grey over land and sea (one gradient, nothing
  flickering, nothing floating in it). What is under it is hidden until
  **seen**.
- **Seeing**: anything within 14 columns of the player's boat, or within 8
  of clear land, is seen and stays seen: its shape shows through the mist
  in pencil, on the map and in the world. The boat only sees; it clears
  nothing.
- **What can be done in the mist, from the boat**: dive on a wreck, fish a
  shoal, call at a survivor town to trade, and land beside a **dead beacon**
  to relight it (which is how light first reaches a far shore). What
  cannot: building, mending ruins, gathering on land.
- Dead beacons, wrecks and ruins are things to find. A **dead beacon** is
  relit for gold; a lighthouse can be placed on any clear land.
- Raiders and nations come out of the mist; the more of it cleared round a
  town, the longer the warning.
- If a light is destroyed (a lighthouse burnt), its land goes back under
  mist until it is mended: what stood there is kept, asleep, unharmed.

## 7. Blocks, gold, people, happiness

### 7.1 Blocks
- One count, **Blocks**, on the tray. Every structural piece costs one
  (Auto, House, Tower, Arch, Dock, Stairs, Marble, Pillar, Fence and Wall
  per three squares). Erasing a sound piece gives it back; erasing a ruin
  gives nothing. Undo covers the player's own building only: an attack, a
  power used or a mend paid for clears it.
- **Ground and greenery are free** inside your light (Path, Plaza, Garden,
  Field, Tree): the cosy toy stays, and happiness has its materials.
- Blocks come from: the wreck at landfall (8); **discovering** a building
  (2 to 12 by its size); **cutting a tree** (the mini-game, or woodcutters
  from a sawpit: a new recognised building); **salvage** from wrecks and
  ruins; **quarries** (a recognised building on rock); survivor towns'
  trade; and gold (a price that rises as more are bought).
- **Special pieces are bought with gold**, one at a time, from the tray:
  Stall, Fountain, Windmill, Lighthouse, Cannon, Flag (a second town's
  founding), Monument.

### 7.2 Gold, per second
- The count shows gold and, beside it, **the rate**: "+3.2/s". Tapping it
  shows where it comes from, biggest first, in one small card.
- **Producers** make gold by themselves, all the time, once staffed (one
  worker per three people, oldest building first):

  | Producer | Makes | More with |
  |---|---|---|
  | Stall, shop, inn | steady gold | each good that reaches it (bread, fish, apples, wool, herbs, honey, ship goods) |
  | Fisher's pier | fish | a fish stall, an inn |
  | Windmill and wheat field | grain | a bakery (flour to loaves), then a stall |
  | Orchard, paddock, herb garden, hives | apples, wool, herbs, honey | a shop, a weaver, an inn |
  | Sawpit, quarry | blocks, slowly | (blocks, not gold) |
  | Quay, port | trade gold per ship calling | each survivor town friendly |
  | Smithy, bandstand, theatre | a little gold | (mostly happiness or arms) |

  A good is worth more the further its chain carries it (grain 1, flour
  1.5, loaves at a stall 4), and the player can watch every step: sacks,
  carts, baskets. **Layout counts**: each link of a chain is worth its full
  bonus when the walk between the two buildings is 12 steps or less along
  streets, falling to nothing at 40 steps. The rate is worked out from the
  town's plan by rule (so it is the same on any device and while away); the
  carts are the show of it. This is the Factorio feeling: a town laid out
  so goods flow earns more.
- **Ripe bubbles**: growers also ripen a bonus; a bubble bobs; one tap and
  the town's people gather it for a lump of gold. It waits for ever. A
  barn beside them gathers by itself.
- **Away**: producers go on earning for up to 8 hours (a town hall and
  warehouses lengthen it from 2). On return the coins shower in.
- **Gold buys**: special pieces, blocks, ships (the shipyard's menu),
  soldiers (the barracks' menu), mending, relighting beacons, powers,
  gifts to towns, bridges past six squares.

### 7.3 People
- A house holds one person per two blocks. People arrive by boat, a few at
  a time, while there are empty homes; past the first twelve they come only
  while happiness is 40 or more.
- People staff producers, crew ships and guns, and become soldiers.
- **Towns.** A town is the lit land round one flag (the landing's, a Flag
  planted, an ally's or a taken town's). People work and are counted in
  their own town; gold and blocks belong to the whole empire. The count on
  screen is the empire's people, and its happiness the average over its
  people, so it never changes because the view moved.

### 7.4 Happiness
- One number, 0 to 100, with a small face, beside the people count. A new
  town starts at 50. Each want begins to count only when the town is big
  enough to feel it: food from 6 people, green from 12, fun from 20, faith
  and pride from 30, safety from the first raid.
- It is the average of how well five wants are met, each judged per 20
  people: **food** (kinds of food reaching stalls and inns), **green**
  (gardens, parks, trees near homes), **fun** (playing fields, bandstand,
  theatre, inn, festivals), **faith and pride** (chapel, temple, clock
  tower, monuments, the flag), **safety** (walls, cannons, a keep, no
  ruins; it falls for a day after a raid gets through).
- It multiplies everything the town produces: ×0.6 at 0, ×1 at 50, ×1.5
  at 100. It also sets how fast people arrive.
- The town asks always names the want that is lowest and what would raise
  it ("Your people want somewhere to play: a playing field near the
  homes").

### 7.5 Discovery
The first time the player makes each of the almanac's buildings: stars,
its name, and a prize of blocks and gold by its size. With more than a
hundred buildings this is the spine of the early and middle game, and The
town asks always suggests three that could be made now.

## 8. Exploring

- **The boat** is there from the start (the one you came in, repaired in
  chapter 3). Taking the helm is the exploring mini-game: the mist peels
  back round the boat; shapes come into view; a bell rings for each new
  find. A skiff sees 14 columns; bigger ships see further and go further
  (the mist-sea is rough: a skiff turns back past the 30% band).
- **Finds**:
  - a **wreck** on a reef: dive for its chest (a mini-game): blocks, gold,
    sometimes a special piece;
  - **old ruins**: buildings of the first empire; once lit, each can be
    mended and is the player's, and each kind mended counts as discovered;
  - a **dead beacon**: relight it for gold;
  - **woods, shoals, a quarry face, wild herds**: richer gathering;
  - **a chart fragment** in a bottle: shows a far shape on the map;
  - **survivor towns**, and the nations' outposts.
- The map (the flat chart at far zoom) shows clear, seen and unknown.

## 9. Mini-games

Each is short (under a minute), played from a person's own eyes, started
from a hand button over someone doing that work or a thing that offers it.
Each pays at once, pays less after a few goes in a town day, and is never
needed for the town to work.

| Mini-game | Where | Pays |
|---|---|---|
| Fishing | a pier, the rocks, the boat over a shoal | gold; rare fish for the almanac |
| Felling | any tree in your light (an axe: swing on the beat, call "timber") | blocks; the tree regrows |
| Hunting | wild herds on unbuilt land (a bow: lead the shot) | gold, and food for happiness |
| Harvest, shearing, herbs, honey | their growers when ripe | the bubble's lump, half as much again |
| Diving | a wreck | its chest |
| The helm | your ships | exploring; and in a sea fight, the broadsides |
| The cannon | your guns in a raid | hits where the town's gunners miss |

## 10. Other towns

- **Survivor towns** are grown by the town maker, alive, each in a small
  clearing of its own light. Each has a banner whose colour shows where the
  player stands with it (red, grey, white, green, gold).
- Standing rises with trade (ships of yours calling there), with filling
  what the town wants (two goods it cannot make), with gifts of gold, and
  with fighting off its raiders; it falls if the player attacks it or its
  friends.
- A **friendly** town trades (a gold rate per route) and warns of raids. A
  town that becomes an **ally**, or is taken by force, joins the empire:
  its light is the player's light, and the player may build there. A
  neutral town cannot be built on.
- Trade routes are set on the map: tap a town, "Send a trader": a free cog
  takes the route and is seen sailing it.

## 11. Enemies and fighting

### 11.1 Raiders
Small bands in longships out of the mist, from chapter 4: torches and
theft, as today. They teach the player to defend.

### 11.2 The nations
Three, each a boss with its own look and its own dark part of the map:

| Nation | Comes with | Its home |
|---|---|---|
| The Red Sails | many longships, landing parties with torches | palisade forts on a broken coast |
| The Iron Fleet | warships that stand off and bombard with cannon, then land soldiers | a stone harbour fort with shore guns |
| The Grey Court | both, in greater numbers, and fire ships | the old empire's fortified islands before the capital |

- A nation notices the player when the player's light comes within a band
  of its waters. From then it attacks **only while the player is playing**
  (the game on screen and touched within the last two minutes), at most
  once in twenty minutes, with its sails on the map from the moment they
  leave port. An attack under way plays out even if the player stops; an
  idle game is never attacked. A raiders' band can be beaten by a town's
  own guns and soldiers; a nation's assault is sized so that defences
  alone save about half the town and the player's hands save the rest.
- **What it can do**: burn and break buildings, sink ships at the quay,
  carry off gold from the treasury (a share, less with a keep). It cannot
  destroy for good: what burns stands as a ruin where it was.
- **Nothing rebuilds by itself in Empire.** A ruin earns nothing, houses
  nobody and lowers happiness. **Mend** costs blocks (one per three damaged
  squares) or gold; the fire brigade still puts fires out if there is a
  well or a fountain.

### 11.3 Defending (they come to you)
Warships stand off the shore and bombard the waterfront; landing parties
come in. The town's cannons fire and its soldiers and people fight; fires
are fought. The player is in it: man a gun, throw raiders with the Hand,
use a bought **power**.

### 11.4 Attacking (you go to them)
- Build warships at the shipyard and soldiers at a barracks. On the map,
  tap the nation's fort: "Send the fleet". The fleet gathers and sails, and
  the player takes the flagship's helm (or lets it sail and joins at the
  fight).
- **The sea fight**: their ships come out. The player steers the flagship
  and fires its broadsides (the helm's view; turn to bring the guns to
  bear; a press fires the side facing them); the rest of the fleet fights
  beside it by itself. Ships are sunk, set afire, or strike their colours.
- **The landing**: boats put the soldiers ashore; they fight to the fort
  under their banner; the player may lead (the banner-bearer's eyes), man
  a ship's gun against the walls, or use powers.
- **Winning**: the fort's beacon is relit: that nation's whole part of the
  map clears, its attacks stop for good, its fort and harbour are the
  player's, and its captive towns are freed (friendly at once). **Losing**:
  the survivors sail home; ships and soldiers are rebuilt with gold.
- Each nation needs more than the last: the Red Sails fall to a few cogs
  with cannon and two squads; the Grey Court needs galleons, a war galley
  or two and a trained army.

### 11.5 Powers
One-use things bought with gold and held in the Powers drawer with a
count: **Lightning** (one strike), **Bomb**, **the Big One** (dear; levels
a fort or a fleet, and your own town if dropped there). The Hand and the
Mallet are free.

## 12. Ships and soldiers

- **Shipyard**: tap it: a small menu of what it can build and each one's
  price in gold; the ship is then built on the slip where the player can
  watch (minutes, by clock time, also while away), and launched.

  | Ship | For | Needs |
  |---|---|---|
  | Skiff | scouting near home | a boathouse or the first pier |
  | Cog | trade routes; carries a squad; one gun | a shipyard |
  | Galleon | war and long trade; many guns; three squads | a slip of eight |
  | War galley | war; fast; a ram; four squads | a shipyard and a barracks |

- **Commanding**: the flagship is steered by hand. Other ships are told
  what to do from the map only: a trader its route; warships "with the
  flagship" or "guard this town". No unit orders in a fight.
- **Barracks** (a long house beside a fenced yard, recognised from blocks):
  tap it: a menu to train a squad for gold. Squads drill where the player
  can see them, defend the town, and sail with the fleet. An armoury,
  archery butts and stables (recognised buildings) make them stronger.

## 13. What is on screen

- **Top right**: gold with its rate ("12,480  +3.2/s"), people, the
  happiness face and number. Nothing else. (Derek had the old happiness
  score removed from Free build as meaningless clutter; here it drives the
  rate beside it, and Free build keeps population only.)
- **The tray**: the Blocks count; special pieces with their price; Powers
  with their counts.
- **The town asks**: the chapter's goal, three things to discover, the
  lowest want. One small card.
- **Menus only where a thing is tapped**: the shipyard's, the barracks', a
  town's card on the map, the gold card.
- **The map**: far zoom is a flat drawn chart: clear land in colour, seen
  land in pencil, the rest mist; towns' banners; ships on their routes; the
  nations' waters marked with their colours once met.
- Controls are the rebuilt ones: drag to move, wheel to zoom, right drag
  to turn, M for the map, H for home, F to fly.

## 14. Approaches

**The engine**

| | Approach | |
|---|---|---|
| 1 | A lattice of separate 48-column worlds drawn side by side, one in focus | Built first. Seams, hitches, a tray that changed as the view moved, fly mode running away. Derek: "a horrible idea". **Dropped.** |
| 2 | **One world on a bigger grid**: the sandbox's engine with size as data; edits kept fast by working out only the landmass touched; life and detail following the camera; a per-column "is this clear" mask | What Derek asked for from the start; an earlier branch showed the engine takes it. **Chosen.** |

**The order of building**

| | Approach | |
|---|---|---|
| 1 | Build every system across the whole game, then join | What was done. Nothing was good to play until everything was, and nothing was. **Dropped.** |
| 2 | **Chapter by chapter**: each chapter is finished, broken by a bug basher, and played by Derek before the next begins | Slower to the end, playable from the start. **Chosen.** |

## 15. How it is built

- **Foundation** (under way on `empire/oneworld` and `empire/calm`): the
  big single world; a calm sea with no flicker; the rebuilt controls; fly
  mode; the mist and light mask. Derek plays this with nothing else in it
  and says whether it feels right. Nothing is built on it before he does.
- **Then the chapters, in order.** Chapters 1 and 2 together are the first
  milestone: landfall, blocks, discovery, people, gold per second,
  happiness, fishing and felling, on the big world under mist. Then 3
  (scouting, finds, beacons, the lighthouse); 4 (a survivor town, trade,
  raiders, mend, powers); 5 (chains, the shipyard menu, ships); 6 (bridges,
  the Red Sails, then the others); 7 (the Great Light).
- **Each chapter** has one owner for its rules and one for what is seen, a
  bug basher who starts when they say done, and is shown to Derek only
  when the basher's log is empty of open bugs.
- **Kept from the first build** (re-pointed at one world): the rules
  engine for stock, producers, chains, requests and their simulator; the
  jobs (fishing, harvest, shearing, herbs, honey, diving, helm, cannon);
  Cannon, Flag, monuments, the war buildings and the war galley; squads,
  drill, the battle rules; survivor towns and standing; the flat map's
  drawing; the controls; the translations and glossary; the bug bashers'
  checks.
- **Dropped**: regions and focus, the session's multi-island machinery,
  the sea view's stitching, fly-across code, ranks and gift ships, purses,
  floating clutter on the sea.

## 16. Saving, safety, languages

- An empire is saved in its own database as one world plus the empire's
  state; Free build's towns, links and storage are never touched.
- Empire is reachable only with `?empire=1` until Derek signs off.
- Every line the player reads is in all nine languages in the same change.

## 17. Left to the builders

Every number (reaches, prices, rates, the happiness curve, the bands, the
nations' strengths), tuned with the simulator and by playing; the look of
mist, light's edge, the nations and their ships; the exact recipes for the
sawpit and quarry; which existing roles each producer and want maps to;
how the engine keeps edits, life and drawing fast at the world's size.
