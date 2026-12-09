# Little Empire — design

Date: 2026-12-09. Status: awaiting Derek's approval.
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
- One giant map. Each island stays a 48 × 48 town (section 9 says why).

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
- **Islands are separate 48 × 48 towns** on one sea, not one big grid.
- **Two new pieces:** Cannon and Flag. Both also appear in Free build, once
  Derek has signed Empire off.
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
| 1 | **A layer over the toy.** Coins, piece counts and unlock thresholds on the existing single island. | Small and quick. It is "a thing tacked on top": no sea, nothing to do but collect, which Derek called boring. |
| 2 | **One giant world.** Make the grid several hundred cells wide and put every island on it. | One seamless map. The grid is 48 wide in 82 files, cell keys pack six bits an axis, the share codec depends on it, and the `swarm/big-islands` trial measured 43 ms of shape work and 109 ms of dressing per edit at only 96 wide. Risks every saved town. |
| 3 | **An archipelago of towns.** Each island is an ordinary 48 × 48 town with today's code and codec. A new sea layer places them on a chart; one island is live at a time and the rest are drawn as still models; a new `src/empire/` holds the economy, saved beside the towns. | The whole game Derek described, with the sandbox's engine untouched. Needs real renderer work (open sea, far islands, swapping the live island) and a careful save. |

**Chosen: 3**, built so that the one-island loop (which is approach 1 done
properly) is playable first and the sea arrives on top of it.

## 5. Glossary

- **Empire**: one saved game of this mode: a sea, its islands, coins, stock.
- **Island**: a 48 × 48 town world at a place on the chart. **Home**: the
  first one. **Live island**: the one the player is on, fully simulated.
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
- Rewards are pieces and coins, sized by rank. A new request replaces a done
  one after two minutes of play. Which request comes next is seeded from the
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
| Hamlet | 12 | a staffed stall | Fountain 1, Windmill 1, Plaza 12, Garden 10, Blocks 12. A boathouse now keeps a skiff (gate 2). |
| Village | 35 | a chapel, a shop, a wheat field | Blocks 30 (new buttons: Tower, Arch, Light), Wall 12, Field 12. Lightning. Raids begin. |
| Town | 80 | an inn, a quay, a town hall | Marble 12, Pillar 8, Cannon 2, Blocks 30. Raise, Dig, Level. Bombs. The tax collector. |
| City | 160 | a ship launched from your shipyard, a keep or a temple, a market cross | Flag 1, Marble 20, Blocks 40 |
| Capital | 400 on all islands | three islands settled (home is one), a container port | Flag 2, the Big One |

An empire begins with the player's first act: planting the Flag on the home
island, with the settlers' cog lying at the pier. That founds the town; the
crates come ashore after it. (Before City the player can already make a
chapel's tower or a lighthouse from stacked Auto blocks; the Tower, Arch and
Light buttons only add control.)

The needs of the next rank are always the first lines of "The town asks",
with pictures of what the gift ship will bring.

Pacing targets, checked by the simulator in section 12: Hamlet in 4–8
minutes of play, Village by 25, Town by 70, City in 3–5 hours of play spread
over at least two days of purses, Capital in one to two weeks.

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
- **Loot is real.** Each looter's trip takes a sack: the nearest purse that
  is not empty (all of it, 40 coins at most), otherwise from the treasury
  (5% of coins held, at least 10, at most 200). One raid takes at most 30% of
  the coins held when it was sighted, plus purses.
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

Both are new kinds in the kind table. The share code's kind field is four
bits and fifteen of its sixteen values are taken, so they come with a new
code version (section 11). Both appear in Free build as well, but only once
Empire is signed off; until then they are behind `?empire=1` too.

