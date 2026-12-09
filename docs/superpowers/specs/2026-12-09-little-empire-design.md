# Little Empire — design

Date: 2026-12-09. Status: approved by Derek 2026-12-09, with one change: Empire
plays on one giant map (sections 4, 8 and 9.5 rewritten for it).
Base: `site/main` at `dc6db118` (yaoderek/littlecity.io). Branch: `feat/empire`.
Working name: **Little Empire**; the mode is called **Empire** on screen and
`empire` in code. Today's game is called **Free build** on screen wherever the
two are offered side by side. (Derek may rename both.)

## 1. Intent

Today Little City is a toy: every block is free, and one button grows a whole
town. Nothing asks you to come back. Derek wants a second way to play that is
"almost a different game": you start with a boatload of settlers and a crate of
blocks, the town's own work earns money, raiders come for it, and the town
grows over days from a camp into a city and then out across the sea into an
empire of islands. With things to *do* in it besides building: fish from the
pier yourself, mow the wheat yourself, sail your own ship, man a cannon.

It must still feel like Little City. Placing a block is still the whole
interface. The model is "how a little town becomes an empire", not a strategy
game with panels. Inspirations for the loop are Hay Day (work makes goods,
goods make money, come back to collect), Clash of Clans (your gold is a
target, defend it) and Bloons Monkey City (a small town that visibly does
things). What makes it its own:

- **Blocks are the only thing you build with.** No building menu, no upgrade
  buttons, no timers on placing. A better building is a bigger or
  better-placed one, recognised by the rules the game already has.
- **Everything that counts happens in the town.** Money sits in purses you
  can see. New pieces arrive in crates off a ship. Requests are speech
  bubbles. Raiders arrive by longship and carry your gold off in sacks.
- **Every job in town is one you can do yourself**, from that person's eyes.
- **The paper is the map.** The island sits on a sheet of paper; in Empire
  that sheet turns out to be a sea chart, mostly blank. Sailing inks it in.

## 2. Goals, non-goals, anti-goals

**Goals**

- A full loop on one island: limited pieces, coins earned by the town's work,
  purses to collect, requests, ranks from Landing to City, raids that steal,
  fire that costs, time away that pays.
- Jobs you play yourself (first two: fishing, harvest; then helm and cannon).
- An open sea with other islands: your own boat to sail, islands to find and
  settle, ships of yours trading between them, all your islands visible from
  the chart and reachable in one tap.
- Free build is untouched. Its towns, links, files and storage keys are never
  written by Empire.
- Works on phones and weak devices at every stage.
- All nine languages in the same change as any new text.

**Non-goals (first release)**

- Accounts, cloud saves, other players in your sea (section 14 lists it as a
  later idea), leaderboards.
- A technology tree, research, building levels, a second currency, premium
  anything.
- Combat you command (armies, unit orders). Defence is the town's own people,
  the pieces you place, and your hand.
- Empire towns on Global Village, share links to an empire, or any other
  compatibility between an empire's save and Free build's (Derek: "don't
  worry about making it compatible").
- Building across the deep channels between regions (section 8.1).

**Anti-goals**

- A panel game: if a number or a choice can live in the town, it does not get
  a dialog. On screen at all times in Empire: coins, people, the rank's name,
  and the counts on the tray. Nothing else.
- Losing what the player built. Nothing in Empire deletes a placed block or a
  saved island. There is no fail state and no way to be stuck with no income.
- Losing things while away. Raids and fires happen only while you are
  playing, on the island you are on.
- Waiting to build. Placing is instant. Only ships and voyages take real time.
- Grind as the best strategy: jobs pay well for a few minutes and then taper.
- Any change in how a Free build town looks, saves, loads or performs.

## 3. Decisions

Derek decided (2026-12-09):

1. A second mode beside the sandbox, with progression and money.
2. Limited allocations of pieces, more earned by doing things; not bespoke
   farm buildings.
3. Passive income from the port's traders, farming, the market.
4. Purses you tap; pieces counted per type; requests from residents; time
   away fills purses up to a limit (he accepted these picks).
5. Mini-games, first-person: fishing, farming, "stuff like this".
6. Viking raids take your gold. A burnt town costs you. The mischief tools
   are for defence, and they still damage your own town.
7a. (After reading this design:) Empire has **the giant map**: one big
   continuous world, not islands loaded one at a time. Its saves need not be
   compatible with Free build or Global Village. Cannons: yes.
7. The world gets much bigger in Empire: a shipyard builds boats, you pilot a
   ship, discover and colonise other islands, and fly round all of them.
8. No tech tree. The town advances as it grows; more complex buildings and
   new primitives are welcome.
9. Ambitious scope; staffing is the orchestrator's call; do not take long.

My calls (not confirmed by Derek; each is reversible):

- **A boat early.** A skiff at Hamlet rank (about ten minutes in), so the sea
  is part of the first session, not a reward three days away. Bigger ships
  reach further.
- **Raids only while playing**, never offline; a raid takes at most 30% of
  the coins you hold.
- **Stock is shared across the whole empire**, and so is the treasury.
- **The giant map is a lattice of regions** (section 4): one continuous sea
  to the player, 48 × 48 worlds to the engine, with deep channels between.
- **Two new pieces:** Cannon and Flag, in Empire only for now (Free build's
  share code has no room for two more kinds; nothing of Free build changes).
- **One empire calendar.** Time of day and season are the empire's, saved,
  the same on every island; the player's hold and scrub controls for time,
  season and weather are absent in Empire.
- **What is done is done.** In Empire, Undo reaches the player's own
  building only; raids, powers and paid mending cannot be undone.
- **Land is not sold in plots.** The home island is all yours; new land is
  new islands.
- **Income is appraised from what is built**, not counted from individual
  sales, so a town earns the same on a phone, a fast desktop, or while away.
- Grow a town, New island and the Raid tool are absent in Empire.

## 4. Approaches considered

| | Approach | Trade-off |
|---|---|---|
| 1 | **A layer over the toy.** Coins, piece counts and unlock thresholds on the existing single island. | Small and quick. "A thing tacked on top": no sea, nothing to do but collect. Derek called it boring. |
| 2 | **Separate islands, one loaded at a time.** Each island a town; the others shown as still models; a loading swap between them. | Engine untouched. Not a giant map: Derek turned it down. |
| 3 | **One giant grid.** The grid itself 1 200 columns square. | The purest form. The grid is 48 wide in 82 files; cell keys pack six bits an axis; every edit works the whole town out again (the `swarm/big-islands` trial: 43 ms of shape and 109 ms of dressing per edit at only 96 wide); ship routes search every column. Months, and it risks Free build. |
| 4 | **One giant map as a lattice of regions.** The sea is one coordinate space, 25 × 25 regions of 48 × 48 columns. Each region is an ordinary world to the engine; the renderer draws all regions in view side by side on one unbroken sea; the region under the player is fully alive and its neighbours come alive as the player moves, with no loading. | To the player: one map, pan, sail and fly anywhere. The one limit is that nothing is built in the deep channels between regions (six columns of water where the ships sail). An edit costs what it costs in Free build, however big the empire. Needs the renderer to draw many regions, and the app to hold several. |

**Chosen: 4.** It is the giant map Derek asked for, and the only form of it
that stays fast on a phone and can be built now. Since an empire's save is
its own, regions are saved by a new codec with kinds by name, so new pieces
never run out of room. The one-island loop is playable first (gate 1) and
the sea arrives on top of it (gate 2).

## 5. Glossary

- **Empire**: one saved game of this mode: a sea, its islands, coins, stock.
- **The sea**: the giant map, 1 200 columns square. **Sea position**: a
  column of it, `(sx, sz)`.
- **Region**: one of its 25 × 25 squares of 48 × 48 columns; to the engine,
  one ordinary world. Every region has some land: an island, or a skerry.
- **Channel**: the outer three columns of every region: deep water, never
  land, never built on. Two neighbours' channels make six columns.
- **Island**: the land of a region. **Home**: the first one.
- **Focus region** (the "live island" of sections 6 and 10): the region the
  player is over. **Awake**: simulated with people (the focus, and on a
  desktop the one before it). **Asleep**: drawn in full, nobody about.
- **Yours / settled**: a region with one of your Flags standing in it.
- **Piece**: a tray item that places something (the 14 kinds, Auto, the four
  floors, and the two new kinds). **Stock**: how many of each piece the
  player has left to place.
- **Earner**: a recognised building or place that makes money (table 6.2).
- **Purse**: the money waiting at one earner, drawn in the town.
- **Treasury**: the coins the player holds. One number for the empire.
- **Rank**: Landing, Hamlet, Village, Town, City, Capital.
- **Request**: something the town asks for, with a reward.
- **Job**: an errand a resident does that the player can take over.
- **Power**: a mischief tool as used in Empire.
- **Chart**: the map of the sea. **Inked**: seen by the player; drawn.
- **Bounty**: an island's natural character (forest, marble, shoals…).
- **Play time**: seconds the game has been visible and in this empire.
  **Clock time**: `Date.now()`.

## 6. The town that pays (one island)

### 6.1 Stock

- There are sixteen **stocks**. Fifteen are one piece each: Stairs, Windmill,
  Marble, Pillar, Path, Plaza, Garden, Field, Fence, Wall, Stall, Tree,
  Fountain, Cannon, Flag (a fence or wall counts the same in a square or on
  an edge). The sixteenth is **Blocks**: Auto, House, Tower, Lighthouse, Arch
  and Dock all draw on it, because the Auto block becomes any of them by
  itself. Each tray button shows its stock's count; a stock with none left
  shows 0 and a small plus.
- **Stock is derived, never tallied.** The empire stores `owned[stock]`, the
  total the player has ever been given or bought. Each island entry stores
  `natural[stock]`: what stood on it before the player touched it (its first
  trees, the landing pier, a forest, old ruins), counted once when the island
  is first made. Then
  `left[stock] = owned[stock] − Σ over islands of max(0, placed − natural)`,
  where `placed` is a census of the island's world (blocks by placed kind,
  floors, edge pieces). So erase, undo, redo, Change, land-carry, fire and
  mending can never drift the count; clearing what an island came with gives
  nothing, and that much may be put back on that island for free. `left` is
  never below zero: an edit that would make it so is refused.