- **Cannon.** Needs a walkable top, like a stall. Not solid, merges with
  nothing. Drawn as a small bronze gun on a wooden carriage, turned toward
  the nearest sea. On a tower, keep, wall top, quay or lighthouse gallery it
  sits on that. When a raid's longship is within 12 squares and in line of
  fire (no solid block between at the gun's height), a resident runs to it
  and fires every 6 seconds: smoke, a ball in an arc, a splash or a hit. Each
  hit moves the longship one stage along its existing damage (scorched,
  burning, broken). Aim is seeded: 35% of shots hit. In Free build it fires
  at raids the same way.
- **Flag.** Needs a walkable top. A tall pole with a long banner in the
  empire's colour (the colour of the first house block the player placed).
  Placed on an island that is not settled, it founds a settlement there
  (8.3). An island is settled while a Flag stands on it: Erase refuses the
  last Flag of an island, and a Flag takes no damage. So each island uses up
  one Flag for good. Further Flags on a settled island are flagpoles. In
  Free build it is a flagpole.

## 8. The sea

### 8.1 The chart

- Made from the empire seed by `makeChart(seed)`, pure and versioned
  (`chartGen: 1` is frozen once released, like the island generators).
- A square sea 2 400 squares on a side, home at its middle. 22–26 islands,
  none nearer than 180 to another, in three waters by distance from home:
  **home waters** (within 350; exactly 3 islands), **the middle sea** (within
  800; 7–9), **the far sea** (the rest).
- Each island has a seed, the second terrain generator, and a **bounty**,
  which must read at a glance from the sea:

  | Bounty | Looks like | Gives a settlement |
  |---|---|---|
  | Forest | trees on two thirds of the land | orchards and barns earn double |
  | Fertile plain | broad and flat, golden grass | wheat fields and windmills earn double |
  | Rich shoals | low sand, reefs, fish shadows all round | fisher's piers earn double; rare fish |
  | Marble cliffs | steep, white rock faces | Marble and Pillar cost half, everywhere, while it is settled |
  | Old ruins | a ruined temple and broken walls already standing (damage stage 3) | mending them is free; a chest in the ruin |
  | Snow | winter all year | its own events (snow day, carols) every day |
  | Foreign port | a grown town already there (the town maker) | cannot be built on; trading there pays (8.4) |
  | Raiders' nest | a palisade, longships on the beach | raids on islands within 500 come from here (section 14) |

  Home waters always hold one Forest, one Rich shoals and one Fertile plain.
  The middle sea always holds a Marble cliffs, a Foreign port and the nearest
  Raiders' nest.
- The chart is **inked** in tiles of 32 squares. A tile is inked when the
  player's own boat comes within its sight (skiff 96, cog 160, galleon 224),
  or within 128 of a settled island's sound lighthouse. Islands in tiles not
  inked are not drawn anywhere.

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
  chart tile inked somewhere new), shoals marked by circling gulls (stop and
  fish, section 10), rocks that slow, fog banks, whales, the traders' ships,
  and by night the beams of your own lighthouses.
- **The chart view.** Zooming the builder's camera out past the island keeps
  going: the island shrinks to a small model on the paper, and the paper is
  the chart. Inked sea is washed blue with coastlines and names; the rest is
  bare paper with a compass rose and a sea serpent or two. Your ships are
  small marks moving along dotted lines. Tapping an island:
  - one of yours: "Go there" takes the view there at once (no ship needed;
    this is "flying round the empire"), and it becomes the live island;
  - any other inked island: "Sail there" sets the flagship on a course it
    sails by itself at four times speed; the player may take the helm at any
    moment.
- **Landfall.** Within 20 squares of an island's shore the Land button
  appears. The ship anchors off the nearest beach or moors at a free dock,
  the island becomes live and inks itself in.
- **Settling.** On an island with no settlement the player can look round,
  fish, and place only the Flag. The Flag founds the settlement: the island
  is named, joins the empire, and all pieces can be placed. Foreign ports and
  a standing raiders' nest cannot be settled.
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

Fly mode works on the live island as today. Its box grows to the whole inked
sea at heights above 14 squares; flying within 60 squares of another of your
islands makes that one live (the same swap as landfall).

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
src/empire/town/       the empire in the living town (life systems)
src/empire/jobs/       the job frame and each job
src/empire/sea/        sailing, landfall, the swap of the live island
src/ui/empire/         the coin count, tray counts and price tags, "The town
                       asks", the start choice, the wheel and Land buttons