- Placing needs `left ≥ 1` (a run or a painted stroke places as many as stock
  allows and stops). Change between the six Blocks kinds is free; Change
  cannot turn a block into another stock's piece in Empire.
- Erasing gives the piece back. Nothing is ever refunded in coins. A damaged
  block cannot be erased in Empire until it is mended (otherwise erasing and
  replacing would be a free, instant mend).
- Edits not made by the player's hand (mending, raid damage, a gift placed by
  the game) never touch `owned`.
- Buying: tapping a tray count opens a small price tag on the button: buy 1
  or buy 10. Prices in coins (tunable, `src/empire/tuning.ts`):

  | Blocks 5 | Stairs 4 | Path 1 | Plaza 2 | Garden 2 | Field 2 | Fence 1 | Wall 2 |
  |---|---|---|---|---|---|---|---|
  | Tree 2 | Stall 25 | Fountain 40 | Marble 12 | Pillar 10 | Windmill 120 | Cannon 200 | Flag 600 |

- A button is on the tray only once the rank table (6.4) has brought it.
  Buttons not yet met are simply absent; nothing is greyed out.
- Trying to place with none left: the ghost shows crossed out, the tray count
  shakes and its price tag opens. No message box.

### 6.2 Earners and purses

An earner is appraised from the town's shape and dressing plans by a pure
function, `appraise(shape, dressing) → Earner[]`, re-run whenever the town
changes. Rates are coins per hour of clock time.

| Earner (role or piece) | Rate | With |
|---|---|---|
| Market stall | 20 | +10 for each of bread, fish, apples, ship goods that the chains can deliver to it (max +30) |
| Shop | 30 | +20 when ship goods reach it |
| Inn | 60 | +30 when ship goods reach it |
| Windmill | 10 | +30 with a wheat field and a bakery the miller can walk to |
| Wheat field | 10 | +1 per square over four, to 20 |
| Fisher's pier | 8 | 25 with a fish stall or fish shop in reach |
| Orchard | 15 | |
| Smithy, watermill | 30 | |
| Barn, greenhouse | 12 | |
| Bandstand, theatre | 40 | |
| Quay (each berth ships call at, three at most) | 30 | 80 with a shop, inn or stall in reach |
| Container port | 250 | |
| Shipyard | 0 | builds your ships (section 8.2) |

- "In reach", "can walk to", "reach it" mean exactly the condition under
  which that chain's rule emits its errand sockets today (L51 bread, L53
  fish, L58 trade, the orchard and market chains). Where a chain is capped
  for phones, appraisal ignores the cap.
- **Workers.** A town has one worker per three people. Earners are staffed
  oldest first (lowest `seq` of the structure's blocks). An unstaffed earner
  earns nothing and shows a small "hands wanted" sign. This is what makes
  houses matter.
- **People** is today's population count, except that a house that is
  uninhabitable (damage stage 2 or more, or being mended) counts for nothing.
- A damaged earner (same test) earns nothing until it is mended.
- **The purse** of an earner holds up to `cap = rate × hours`. Hours is 2,
  plus 1 for each warehouse on the island, to 8. It fills evenly with clock
  time, on every island, whether or not the game is open:
  `amount(now) = min(cap, amount₀ + rate × (now − t₀) / 3 600 000)`. A clock
  that has gone backwards counts as no time passed. When the rate or cap
  changes, the amount so far is banked first.
- **Which earner is which.** An earner's key is its kind and its anchor: the
  smallest cell key among its cells (a quay berth: the berth's first dock; an
  orchard: its lowest tree; a field: its lowest square). After a change to
  the town, a new earner of the same kind that covers an old earner's anchor
  inherits its purse and its age. The purse entry stores `since`, the play
  time at which the empire first saw it; "oldest first" for staffing is by
  `since`, then by key.
- A new earner's purse starts a quarter full, so building one pays at once.
- An earner that stops being one keeps its purse until collected, drawn on
  the ground where it stood.
- **Lump sums** (a fish, a mown square, a chest, a barrel, a recovered sack,
  a prize, a request's coins) are never put in a purse: the coins fly
  straight to the treasury from where they were earned. In the first half
  hour of an empire, requests and jobs are meant to be most of the income;
  purses are what pays over hours.
- **Drawn in the town:** nothing below 5 coins; a small pouch by the door or
  on the counter; a fat sack that glints and hops once full. A sale seen at
  that earner (the gold coin in market talk) makes its pouch jingle; that is
  show only.
- **Collecting:** tap a purse. It and every purse within six squares burst
  into coins that fly to the coin count. No confirmation.
- **The tax collector** (from Town rank, in a town with a town hall): a
  resident with a satchel walks the earners in turn and collects for you
  while you play. Raiders can rob him.

### 6.3 Requests

- Up to three are open at once. Each is a resident standing where it makes
  sense, with a picture bubble; tapping them, or the people count, opens
  "The town asks": the open requests in words with their rewards.
- Kinds of request:
  - **Build**: an almanac building this island does not hold yet, chosen from
    those the player's known pieces can make ("A chapel: a house two long
    beside a tower three tall"). Done when `holds(proof, town)` is true.
  - **Lend a hand**: do a job ("Three fish for the inn").
  - **Fill a purse**: collect so many coins from a named kind of earner.
- Rewards are pieces and coins, sized by rank. The first five follow each other at
  once; after them a new request replaces a done one four minutes of play
  later. Which request comes next is seeded from the
  empire seed and the count of requests so far.
- The first time an empire builds an almanac building, the existing unlock
  moment plays (stars, "New building!") and pays a small prize. The record is
  per empire, not the Free build one in `lc:almanac.built`.
- The first five requests are fixed and teach the loop without a tutorial:
  homes for three families; set the stall by a path; collect its first
  purse; buy ten Blocks; lengthen the pier and try the fisher's job.

### 6.4 Ranks

The rank is the home island's standing; Capital counts the whole empire. A
rank is reached when both columns are true. It is announced by a festival on
the square and a **gift ship**: a cog comes in, its crew carry crates ashore,
and the crates open into the new pieces.

| Rank | People | The town also has | The gift ship brings |
|---|---|---|---|
| Landing | 0 | | Flag 1; Blocks 16 (buttons: Auto, House, Dock), Stairs 2, Path 30, Fence 10, Garden 6, Tree 4, Stall 1. A pier of three docks is already there (natural). |
| Hamlet | 12 | a staffed stall | Fountain 1, Windmill 1, Plaza 12, Garden 10, Blocks 12 (new button: Tower, for Village's chapel). A boathouse now keeps a skiff (gate 2). |
| Village | 35 | a chapel, a shop, a wheat field | Blocks 30 (new buttons: Arch, Light), Wall 12, Field 12. Lightning. Raids begin. |
| Town | 80 | an inn, a quay, a town hall | Flag 1 (the first colony), Marble 12, Pillar 8, Cannon 2, Blocks 30. Raise, Dig, Level. Bombs. The tax collector. |
| City | 160 | a ship launched from your shipyard, a keep or a temple, a market cross | Flag 1, Marble 20, Blocks 40 |
| Capital | 600 on all islands | four islands settled (home is one), three of them villages in their own right (35 people, a chapel, a shop and a wheat field on that island); a galleon launched; a container port | Flag 2, the Big One |

An empire begins with the player's first act: planting the Flag on the home
island, with the settlers' cog lying at the pier. That founds the town; the
crates come ashore after it. (Before City the player can already make a
chapel's tower or a lighthouse from stacked Auto blocks; the Tower, Arch and
Light buttons only add control.)

The needs of the next rank are always the first lines of "The town asks",
with pictures of what the gift ship will bring.

Pacing targets, checked by the simulator in section 12. **Coming back must
beat grinding**: from Town rank on, most of a player's coins come from purses
that filled while they were away, and a player who returns a few times a day
reaches City in less play than one who sits through it.

| Player | Hamlet | Village | Town | City | Capital |
|---|---|---|---|---|---|
| Three sittings a day (20, 25, 45 minutes) | 4–8 min | by 25 min | by 70 min, day 1 | day 2–4, in 2.5–5 h of play | day 7–14 |
| One sitting a day (30 minutes) | 4–8 min | by 25 min | day 2–3 | day 5–9 | 3–5 weeks |
| One long sitting, never away | 4–8 min | by 25 min | by 70 min | not before 6 h of play | — |

A purse holds hours of its rate (6.2), never less than two. A trading ship
earns back its keel in one and a half to three days of clock time. A bought
Flag costs about a day of a City's income.

### 6.5 Time away

Purses fill (6.2), your trading ships keep sailing (8.4), a ship on the slip
keeps being built (8.2). Nothing else moves. On return the town opens with
its sacks full and hopping, and one line under the coin count for a few
seconds: "Away 6 hours: 412 coins waiting". No card.

### 6.6 Raids

In Empire the menu's Raiders switch is gone; raids are scheduled by the
empire.

- First raid: at Village rank or above, after 20 minutes of play in this
  empire. Then one every 18–30 minutes of play (seeded), on the live island
  only. Never within 3 minutes of arriving on an island, during a job, or
  when today's own rules forbid one (night, a wedding, other mischief, fewer
  than 14 buildings, more than 40% wrecked). A due raid waits.
- **Warning.** A horn and a sail at the edge of the sea 15 seconds before the
  landing. A sound lighthouse on the island makes it 75 seconds, and its beam
  swings to the ship.
- **Loot is real.** Each looter's trip takes a sack: the nearest purse
  holding 20 coins or more (all of it), otherwise from the treasury (4% of
  the coins held when the raid was sighted, at least 15, at most 400). One
  raid takes at most 30% of the coins held when it was sighted, plus purses.
- **A keep guards the treasury.** While a sound keep stands on the island,
  a raid can take at most 10% of the coins held, not 30%: the strongroom is
  in the keep. (The Town gift's twelve marble blocks are exactly a keep.)
- A sack is a thing in the world. A raider who is beaten, thrown, struck or
  blown up drops his sack where he stands; tapping it takes the coins back.
  Sacks reach the landing pile and go aboard at the recall horn; a ship that
  gets away with sacks has taken those coins. A ship sunk with sacks aboard
  leaves them floating; they wash ashore and can be tapped.
- Burning and wrecking work as they do today. What it costs: damaged earners
  and houses stop counting (6.2) until mended.
- **Defence**, all of it visible:
  - the town's own people fight back, guards best (today's rule);
  - a garrison sallies and can break a raid (today's rule);
  - **cannons** (section 7) fire on the longship;
  - walls and gatehouses make raiders walk round;
  - the player's powers (6.7).
- **The longship is tougher in Empire.** It takes 4 hits to sink at Village
  rank, 6 at Town, 8 at City, 10 at Capital. A cannon ball or a lightning
  strike is one hit, a bomb two, the Big One sinks it. Its three drawn
  stages of damage are spread over those hits. So three charges of lightning
  never sink a ship alone.
- A raid that ends with no coins taken is **repelled**, whether it was
  beaten ashore or sunk at sea: the town cheers on the shore and a small
  prize is paid (20 coins × the rank's number, and one time in four a
  piece).
- **Coins in sacks are held, not gone.** They leave the coin count when the
  sack is taken and are recorded as held by the raid. Only a ship that gets
  away makes them lost. If the raid is cut short any other way (the page is
  closed, the mode is left), held coins go back to the treasury.
- While a raid is sighted or ashore the player cannot leave the island: the
  wheel, "Go there" and flying off are held back until it is over.
- **Undo.** In Empire, a raid, the use of any power, and a paid mend each
  clear the undo history when they begin. Undo never ends a raid, puts back a
  burnt building or refunds a bomb.

### 6.7 Powers

The Mischief drawer is named Powers in Empire.

| Power | From | Cost |
|---|---|---|
| Hand | Landing | free. Picks up and throws people, animals, raiders. |
| Mallet | Landing | free |
| Mend | Landing | 2 coins per damaged square mended at once. Mending by the town's crews stays free and slow. |
| Lightning | Village | three charges; one comes back every 5 minutes of play |
| Bomb | Town | 60 coins each |
| The Big One (nuke) | Capital | 2 000 coins |

UFO and the Raid tool are not in Empire. Every power does exactly the damage
it does today, to raiders and to the player's own town alike. That is the
whole trade-off: nothing is added to soften it.

### 6.8 Fire

Fires start from raiders' torches and the player's own powers, as today.
The brigade needs a well or a fountain within 14 steps, as today, so
fountains matter. Section 14 lists storms as a later idea.

## 7. New pieces

Both are new kinds in the kind table, marked `empireOnly`: they are on the
tray in Empire and nowhere in Free build (section 11).

- **Cannon.** Needs a walkable top, like a stall. Not solid, merges with
  nothing. Drawn as a small bronze gun on a wooden carriage, turned toward
  the nearest sea. On a tower, keep, wall top, quay or lighthouse gallery it
  sits on that. When a raid's longship is within 12 squares and in line of
  fire (no solid block between at the gun's height), a resident runs to it
  and fires every 6 seconds: smoke, a ball in an arc, a splash or a hit. Each
  hit moves the longship one stage along its existing damage (scorched,
  burning, broken). Aim is seeded: 35% of shots hit. 
- **Flag.** Needs a walkable top. A tall pole with a long banner in the
  empire's colour (the colour of the first house block the player placed).
  Placed on an island that is not settled, it founds a settlement there
  (8.3). An island is settled while a Flag stands on it: Erase refuses the
  last Flag of an island, and a Flag takes no damage. So each island uses up
  one Flag for good. Further Flags on a settled island are flagpoles.

## 8. The sea

### 8.1 The giant map

- **Starting an empire is the reveal.** It begins on what looks like the
  game's ordinary island on its slab of paper. As the settlers' flag goes
  up, the slab's edge washes away, the sea runs out to the horizon, and
  neighbouring islands stand there in pencil.
- Made from the empire seed by `makeChart(seed)`, pure and versioned
  (`chartGen: 1` is frozen once released, like the island generators).
- The sea is 25 × 25 regions (1 200 columns square). Home is the middle
  region. Waters are rings of regions round home: **home waters** (rings 1
  and 2: 24 regions), **the middle sea** (rings 3 to 6), **the far sea**
  (rings 7 to 12).
- About a third of regions hold an **island**, in clusters: archipelagos of
  four to nine neighbouring islands with open sea between them, so the sea
  has geography. Every other region holds a **skerry**: one to four columns
  of rock or sand with gulls or seals on it. So there is land to plant a
  flag on everywhere, and the open sea is never empty. Islands vary from an
  islet to one that fills its region, sit off-centre, and some regions hold
  two or three islets: seen from above, the lattice must not show. Of home's
  eight neighbours, four to six hold islands (among them the Forest, the
  Rich shoals and the Fertile plain), so they are on screen with the home
  island as soon as the view draws back.
- **Channels.** The outer three columns of every region are deep water.
  Islands are made to keep clear of them. No piece can be placed there and
  the land tools do nothing there; the ghost shows crossed out and the
  water is drawn a shade deeper, with the trading ships' lanes along it.
- **Your own island.** In a region of yours, Raise works on open water
  (from Town rank), so a skerry with a flag on it can be built up into an
  island of the player's own shape.
- Each island has a seed and a **bounty**, which must read at a glance from
  the sea. Its land is made by the second island generator and then shaped
  to its bounty (`regionTerrain(chart, id)`, pure; the engine is handed the
  terrain, as a scenario's is today):

  | Bounty | Looks like | Gives a settlement |
  |---|---|---|
  | Plain island (most) | an ordinary island | nothing special |
  | Forest | trees on two thirds of the land | orchards and barns earn double |
  | Fertile plain | broad and flat, golden grass | wheat fields and windmills earn double |
  | Rich shoals | low sand, reefs, fish shadows all round | fisher's piers earn double; rare fish |
  | Marble cliffs | steep, white rock faces | Marble and Pillar cost half, everywhere, while it is settled |
  | Old ruins | a ruined temple and broken walls already standing (damage stage 3) | mending them is free; a chest in the ruin |
  | Snow | winter all year | its own events (snow day, carols) every day |
  | Foreign port | a grown town already there (the town maker) | cannot be built on; trading there pays (8.4) |
  | Raiders' nest | a palisade, longships on the beach | raids on regions within eight come from here (section 14) |

  The middle sea always holds a Marble cliffs, a Foreign port, an Old ruins
  and the nearest Raiders' nest. About a third of islands have a special
  bounty.
- **Inking.** A region is inked once the player's own boat has been within
  its sight of it (skiff: the regions touching its own; cog: two regions
  away; galleon: three), or it is within two regions of a sound lighthouse
  in a region of yours. Regions not inked are not drawn anywhere: on the
  chart they are bare paper, on the water they are mist.

### 8.2 Your ships

| Ship | How you get it | Speed (squares/s) | Waters |
|---|---|---|---|
| Skiff | a boathouse on the home island, from Hamlet. It lies at the boathouse. | 5 | home waters |
| Cog | launched from your shipyard (slip of six) | 8 | middle sea |
| Galleon | launched from your shipyard (slip of eight or more) | 11 | all |

- In Empire a shipyard does not start by itself. Tapping the empty slip
  shows a price tag: lay a keel (cog 400, galleon 1 200). Building then runs
  as today's shipyard chain shows it, but its stages are spread over clock
  time: cog 30 minutes, galleon 3 hours, continuing while away. The launch
  waits for the player to be there. After the launch the ship is the
  player's, and lies off the island, not gone over the edge of the map.
- The first ship is the **flagship**: the one the player sails. A later,
  bigger ship replaces it as flagship; the old one becomes a trading ship
  (8.4). Every ship after that is a trading ship.
- Leaving the waters a ship is fit for: it slows to a crawl, the crew point
  home, and the chart shows the line. No damage, no loss.

### 8.3 Sailing, landing, settling

- **Setting out.** Tap your ship, then the wheel button. The camera goes to
  the chase view behind the ship; a second tap on the wheel is the helm's own
  eyes.
- **Controls.** Steer left and right (A/D, arrow keys, or drag sideways; on
  touch, the fly mode's stick). Sail: three settings, furled, half, full
  (W/S, or the sail button). Wind is today's wind: speed is the ship's speed
  × sail setting × (0.55 + 0.45 × how far downwind she points). No tacking
  rule, no way to capsize. Land stops the ship gently.
- **On the water:** crates (a few pieces), barrels (coins), bottles (a
  region inked somewhere new), shoals marked by circling gulls (stop and
  fish, section 10), rocks that slow, fog banks, whales, the traders' ships,
  and by night the beams of your own lighthouses.
- **The builder's view** pans freely over the whole inked sea and draws back
  until six regions fit across the screen, every island in view drawn in
  full. Whichever region is under the middle of the view is the focus: its
  tray, its people, its requests.
- **The chart view.** Drawing back further keeps going: the islands shrink
  to small models on the paper, and the paper is the chart. Inked sea is washed blue with coastlines and names; the rest is
  bare paper with a compass rose and a sea serpent or two. Your ships are
  small marks moving along dotted lines. Tapping an island:
  - one of yours: "Go there" glides the view there (no ship needed; this is
    "flying round the empire");
  - any other inked island: "Sail there" sets the flagship on a course it
    sails by itself at four times speed; the player may take the helm at any
    moment.
- **Landfall.** Within 20 squares of an island's shore the Land button
  appears. The ship anchors off the nearest beach or moors at a free dock
  and the view becomes the builder's, over that island. There is no loading:
  the island was already there.
- **Settling.** In a region that is not yours the player can look round,
  fish, and place only the Flag. The Flag founds the settlement: the island
  is named, joins the empire, and all pieces can be placed. The Flag can be
  planted only in a region the flagship is lying in. Foreign ports and a
  standing raiders' nest cannot be settled.
- Every island keeps its own purses, earners and requests. Rank, stock and
  treasury belong to the empire.

### 8.4 Trading ships

- Each trading ship is given a route by the game, with no screen for it:
  from the island whose shipyard built it to the richest other quay it can
  reach in its waters (yours or a foreign port), and back. With no other quay
  it stays moored.
- It is seen doing it: on the chart, and calling at the quay of the live
  island, where its crew land crates as ships do today.
- A trading ship sails at its speed and lies five minutes at each end,
  loading. Each call at one of the player's quays pays
  `squares sailed ÷ 100 × cargo` (cog 8, galleon 20), half as much again if
  the two islands have different bounties. A call at a foreign port pays
  nothing there: the next call at home pays double.
- The pay is held in a **harbour chest** on that quay: a purse with no rate
  of its own, holding at most 8 hours of its routes' pay. Voyages continue
  while away until the chests are full.

### 8.5 Flying round

Fly mode's box is the whole inked sea. The eye flies from island to island
with nothing to wait for; the focus follows it.

- Every island the eye flies over is solid at its own place (land, buildings,
  trees, props), the focus or not; an island not yet worked out is solid as
  its land. The water's surface is a floor everywhere.
- Round the known sea stands a soft wall of mist: the eye slows as it goes in
  and stops ten squares in, never with a jolt. Straight up it stops at 48.
- While fly mode is on only the flying eye moves the focus (not the far-off
  eye of the dolly zoom, not a ship sailing herself).
- Landing puts the builder's view over the island under the eye, or over the
  nearest of the player's islands from open sea or mist, and that island
  becomes the focus.
- In a raid the eye stays over the raided island (the same soft wall at its
  edge) and a line at the top says why.
- Before the Flag, fly mode is Free build's over the one island.

## 9. How it is built

### 9.1 Layout

```
src/empire/            pure logic; no DOM, no three.js, no Date.now() inside
  state.ts             the Empire record, its version, migrate()
  tuning.ts            every number in this document
  census.ts            placed(world) and left(empire)
  appraise.ts          earners from a shape and dressing plan
  purse.ts             filling, caps, collecting
  rank.ts              ranks, their needs, gift ships' contents
  requests.ts          the request deck
  raids.ts             the schedule, loot sums
  chart.ts             makeChart, inking, waters
  ships.ts             the player's ships, keels, routes, voyages
  store.ts             saving (section 11)
  sim.ts               the pacing simulator's model player
  codec.ts             a region's world as plain data, kinds by name
  api.ts               the frozen contracts (docs/empire/CONTRACTS.md)
src/empire/session/    the running empire: regions held, focus, awake and
                       asleep, the calendar, the gate on edits, saving
src/life/empire/       the empire in the living town (life systems)
src/empire/jobs/       the job frame and each job
src/empire/sea/        sailing, landfall, settling, trading ships
src/ui/empire/         the coin count, tray counts and price tags, "The town
                       asks", the start choice, the wheel and Land buttons
src/render/sea/        the open sea, regions side by side, the chart view
```

Every function in `src/empire/*.ts` takes `now` (clock ms) and `play`
(seconds) as arguments. All chance is `rand(seed, …)`.

### 9.2 The mode

- `main.ts` gains one value, `mode: 'free' | 'empire'`, beside its loose
  flags. In Empire the keeper is null and the town autosave is off, exactly
  as when visiting a shared town (the focus region is that one town), so `little-city.town.v1`, `.town.id`,
  `.town.previous` and the towns library are never written. The empire store
  saves instead.
- Starting: the start card and the menu each gain one choice, "Start an
  empire" (or "Back to your empire"); the menu in Empire offers "Free
  build". The last mode used opens next time (`lc:mode`).
- Until Derek signs off, Empire is reachable only with `?empire=1`.
- A share link opened during Empire leaves Empire for the visit, as My towns
  does.
- "Copy this island to Free build" in the menu puts the focus region into My
  towns as an ordinary town, on a generated island reshaped to match. Nothing goes the other way.

### 9.3 The gate on edits

The interface already runs every edit of the player's hand inside
`collector.hand()`. The same seam asks `empire.allows(edits)` first and tells
the tray when it refuses. `Game` itself is not changed. Edits from mischief,
mending and the game's own gifts do not pass through it.

### 9.4 Hooks in the living town

- Life gains no saved state of its own. `src/empire/town/` systems read the
  empire through one object handed to `createLife` (`EmpireStage | null`;
  null in Free build, and then none of these systems are made).
- **The calendar.** The empire record holds `calendar`, seconds of play. In
  Empire the town's clock starts from it on every load and every change of
  island (the signals take a starting time; today they always start at the
  second day of summer), and it advances only while the game is visible. Time
  of day, season and the year for harvest pay all come from it. A Snow island
  holds its season at winter. Weather stays each town's own, seeded.
- Raids: the raid system asks the stage whether a raid is due, and reports
  sighted, sack taken (from where, how much), sack dropped, sack aboard, ship
  away, ship sunk, repelled. Loot sums come from `raids.ts`.
- The shipyard chain asks the stage for its build progress (0–1) in Empire
  and does not sail the launched ship off the map.
- Market talk reports each sale (which earner) for the jingle only.

### 9.5 The giant map in the engine

Today the app holds one world, one game and one life, and the view draws one
town at the origin on a slab of paper.

- **Regions held.** The session keeps a small record for each region in
  range: its terrain, its world, and its shape and dressing plans (worked
  out by the ordinary resolver, one region a frame at most, nearest first,
  and kept until its world changes).
- **The focus region** is the one the game, the interface and mischief work
  on, through today's single path (`open(next)`), which is made cheap: the
  view already holds the region's drawing and adopts it, the plans are
  already worked out. Changing focus must take under 250 ms on Derek's Mac
  and 1 s on a mid phone, with no loading drawing; people arrive with the
  dressing, as they do after any edit.
- **Focus follows the player**: the region under the middle of the builder's
  view, or under the ship, or under the eye, changing when that point has
  crossed a channel's far side (so it cannot flutter).
- **Render space.** The focus region's corner is always the origin, so every
  existing rule, generator and behaviour runs unchanged. A sea position is
  drawn at `sea − focus corner`. On a change of focus the session shifts the
  camera and every sea thing by the difference in the same frame.
- **The view** gains `view.sea` (additive; absent in Free build):
  - open sea: no slab sides or paper shadow, one sea surface to the
    horizon in both cameras, deeper along the channels, ink wave strokes
    near the eye, wakes behind vessels;
  - other regions: each drawn at its offset from its own plans, in full
    (terrain, buildings, props, trees in the wind) when it is within two
    regions of the focus, as terrain and plain building masses further off,
    as a pencilled outline on the horizon beyond five regions. Budgets for
    everything but the focus region: 1.5 million triangles on a desktop,
    150 000 on a phone (nearest regions get the detail);
  - each drawn region has its own stage for life, so an awake region other
    than the focus keeps its people;
  - vessels, floating things and sea marks at sea positions;
  - the chart: what the paper shows when the builder's camera has drawn
    back past six regions across;
  - the eye's far plane, the fly box, the ground-shade map and the ships'
    edge cut are measured from the camera, not the map's middle.
- **Awake and asleep.** The focus region is awake. On a desktop the region
  focused before it stays awake too (its life runs without mischief; nothing
  there burns or is raided), so people do not vanish when the view crosses a
  channel. On a phone only the focus is awake; when focus leaves a region
  its people are given ten seconds to walk indoors first.
- Ships that call by themselves (today's harbour traffic) no longer leave
  through "the edge of the map": they sail on along their course until they
  are two regions away and out of sight.
- In Free build `view.sea` is never opened and nothing changes: the gate
  includes a pixel comparison of three existing scenarios.

### 9.6 Jobs

A job is one object: `{ id, canStart(stage, person), start(ctx), step(dt,
input), end() }`. The frame owns the eye camera (the fly mode's `EyePose`),
hides the tray, shows one Leave button, and turns keys, mouse and touch into
the same few inputs (press, hold, drag, stick). A job reports what it earned
through the stage. Tapping a resident who is doing a job that has one shows
a hand button over them.

## 10. Jobs

**Fishing** (the fisher on a pier; a shoal at sea from the deck).
- Cast: press and hold to swing back, let go to cast; 0.3–1.5 seconds of
  hold throws 2–9 squares along the look direction. Fish are dark shapes
  moving under the water; landing the float within one square of one halves
  the wait.
- Wait: 3–14 seconds. Nibbles dip the float a little; pulling on a nibble
  scares the fish. The bite pulls it under with a splash; press within 0.7
  seconds.
- Reel: hold to reel. The fish runs two to five times; reeling during a run
  strains the line (it reddens and sings) and three seconds of strain breaks
  it; letting go during a run costs line. No meter: the rod's bend and the
  line's colour are the display.
- Landed: the fish swings up into view with its name and length, and goes in
  the basket. Its worth is paid at once, as a lump sum.
- Twelve fish (worth 3–40 coins) by bounty, season, time of day and rain;
  three oddities: a boot (nothing), a bottle (inks a region), an old
  chest (60–150 coins). A "Fish" page in the almanac records each kind.
- After ten fish in one day of the town the worth halves ("the shoal
  thins").

**Harvest** (a farmhand in a ripe wheat field, late summer and autumn).
- Walk with the stick or WASD. A sideways drag or a press swings the scythe;
  each swing cuts the row in front, using the field's real cut state. A
  swing begun as the last one ends (within 0.25 seconds) is a clean stroke:
  two rows.
- Tapping a cut square's stalks binds a stook. Hares and larks break from
  the wheat.
- Each square pays 2 coins, 3 if every stroke in it was clean, as a lump
  sum. The field regrows with the wheat's year, as today.
- A field pays for each of its squares once in a year of the empire's
  calendar: the island entry keeps, per field, how many squares have been
  paid this year. The drawn cut state is still not saved (a reload shows the
  field as the season has it), so a field mown again after a reload pays
  nothing more that year.

**The helm**: section 8.3. **The cannon**: tapping a cannon during a raid
puts the player behind it: drag to aim, press to fire, 3 seconds to reload;
the player's shots hit where they land.

Later jobs (not in the first release): the pump at a fire, the smith's
hammer, the lamplighter's round, the carter's run, apple picking.

## 11. Saving

Never losing a town applies to empires and is checked by tests.

- A new IndexedDB database, `little-city-empire` (version 1, one store,
  `empires`, key `id`). The towns database is not opened for upgrade and its
  version does not change. If IndexedDB fails, the record goes to
  localStorage under `lc:empire.<id>`.
- One record per empire: `{ v: 1, id, name, seed, chartGen, created, updated,
  play, calendar, coins, owned, rank, at, islands, ships, inked, requests,
  raids, built, fish, lightning }`. A region entry (only for regions the player has changed or settled)
  holds `{ world, natural, placed, purses, rates, harvested }` (`placed` and
  `rates` as they were when the player last left it; the focus region's are
  computed). `world` is the region's world from `src/empire/codec.ts`: plain
  data with its own version, kinds and floors by name (so new pieces never
  run out of room), the land edits, and each block's colour, turn, style and
  damage. It is not the share code. A region with no entry is made from the
  chart.
- Written 500 ms after any change, and on `visibilitychange`. Before each
  write the previous record is kept under `<id>.prev`. A record whose `v` is
  newer than the code is opened read-only with a notice, never rewritten.
- "Save empire to a file" and "Open an empire file" in the menu: the record
  as JSON.
- New kinds: `cannon` and `flag` join the kind table marked `empireOnly`.
  Free build's tray leaves them out and its share codec is not changed at
  all; "Copy this island to Free build" leaves cannons and flags behind.
- Empire reads but never writes: `little-city.town.*`, `little-city.towns.v1`,
  `lc:almanac.built`.

## 12. Checks

- Unit tests for everything in `src/empire/*.ts`. In particular: `left` after
  any sequence of edits, undo and redo equals `owned − census`; purses under
  clock jumps; a raid never takes more than its limit; `makeChart` gives the
  same chart for a seed, with the promised islands in each water.
- **The pacing simulator** (`src/empire/sim.test.ts`): a model player with a
  fixed build order plays the logic without a browser and must reach each
  rank inside the windows of 6.4, with and without time away, and never be
  left with no income and no stock.
- Save safety: starting, playing and leaving an empire leaves every Free
  build key byte for byte unchanged; a record from each released version
  opens.
- Browser tests: start an empire, place, collect, buy; a raid takes and
  returns a sack; a job starts and ends; sail to an island, land, plant the
  flag, go home by the chart.
- Free build unchanged: three existing scenarios compared pixel for pixel,
  and the bench within 3%.
- Budgets: empire logic under 0.3 ms a frame; `appraise` under 2 ms for a
  2 000-block town; a change of focus as in 9.5; no steady allocation in jobs.
- Languages: every new line through `t()`, all nine languages in the same
  change (`tools/translate/lines.test.ts` enforces it).
- Analytics, in the existing pattern: `empire_started`, `empire_rank`,
  `empire_collected`, `empire_bought`, `empire_request_done`,
  `empire_job_played`, `empire_raid` (repelled, coins lost), `empire_sailed`,
  `empire_island_found`, `empire_settled`, `empire_returned` (hours away).

## 13. Building it

Eight owners, each with a whole domain, on Opus 5.5, each in its own
worktree and branch (`empire/<owner>`) off `feat/empire`. No owner starts
further agents; each commits after every unit of work and runs only its own
tests. The orchestrator (this chat) writes the contracts, merges, runs the
full gate on GitHub Actions and looks at every picture.

Derek's Mac is shared: every headless browser run goes through
`tools/turn.sh gpu …` (two at a time), every typecheck or test run through
`tools/turn.sh heavy …` (three at a time).

**Step 0, orchestrator.** `docs/empire/CONTRACTS.md` and `src/empire/api.ts`
(types that compile): the Empire record, the stage the living town sees, the
view's sea, the job interface, the gate on edits; `docs/empire/HOW-TO-WORK.md`.

**Gate 1: a town that pays** (one region; no sea). It plays from Landing
to Town rank. The skiff, laying a keel and the launch are gate 2, so City
cannot be reached until then; the contracts cover both gates.

| Owner | Owns |
|---|---|
| Ledger | `src/empire/*.ts` except chart and ships: state, census, appraisal, purses, ranks, requests, raid sums, the codec, the store, the simulator |
| Session | `src/empire/session/` and `src/app/main.ts`: the mode, the running empire, the calendar, the gate on edits, the stage handed to life, saving; then the regions held, focus, awake and asleep |
| Town | `src/life/empire/`: purses and sacks in the world, hands-wanted signs, request bubbles, the landing and gift ships, the tax collector, the raid hooks, the shipyard hook |
| Interface | `src/ui/empire/`, the start choice, tray counts and price tags, "The town asks", the rank moment, nine languages for everyone's lines, analytics |
| Jobs | the job frame, fishing, harvest |
| Pieces | the Cannon and Flag kinds end to end (kind table, art, tray, almanac entries), the cannon's firing and its job |

**Gate 2: the sea** (started at the same time as gate 1; merged after it).

| Owner | Owns |
|---|---|
| Sea view | `src/render/`: `view.sea` of section 9.5: the open sea, regions side by side, vessels, the chart view |
| Voyage | `chart.ts`, `ships.ts`, `src/empire/sea/`: the chart and its islands' land, the skiff and the shipyard's ships, the helm, landfall, settling, trading ships, flying across the sea |

Derek tries each gate on a preview. Nothing is offered to players until he
has said yes to gate 2.

## 14. Later (not in this build)

- **Other players' towns as foreign ports**: Global Village posts appear as
  islands in your far sea to visit and trade with.
- **The raiders' nest**: sail there with a galleon and cannons, sink its
  longships, and the raids from that quarter stop.
- **Wonders**: very large recognised buildings (a great lighthouse, a
  cathedral) that the town builds over days and that change the whole sea.
- Storms that strike the tallest thing; more jobs (10); an empire page in the
  almanac; a daily visitor with a rare piece.

## 15. Left to the builders

- Every number is a starting value in `tuning.ts`; the Ledger owner tunes
  them until the simulator's windows hold, and may change any rate or price
  but not a rule.
- The look of purses, sacks, the gift ship's crates, the cannon, the flag,
  the chart's ink, within `docs/swarm/ART.md`.
- Which existing role and socket ids each earner maps to.
- How regions other than the focus are drawn, within the budgets.
- The fish: their names, shapes and seasons.

---

# Part two: an empire worth coming back to

Date: 2026-12-09, after Derek's first play. His words: "a reasonable start
... not great"; "we are lacking in a lot of these mechanics that are really
fun and engaging"; "you don't want the user to be too involved"; "you build
your empire either through peace or through war". He asked what makes Hay
Day addictive and told the orchestrator to decide the mechanics and widen
the scope. Where part two disagrees with part one, part two wins; the
sections it replaces are named.

## 16. What makes this kind of game hold, and what we take

| Hook | In Little Empire |
|---|---|
| Something is always about to be ready | **Growers** ripen on different clocks, from two minutes to four hours (17.2) |
| Gathering it feels good | One tap on a ripe bubble: the town's people come out and do the work, and the coins arrive with it |
| Orders give a reason | **Ships with orders** at the quay, towns that want things, the town's own requests (18) |
| Chains | The further a harvest travels (field, mill, bakery, stall, ship), the more it pays, and the player watches it travel (17.3) |
| A drip of new things | Every first of the almanac's 110 buildings pays; ranks; islands; troops (17.5) |
| Nothing bad while away | Kept. Income waits, crops never spoil, nobody attacks an empty chair |
| Less chore as you grow | **Automation**: barns, warehouses and the tax collector take the tapping over (17.4) |
| Surprise | Golden harvests, the morning boat, bottles, wrecks, a travelling fair (19) |
| A world that answers back | Other towns that grow, trade, befriend or fight (20, 21) |

Not taken: countdown clocks with numbers, storage that is always full,
anything that spoils, anything sold for money.

## 17. Income (replaces 6.1's opening stock, 6.2's purses and collecting)

### 17.1 Steady earners: no tapping

Stall, shop, inn, smithy, watermill, bandstand, theatre, quay, container
port, and every colony's earners. Their coins go **straight to the coin
count**. In the town, a gold coin as big as a door rises from the building
and flies to the count each time it has earned a round sum (every 10 coins
at Hamlet, scaling with rank so a busy town is a gentle fountain, never a
storm: at most one coin a second on screen, six on a phone per ten
seconds). Purses, purse markers and collecting are gone.

Away: each steady earner goes on earning for the hours its island's
warehouses allow (2, plus 1 each, to 8). On return, every building that
earned sends its coins up in one shower, island by island, and the line
under the count says what came in.

Workers still staff earners, oldest first (6.2).

### 17.2 Growers: a ring, a bubble, a tap

| Grower | Ripens in | The work the player sees | Base pay |
|---|---|---|---|
| Fisher's pier | 2 min | the fisher hauls the net in and carries the catch up the pier | 12 |
| Herb garden, greenhouse | 6 min | a gardener cuts and bundles | 30 |
| Paddock | 15 min | the sheep are sheared; wool sacks carried off | 70 |
| Wheat field | 30 min, less per square over four | farmhands mow it, stooks, sheaves to the mill | 12 a square |
| Orchard | 2 h | pickers on ladders fill the baskets | 400 |
| Beehives (an orchard of ten trees or more) | 4 h | the beekeeper smokes the hives and takes the comb | 700 |

- Over each grower a **small ring** fills as it ripens (drawn like the
  request bubbles, scaling with the camera; a thin ink ring, gold fill; no
  numbers). The grower itself shows its state: shoots, green, gold wheat;
  blossom, green apples, red apples; a net that sags fuller.
- Ripe: the ring becomes a **bubble with the thing in it** (a sheaf, an
  apple, a fish) that bobs. It waits for ever. Nothing spoils.
- Tap it: the bubble pops, the workers come out and do the work for real
  (today's harvest, orchard and catch chains), and the pay arrives as the
  work is done, in coins rising from where it happens. Then it starts
  ripening again by itself. Tapping needs free workers: one grower a worker
  at a time, the rest queue with a small hourglass in their bubble.
- Ripening runs on clock time, on every island, while away.
- The player may do the work themself (the job, section 10) by tapping the
  hand instead of the bubble: it then pays half as much again, and the
  job's own bonuses on top.
- One time in ten, seeded, a harvest is **golden**: the bubble glints gold
  before it is tapped, and it pays triple.

### 17.3 Chains multiply

A harvest's pay is multiplied by how far it travels, and it is paid at the
end of its journey, where the player sees it arrive:

| Wheat | × | Fish | × | Apples, wool, herbs, honey | × |
|---|---|---|---|---|---|
| mown, no mill in reach | 1 | landed, nowhere to sell | 1 | gathered, nowhere to sell | 1 |
| carried to a windmill | 1.5 | to a fish stall or fish shop | 2 | to a stall or shop | 2 |
| flour to a bakery | 2.5 | to an inn's kitchen as well | 3 | to an inn as well (herbs, honey) | 3 |
| loaves to a stall or inn | 4 | aboard a ship with an order | 5 | aboard a ship with an order | 5 |
| aboard a ship with an order | 6 | | | wool to a weaver (a house beside a paddock) then a shop | 4 |

"In reach" is the chains' own reach, as in 6.2. The interface never shows
the multiplier as a number: The town asks says "Your wheat would be worth
more milled: a windmill within two squares of the field".

### 17.4 Automation: growing means less tapping

- **Barn** beside a field, paddock or orchard (within six squares): its
  farmhands harvest those growers by themselves, a minute after they ripen.
- **Fish shop** (a shop within reach of a pier): the catch comes in by
  itself.
- **Warehouse**: longer earning while away (17.1), and one more worker's
  worth of queue.
- **Tax collector** (Town rank, a town hall): nothing to do with purses
  now; while he walks his round every grower in the streets he passes is
  harvested as he goes by.
- A grower harvested by automation pays its full chain; only the job bonus
  needs the player.

So a Hamlet is tapped; a Town mostly runs; the player's taps move to the
newest colony.

### 17.5 The start, and the drip (replaces 6.4's Landing gift)

- An empire begins with the Flag, and **Blocks 3**. Nothing else. The
  settlers' cog lies at the natural pier.
- The lessons, one at a time, each paying at once:
  1. "A home": place a House. Pays Blocks 4, Path 8, 20 coins.
  2. "A second family": another. Pays the Stall, 20 coins.
  3. "Somewhere to sell": the stall by a path. Pays Blocks 6, Garden 6.
  4. "Something to grow": a herb garden or lengthen the pier. Pays 30 coins.
  5. "Gather it": tap the ripe bubble. Pays the Fence, Tree 4.
- **Every first building pays.** The first time an empire makes each
  almanac building: stars, "New building!", and a prize by the building's
  size: coins (30 for a row house to 600 for a town hall) and Blocks (2 to
  12). With 110 buildings this is the main supply of pieces for the first
  hours, and The town asks always suggests three the player could make now
  with what they hold, each with its how-to line.
- Completing an almanac group (all the Houses, all the Bridges…) pays a
  **monument piece** for the square: a statue, a clock, a great fountain,
  one per group, to keep. They do nothing but stand there.
- Rank gift ships bring new KINDS of piece and few blocks (the ledger
  retunes the table: about a third of part one's counts).
- Block prices rise gently with how many the empire has bought.

## 18. Orders

### 18.1 Ships with orders

- From Hamlet, with any pier: a merchant ship calls about every eight
  minutes of play, never two at once on one island. It lies alongside for
  a day of the town (eight minutes) and shows its **order** as a bubble
  over the ship: up to three goods with counts as pips (●●○○ loaves,
  ●○ fish). Goods are bread, flour, fish, apples, wool, herbs, honey, and
  from a port, crates.
- While it lies there, each harvest that makes one of its goods is carried
  to the ship instead (the chain's last row), pips fill, and each pip pays
  as it is carried aboard. A filled order pays a bonus chest carried down
  the gangplank: coins, and one time in three a piece the player does not
  have yet or a monument.
- It sails at its time whatever was loaded. Nothing is lost. An order is
  seeded from what the island can make (never a good with no grower there)
  plus, one time in four, one it cannot (a nudge toward the next building).
- The existing ships' goods unloading and carters stay: crates landed raise
  the island's shops and inns for the next hour.

### 18.2 The town's requests

As 6.3, with two more kinds: **a feast** (the town wants three different
goods delivered to the square within a day of the town; they are eaten at
a long table and the people count jumps by settlers who heard of it) and
**a guest** (a notable arrives by ship and wants a building; build it and
they stay, living in it with a small show of their own: a painter at an
easel, a clockmaker who gives the clock tower chimes, an admiral who adds
a cannon to every quay).

## 19. Surprise

- **The morning boat.** The first time the game is opened each real day, a
  little boat with a striped awning brings one gift (coins, pieces, now
  and then a monument). No streaks, nothing lost by missing a day.
- **Golden harvests** (17.2). **Bottles and wrecks** at sea (8.3); a wreck
  on a reef is a job: dive for its chest.
- **The travelling fair.** About once in two hours of play a fair ship
  comes to the biggest island: tents on the square for a day of the town,
  every stall and inn earns double while it stands, residents ride a
  carousel.
- **Market day pays**: while the existing market day runs, stalls earn
  double and coins rise all over the square.
- **Weather counts**: rain ripens gardens and fields a third faster; a
  fair wind speeds trading ships; snow closes the fields and opens the
  snow day (stalls double).

## 20. Other towns (replaces 8.1's "Foreign port")

### 20.1 Who is out there

Islands are now of four sorts (about, of the islands of a chart): **wild**
(45%: the bounty islands, nobody there), **abandoned** (15%: a ruined town
to settle and mend, its old buildings yours as they are mended), **towns**
(35%) and **raiders' nests** (5%).

A town is grown by the town maker from the chart's seed, with a character
it embraces (farming village, harbour town, castle town, marble city,
fishing port, mill town…), a name, a banner colour, and a size by its
waters (villages near home, cities far out). It is alive like any town
when it is the focus or awake. Every hour of clock time it may grow a
little by the town maker's own playback (seen if the player is there).

### 20.2 Standing

Each town has a **standing** toward the player from −100 to +100, shown
always and only by its banner's field on the map and at its quay: red
(hostile, −100 to −40), grey (wary, to −10), white (neutral, to +30),
green (friendly, to +70), gold (ally, above). Most start white; castle
towns start grey; one town in five starts green; one in eight red.

It moves by what the player does:

| | Standing |
|---|---|
| A trading ship of yours calls there | +2 a call |
| You fill one of THEIR orders (each town always wants two goods it cannot make; your trading ships carry them from the nearest island of yours that makes them) | +6 |
| A gift ship (tap the town on the map, "Send a gift": 200 coins at Village scale, rising) | +10, once a day of clock time |
| You sink raiders in their waters, or your troops defend them | +15 |
| Time, with no quarrel | drifts toward its starting value by 1 a day |
| You bomb, strike or land troops on them | −60, and −15 with every town friendly to them |
| You conquer one of their friends | −25 |

Towns have friendships and feuds among themselves (seeded: each town has
one friend and one rival among its neighbours). Befriending a town's rival
costs 5 with it; conquering its rival gains 20.

### 20.3 What standing gives

- **Neutral**: land, look round, fish, trade (8.4). No building.
- **Friendly**: its quay pays your traders half as much again; its ships
  call at yours with better orders; it warns of raids (the lighthouse
  warning without a lighthouse).
- **Ally**: the island **joins your empire**. Its banner takes your
  colour beside its own, all pieces can be placed there, its earners and
  growers pay into your count, it counts as settled (for Capital, and a
  town of 35 people with a chapel, shop and wheat field is a village), and
  its soldiers come when you are attacked. Its people's own buildings
  cannot be erased, only built round and onto.
- **Hostile**: it sends soldiers (21.4), and can be conquered (21.3).

Peace is slower and costs coins and cargo; it loses nothing and makes a
friend of the town's friend too. War is faster and costs soldiers, damage
and standing elsewhere.

## 21. War (new)

### 21.1 Buildings, recognised from blocks like every other

| Building | Recipe | Gives |
|---|---|---|
| **Barracks** | a house four or more long beside a walled or fenced yard of nine squares or more with nothing in it | a squad of 6 pikemen drills in the yard (today's garrison troop, in your colour); one more squad per four squares of house, to four |
| **Armoury** | a smithy within three squares of a barracks | its squads carry steel: half as strong again, and shields |
| **Archery butts** | a playing field one wide and four or more long ending at a wall, beside a barracks | a squad of archers: they shoot before the lines meet, and from walls |
| **Stables** | a barn beside a paddock, within six squares of a barracks | a troop of riders: they reach a landing first, and chase |
| **War galley** | a shipyard and a barracks on one island: the slip offers it (a keel for coins) | carries four squads; its own ram and one cannon |
| A keep, walls, gatehouses, towers, cannons | as now | defence: soldiers on wall tops, gates that shut |

Each is an almanac building with its first-build prize. Training is a
grower: a ring over the yard, ten minutes a squad, a bubble with a helmet;
tap it and recruits walk in from the houses and drill; each squad costs
coins (60 at Town scale) and takes three of the town's workers while it
stands. A barracks beside a barn of its own (a quartermaster's store)
musters by itself.

### 21.2 What an army is

Squads are real people the player can see: drilling, standing watch on the
walls at night, marching to the quay. Strength is squads × arms × how they
are led (a banner-bearer per three squads; the player along counts as
one). No unit orders, ever: the player decides WHERE the army goes, the
people decide how.

### 21.3 Taking a town

- On the map, tap a hostile town (or any town: attacking a neutral or a
  friend costs standing everywhere, 20.2): **"Send the army"** shows the
  squads that can sail (those on islands with a ship or galley that reaches
  it) and their strength against the town's as two rows of little helmets.
  No numbers.
- They march to the quay with their banners, board, and sail: a fleet on
  the map along a dotted line. The voyage takes its real time (minutes),
  and goes on while away.
- **It runs without the player.** At the landing the battle is worked out
  in beats of ten seconds from the two sides' strengths, walls, cannons
  and seeded chance, and shown for real if anyone is watching: the fleet
  stands in under the town's guns, boats land the squads, the lines meet
  in the dust-cloud brawls of today's garrison sally, archers loose from
  the dunes, a gate is rammed, the keep's banner comes down. Beaten
  soldiers of either side sit dizzy and are carried off; nobody dies on
  screen.
- **Or go along** ("Go with them" on the same card, or tap the fleet at
  sea): the view sails with the flagship; at the landing every power works
  (lightning, bombs, the Hand), the player can man the galley's cannon,
  and from a rank's gift on, lead a charge as a job: the banner-bearer's
  eyes, the squad follows where the player runs. The player along is worth
  one extra squad before anything they do.
- **Won**: the town is the player's as an ally's would be (20.3), its
  damage mends as any town's does, its people are sullen for a day of
  clock time (its earners pay half) and its friends are angry. **Lost**:
  the survivors row back to the ships and sail home; squads mend at their
  barracks (their ring refills at no cost).
- A raiders' nest is taken the same way and stops that quarter's raids for
  good; its beach is a free island after.

### 21.4 When they come for you

- Raiders stay exactly as they are (6.6): thieves, torches, sacks.
- **Soldiers are a different thing.** A hostile town with an army sends it
  against the player's nearest island: only while the player is playing,
  never within twenty minutes of the last attack or raid, and with a
  warning that fits an army: its sails are on the map from the moment it
  leaves port, and a watchman rings the bell when it is a region away.
- They land in ranks under their town's banner, in its colour, with a
  drummer. They do not loot or burn houses. They go for the gate, the
  walls and the **Flag**: a squad that stands at the Flag unopposed for
  sixty seconds hauls it down and runs up their own.
- An island whose Flag is down is **occupied**: nothing the player built
  is touched, its earners and growers pay the occupier, the player cannot
  build there. It is taken back by landing an army on it (21.3), by an
  ally doing so, or by peace: standing with the occupier raised to white.
  Home cannot be occupied while it is the player's only island: there the
  attackers take a tribute (a raid's 30%, 10% with a keep) and sail.
- Defence is what the player built: squads in barracks turn out, archers
  on walls, shut gates, cannons, riders, allies' ships. And the player's
  hand and powers, at their usual price to the player's own town.

### 21.5 The feel

A war must read from the map and from the whole-island view in two
seconds: banners and colours, ordered columns, drums and horns, a line of
shields. It must never need a panel: the only war interface is the card on
the map and the helmets on it.

## 22. Wonders (after the rest)

Five great works, one per empire each: the Great Lighthouse (inks the whole
sea), the Cathedral, the Colossus at a harbour mouth, the Grand Exchange,
the Sea Wall. Each is a huge recognised structure the player lays out in
blocks as a foundation; the town then builds it over days of clock time
with scaffolding and cranes, fed by coins and by cargoes of marble and
timber that trading ships bring from quarry and forest islands. Each
changes the whole empire a little. Capital needs one.

## 23. Building part two

Three stages, each playable when it lands, built by the owners who know
the code (the same worktrees and rules as section 13):

| Stage | What | Owners |
|---|---|---|
| A. A town that hums | 17 (income, growers, chains, automation, the start), 18.1, 19 | ledger (rules, simulator retuned to part one's pacing table), town (rings, bubbles, the work on a tap, coins rising, ships' orders, the fair), interface (the opening, The town asks, the map card), jobs (the new growers' work and their jobs) |
| B. A world that answers | 20, 18.2 | voyage (the chart's towns, their characters and growth, standing's sums with the ledger, gift ships, towns' orders, the map's banners), session (other people's towns as live regions, building on allies), town (guests, feasts) |
| C. Peace or war | 21 | a new owner, **war** (`src/empire/war/**`, `src/life/empire/war/**`: squads, fleets, the battle's beats, occupation, soldiers who come for you, going along), pieces (the five war buildings as rules, art and almanac entries, the war galley), ledger (strengths, costs, standing's consequences), interface (the map's "Send the army" card) |

Wonders follow. Every stage keeps the rules of part one: placing a block is
the interface; it happens in the town, not in a panel; nothing is lost
while away; Free build does not change.