src/render/            open sea, far islands, the chart view (additive API)
```

Every function in `src/empire/*.ts` takes `now` (clock ms) and `play`
(seconds) as arguments. All chance is `rand(seed, …)`.

### 9.2 The mode

- `main.ts` gains one value, `mode: 'free' | 'empire'`, beside its loose
  flags. In Empire the keeper is null and the town autosave is off, exactly
  as when visiting a shared town, so `little-city.town.v1`, `.town.id`,
  `.town.previous` and the towns library are never written. The empire store
  saves instead.
- Starting: the start card and the menu each gain one choice, "Start an
  empire" (or "Back to your empire"); the menu in Empire offers "Free
  build". The last mode used opens next time (`lc:mode`).
- Until Derek signs off, Empire is reachable only with `?empire=1`.
- A share link opened during Empire leaves Empire for the visit, as My towns
  does.
- "Copy this island to Free build" in the menu puts the live island into My
  towns as an ordinary town. Nothing goes the other way.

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

### 9.5 The sea in the renderer

Today the view draws one town at the origin; beyond its rounded slab is
paper (builder's view) or a painted sea that fades at 70–100 units (fly).
Empire needs, as additive API on the view:

- `setSea('slab' | 'open')`. Open: the slab's sides are not drawn and the
  sea's wash runs to the horizon in both cameras, with ink wave strokes near
  the eye and a wake behind the player's ship.
- `setFarIslands(list)`: each entry is an island id, an offset in squares
  from the live island, and its world. The view bakes each into one still
  model (terrain, building masses and roofs, trees; no props, no people, no
  wind) and draws it at its offset, paler with distance, as a pencilled
  outline beyond 600 squares. Budget for all far islands together: 150 000
  triangles on desktop, 40 000 on phones (terrain and roof masses only).
- The builder's camera may zoom out to show 2 400 squares; past the point
  where the island is 120 pixels wide the paper shows the chart (8.3).
- The eye's far plane, the fly box and the ground-shade map are measured
  from the camera, not the map's middle, when the sea is open.
- **The swap.** The live island is always at the origin. Making another
  island live means: bank the old one's purses, encode it, bake it as a far
  island, open the new world through the existing `open(next)` path, and
  re-express every sea position relative to the new origin. It runs under
  the "inking in" drawing and must finish in under 1.5 seconds on Derek's
  Mac and 4 seconds on a mid phone.
- In Free build `setSea` is never called and nothing changes: the gate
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
  three oddities: a boot (nothing), a bottle (inks a chart tile), an old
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
  raids, built, fish, lightning }`. An island entry holds `{ code, natural,
  placed, purses, rates, harvested }` (`placed` and `rates` are as they were
  when the player last left it; the live island's are computed) where `code`
  is the island's ordinary share code
  from `encodeTown` (null for an island never touched: it is made from its
  seed). So every island can be read by every later version, and by Free
  build.
- Written 500 ms after any change, and on `visibilitychange`. Before each
  write the previous record is kept under `<id>.prev`. A record whose `v` is
  newer than the code is opened read-only with a notice, never rewritten.
- "Save empire to a file" and "Open an empire file" in the menu: the record
  as JSON.
- New kinds: a new code version, 6, with a five-bit kind field, used only
  for a town that holds a Cannon or a Flag (the encoder already picks the
  lowest version that can say a town). Every town without them encodes
  exactly as today, and every existing code decodes byte for byte as before;
  the test corpus of real old codes is extended, not changed. The forum
  server's decoder learns version 6 and is deployed before any client that
  can make one.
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
  2 000-block town; the swap as in 9.5; no steady allocation in jobs.
- Languages: every new line through `t()`, all nine languages in the same
  change (`tools/translate/lines.test.ts` enforces it).
- Analytics, in the existing pattern: `empire_started`, `empire_rank`,
  `empire_collected`, `empire_bought`, `empire_request_done`,
  `empire_job_played`, `empire_raid` (repelled, coins lost), `empire_sailed`,
  `empire_island_found`, `empire_settled`, `empire_returned` (hours away).

## 13. Building it

Seven owners, each with a whole domain, on Opus 5.5, each in its own
worktree and branch off `feat/empire`. No owner starts further agents; each
commits after every unit of work and runs only its own tests. The
orchestrator (this chat) writes the contracts, merges, runs the full gate on
GitHub Actions and looks at every picture.

At most two owners may have a browser open at once: every headless run goes
through one shared turn-taking script (`tools/gpu-turn.sh`, a two-slot lock)
so the swarm cannot take Derek's graphics card.

**Step 0, orchestrator.** `docs/empire/CONTRACTS.md`: the Empire record, the
`EmpireStage` interface, the view's new API, the job interface, with stubs
that compile. The `?empire=1` switch.

**Gate 1: a town that pays** (one island; no sea). It plays from Landing
to Town rank. The skiff, laying a keel and the launch are gate 2, so City
cannot be reached until then; the step 0 contracts cover both gates.

| Owner | Owns |
|---|---|
| Ledger | `src/empire/*.ts` except chart and ships: state, census, appraisal, purses, ranks, requests, raid sums, the store, the simulator |
| Town | `src/empire/town/`: purses and sacks in the world, hands-wanted signs, request bubbles, the landing and gift ships, the tax collector, the raid hooks, the shipyard hook |
| Interface | `src/ui/empire/`, the mode switch, tray counts and price tags, "The town asks", the rank moment, nine languages, analytics |
| Jobs | the job frame, fishing, harvest |
| Pieces | the Cannon and Flag kinds end to end (kind table, codec, art, tray, almanac entries), the cannon's firing and its job |

**Gate 2: the sea** (started at the same time as gate 1; merged after it).

| Owner | Owns |
|---|---|
| Sea view | section 9.5: open sea, far islands, the chart view, the swap in the view |
| Voyage | `chart.ts`, `ships.ts`, `src/empire/sea/`: bounties and their islands, the skiff and the shipyard's ships, the helm, landfall, settling, trading ships, flying between islands |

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
- How far islands are baked and drawn, within the budgets.
- The fish: their names, shapes and seasons.
