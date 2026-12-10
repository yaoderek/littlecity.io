# Rules: running note

## Stage 5a (chapter 6, first half: Across the water, and the Red Sails), on `lights/3-rules`

**Done** (170 tests in `src/empire/lights/`): three debts (a slip counts the way only: `717e7e10`; the woodcutter
spares orchards and the good timber: `a56d5367`; a Monument counts toward pride: `5b3ab0ac`); `Stage 5a: the
rules' first cut` (`d1a64ff9`); the rules (`war.ts`, in `empire.ts`); the simulator through this half.

**Interface additions**: `allows` may answer `why: 'gold'` (a bridge too long for the gold); `setWater(isWater)`,
`bridgePrice(edits)`; `TownState.canJoin / joined`, `askToJoin(town)`, event `joined`; `Barracks`, `barracks()`,
`train(barracks)`, `Squad`, `squads()`, event `trained`, `board(squad, ship)`; `Ship.guns / carries / aboard /
inFleet`, `fleet()`, `setFleet(ship, on)`, `flagship`, `setFlagship(ship)`; `NationId`, `Nation`,
`setNations(forts)`, `nations()`, `notice(nation)`, `assaultDue`, event `assault`, `assaultOver(id, r)`;
`expedition()`, `sendFleet(nation)`, event `fleetSailed`, `battleBegun(nation)` (event `battle`), `BattleResult`,
`battleOver(nation, r)`, `landing(nation)` (event `landed`), `fortTaken(nation)` (the great `Light`, id
`fort:<nation>`, reach 60; event `beaten`), `fortLost(nation)` (event `fortLost`); chapter 6's goal (a bridge, a
squad, the Red Sails beaten) with its line "Build a bridge, train a squad, and beat the Red Sails" (nine languages).

**What the light module must give** (Light/Engine): a bridge carries the player's light across as land does
(`mask.clear` over the bridge squares and the island beyond, as `lightsOf` treats land); a joined town's light
the player's (drop `Light.town` on `joined`); a beaten fort's light (`lights()` holds it, id `fort:<nation>`).

**What Nations calls**: `setNations([{ id: 'red-sails', x, z }])` at boot (the fort's column); `notice('red-sails')`
when the player's light or an explored swath comes within 40 columns of their waters; draw their fort from
`nations()` (`strength` ships, `garrison`, `weakenedFor`), their sails on the map from the `assault` event (its
`from` is the fort).

**What Battle calls**: `fleet()`, `flagship`, `ships()` (`guns`, `aboard`); on "Send the fleet" the shell calls
`sendFleet(nation)` (event `fleetSailed`); when their ships come out `battleBegun(nation)` (answers how many); at
the end `battleOver(nation, { theirsLost, oursLost: [ship ids], won })` once (lost ships take their squads); then
`landing(nation)` (event `landed`, with the garrison); at the beacon `fortTaken(nation)` → the `Light` (add it to
the field), or `fortLost(nation)`. `expedition()` says where an expedition stands after a reload. Defence: an
assault ends with `assaultOver(id, { repelled, burnt, stolen })` once, as `raidOver`; squads at home are `ready`.

**What Interface calls**: a barracks' menu from `barracks()` (`price`, `people`, `training`, `can`), `train(key)`;
ships' orders: `setFleet`, `setFlagship`, `board`; a fort's card: `nations()`, "Send the fleet" → `sendFleet`; a
town's card: "Ask them to join" when `canJoin` → `askToJoin`; Path/Plaza/Arch over water: `bridgePrice(edits)`
at the cursor, `allows` refusing with `'gold'`. Pieces: the role `barracks` on the recognised building.

**Calls I took**
- **The fort is weakened before it falls**: full strength five longships and twenty soldiers; weakened (an
  assault beaten off, for thirty minutes) four and sixteen. "A few cogs with cannon and two squads" (three cogs,
  the flagship's gun doubled at the helm; two squads of eight) beat the weakened fort, literally (`war.test.ts`);
  a galleon (twelve guns, three squads) beats it at full strength. So the player sits through an assault first.
- **Squads 4,000 gold** (eight people, two minutes): at 300 the war cost nothing to a chapter-5 town.
- **Galleon 12,000** (was 2,500): it wins the sea alone and carries three squads.
- **Assaults**: the first 25 minutes after notice (they gather), then one in twenty minutes, only while played;
  3–5 longships by the town's own defence; a beaten one weakens the fort. Fort ships sunk are rebuilt one per
  10 minutes. A lost expedition costs the ships lost (and squads aboard them) or the squads ashore; nothing else.
- **Bridges**: the rules need `setWater`; a span's squares past six cost 40 gold each, taken when seen and given
  back when taken up; `allows` refuses with `'gold'` when the gold is short.
- **The ally**: standing 80 and friendly (its route running) for ten minutes of play; joined, its buildings are the
  player's (within 12 columns of it) and it is a home town of its own.
- **Squads leave their homes** (people −8; the homes take settlers again).

**Pacing, chapter 6's first half** (20 seeds each; minutes of play, min / median / max; the model explores for
twenty minutes with its trading cog before the Red Sails notice it, trains two squads, lays down two more cogs,
beats an assault off and strikes while their fort is weak)

| Player | Ch.6 begins | Noticed | First assault | First squad | Fleet ready | Sailed | Red Sails beaten | This half took |
|---|---|---|---|---|---|---|---|---|
| 3 × 10 min a day | 69.4 / 69.4 / 69.7 | 89.4 / 89.4 / 89.7 | 114.4 / 114.4 / 114.7 | 72.0 | 116.8 | 116.8 | 122.0 | 52.3 / 52.7 / 52.7 |
| 30 min a day | 74.8 / 75.3 / 75.5 | 94.8 / 95.3 / 95.5 | 119.8 / 120.3 / 120.5 | 78.0 / 78.5 / 78.5 | 122.1 / 122.6 / 125.2 | 122.1 / 122.6 / 125.2 | 127.1 / 127.6 / 130.2 | 52.1 / 52.3 / 55.4 |
| never away | 74.8 / 75.3 / 75.5 | 94.8 / 95.3 / 95.5 | 119.8 / 120.3 / 120.5 | 77.9 / 78.5 / 78.9 | 121.8 / 122.3 / 122.8 | 121.8 / 122.3 / 122.8 | 126.8 / 127.3 / 127.8 | 52.0 / 52.1 / 52.3 |

The fleet each time: three cogs and two squads. One assault sat through before the expedition. Never stuck.
Coming back after 8 hours at this half's start: 57,734 gold (a town with a town hall and warehouses: the full
8 hours), enough for the whole war chest: the sittings player's chest is bought by its time away. The model
waits up to five minutes with everything bought for the first assault (it could grow the town meanwhile).

---

**Only the player's own things count** (fix, `src/empire/lights/own.ts`): an entry, producer, home, a want's
material, a chain, a shipyard, a Flag counts only when it is the player's (a piece of it placed after the
empire first saw the world, or ground only, or a ruin the player mended, or a town the player's Flag was dropped
on: within 12 columns) and stands on land `mask.clear` says is the player's. A thing of the dressing (a prop, an
actor, a socket) counts only where it can be placed, on the player's land, within 2 columns of the player's own.
A fresh game on seed 7's world with its three towns discovers nothing and owns nothing (`own.test.ts`).

## Stage 4 (chapter 5, "The town works"), on `lights/3-rules`

**Done** (153 tests in `src/empire/lights/`): `Stage 4: the rules' first cut` (`8065c6ec`), then chains by
carrying, sawpits and quarries, the shipyard and ships, routes, a second town by Flag, chapter 5's goal, the
simulator through chapter 5.

**Interface additions**: `ChainLink.cart / made / carried` (loads a minute); `Producer.waiting` (0–6 loads at a
source's door or a seller's counter); producer kinds `sawpit`, `quarry`; `blocks` why `sawpit` / `quarry`;
`Ship`, `ShipKind`, `Yard`, `HomeTown`; `ships()`, `yards()`, `buildShip(yard, kind)`, `sendTrader(ship, town)`,
`recall(ship)`, event `launched { ship, kind, yard, at }`; `homeTowns()` (the player's own towns; the survivor
towns stay `towns()`); chapter 5's goal (80 people, happiness 60, a shipyard, a ship launched) and chapter 6's
line "Beat the three nations that hold the mist" (in all nine languages). Also: `raidEnded`, `pencil()` (above).

**What Work calls / reads**: `links()` with `cart` (draw a handcart on it), `made` and `carried` (loads a minute:
sacks walking at `carried`); `Producer.waiting` (stack that many loads at its door, or at a seller's counter: a
counter with nothing arriving is bare); `blocks` with why `sawpit` / `quarry` at the building (a plank stack,
cut stone). Every producer still has `worker` (null: shut).

**What Ships calls / reads**: `yards()` for a tapped shipyard's menu (each offer's price, minutes, `can`, and the
ship on the slip); `buildShip(yard.key, kind)`; `ships()` (`progress` 0–1 while `building`: grow the hull plank
by plank); event `launched`; `sendTrader(ship, town)` for an idle cog or galleon to a friendly town (one route
per town), `recall(ship)`; a ship on a route is a `route` producer keyed `ship@<id>` at the player's pier.

**What Pieces must give**: the roles `sawpit` and `quarry` on the recognised buildings (Empire only); the rules
read them by role. The Flag is already a kind; a Flag planted on lit land more than 40 columns from every town's
flag founds a town (the rules count it from the world: nothing to call).

**Which recognised buildings each producer of design 7.2 is**: stall (a stall structure), shop and inn (roles
`shop`, `inn`; a shop that bakes is the `bakery`), fisher's pier (a dock with a `fishing-spot` socket), windmill
(a windmill structure), wheat field (role `wheat-field`), orchard (the orchards fact), paddock (the land-use
fact's paddock), herb garden (role `herb-garden`), hives (beehive props), sawpit and quarry (roles `sawpit`,
`quarry`: the Pieces owner's), quay (the big ships' call berths, three at most), port (role `port`), smithy,
bandstand, theatre (roles), plus watermill, greenhouse and barn. **Left out**: the weaver (no such building in
the base game: wool goes to shops and inns); "trade gold per ship calling" at a quay is now the cog's route.

**Calls I took**
- **Boats slow as a town grows**: past the first twelve, the time between boats grows by one 50 s step for every
  11 people more (at 45 people a boat every ~200 s, before happiness). Without it the eighty came in 14 minutes
  and chapter 5 took 28; with it, 42. Chapter 2 is untouched (twelve people).
- **A paved way goes by handcart whenever it carries as well as walking** (not only when walking falls short),
  so carts are seen on every paved lane; the handcart's way is found by a second walk on paths and plazas only.
- **The seller's limit** applies to stalls, shops, inns and bakeries (a bakery's flour counts toward it).
- **Per-town happiness**: each town's wants are counted from what stands nearest its flag; the empire's
  happiness (and `wants`, for the HUD) is the average over its people. Homes fill in the order they were built,
  so settlers go to the town with the first empty home.
- **Ships**: skiff 150 gold, 2 min, any slip; cog 600, 4 min, slip of 6; galleon 2,500, 12 min, slip of 8. A
  route pays 1.2 gold/s at standing 50 (about two good stalls), ×standing/50 (2.4 at 100), × happiness.
- **Time away**: 2 hours, +2 with a town hall (role `town-hall`), +1 for each warehouse (role `warehouse`), to 8.
- Sawpit and quarry: a block every 60 s of play each, while staffed.

**Pacing, chapter 5** (20 seeds each; minutes of play, min / median / max)

| Player | Ch.5 begins | First handcart | Shipyard | Ship launched | First route | 80 people | Ch.5 done | Ch.5 took |
|---|---|---|---|---|---|---|---|---|
| 3 × 10 min a day | 27.3 | 27.3 | 30.9 | 37.0 | 37.5 | 69.4 / 69.4 / 69.7 | 69.4 / 69.4 / 69.7 | 42.1 / 42.1 / 42.5 |
| 30 min a day | 32.6 / 33.1 / 33.1 | 32.6 / 33.2 / 33.2 | 36.5 / 37.0 / 37.0 | 42.6 / 43.1 / 43.1 | 43.0 / 43.5 / 43.9 | 74.8 / 75.3 / 75.5 | 74.8 / 75.3 / 75.5 | 42.2 / 42.2 / 42.4 |
| never away | 32.8 / 33.3 / 33.3 | 32.8 / 33.3 / 33.3 | 36.7 / 37.2 / 37.2 | 42.7 / 43.3 / 43.3 | 43.5 / 44.0 / 44.0 | 74.8 / 75.3 / 75.5 | 74.8 / 75.3 / 75.5 | 42.0 / 42.0 / 42.3 |

80 people is the last part every time (happiness 60, the shipyard and the launch come first). Never stuck, no
stretch of only waiting. Coming back after 8 hours at chapter 5's start: 13,307 gold (the median: three hours'
earnings, the away limit with the shipyard's warehouse), about 230 bought blocks' worth at the eased price; the
chapter is still to finish (people come only while playing). Chapters 1–4 with carrying: the flag's rate 1.85/s
(1.92 before: within a tenth); flag 7.1–7.7, beacon 18.8–19.4, chapter 4 done 13.8 after chapter 3 (unchanged).

---

## Round A (on `lights/3-rules`)

**Done** (142 tests in `src/empire/lights/`): `Round A: the rules' first cut`, then items 1–12 of the contract,
`Rules: earned says why` and `Rules: the first night is the sky's` (Derek's two notes), and the simulator.

**What Work calls / reads**
- `Producer.worker`: the door of the house its worker lives in, or null (shut: draw it shut, the "Hands wanted"
  board, nobody working there). A route has no worker (null, staffed). A taught rock fisher is a producer of kind
  `fisher` at her door, and a `links()` entry (good `fish`) from her to the stall she feeds.
- `Ripe.size` 0 plain, 1 plump (from 60 s waited), 2 heavy (300 s), 3 bursting (900 s); `Gathering.crew` 1–4.
- `earned.why`: `'rate'` is steady income (draw no coin); one-time pay: `'gather'`, `'job'`, `'salvage'`,
  `'deal'`, `'spar'`. Time away and discoveries keep their own events (`away`, `discovered`).
- `blocks` why `'woodcutter'` (the taught woodcutter felled a tree: `at` is the tree, now a stump), `'fire'`
  (the first night's sea chest, the fire held at dawn).
- `taught { trade, home }`; `apprentices()` for the progress (3 trees, 3 fish, 5 taps).
- `bigDay { kind, at, lasts }` and `bigDays()` (what is on, seconds left); while a market is on, its plaza's
  stalls, shops and inns earn ×2 (draw the double coins from them).
- `stumps()`: trees felled and not grown back (6 minutes of play); a stump cannot be felled.

**Added after the join** (Interface and the town): event `raidEnded { id, repelled, burnt, gold }` when a raid's
loss is taken (by `raidOver`, or when the rules close a raid never reported); `pencil({ entry, at } | null)`:
the pencilled suggestion and where (one at a time, not saved); its building discovered within 300 s of play with
its anchor within 3 columns pays its prize ×1.5, rounded up.

**What Shore calls / reads**
- At boot: `setFire(x, z)` (the plan's landing fire), `setFinds`, `setTowns`; add `lights()` to the great lights
  (it now holds the built-up fire, id `'fire'`, in place of the shell's own fire light, and relit beacons).
- Every tick: `sky(part, progress)` then `tick(now, play)`.
- The first night: `night`, `glow` (1, 0.6, 0.2), `spars`, `feedSpar()` → `'barrel' | 'survivor' | 'chest' |
  'far-light' | 'cat'` (the barrel pays 10 gold, `earned` why `'spar'`; the survivor is a person, now or when a
  bed is free; the chest 2 blocks), `feedBlock()`; `fireHeld { blocks: 2 }` at its dawn.
- `fire { level, reach, price }`, `feedFire()` → the new great `Light` (id `'fire'`), or null.
- `boat { n, landsIn: 12 }` when the sail should show; `settlers { n }` when she lands (the count rises then).
- Felling: `jobPaid('felling', q, treeCell)` pays 2 blocks (3 at q ≥ 0.9) and makes a stump; at a stump it pays
  nothing. Fishing pays 4–12 by q, the first of a town day 10 at least. No taper; once a trade is taught, the
  job by hand pays double for its first five goes of a town day.

**Calls I took**
- **Taught trades are hands added**, not one of the one-per-three: the contract says "each is one of the town's
  workers", but taking a worker from a building made the rate fall each time a trade was taught (1.53 → 1.04
  in the simulator), against "hands always add and never replace what the town does by itself".
- **Fun serves the 20 nearest; parks and trees near homes are unchanged** (green is already counted near homes).
  The want is the share of the town's homes a fun place serves (each serves 20, within 30 columns).
- **A discovery's prize** is from the player's own structure that holds the entry (its structural pieces, its
  fences a third each, a special piece one); a mended ruin's building counts as the player's.
- **The market plaza** is a plaza structure the stall stands on or beside, and the shop or inn opens onto (its
  door's node on or beside it): ×1.5 (a bakery is a shop). Market day: a plaza of 9 squares or more with two
  stalls on it.
- **Big days' times** (seconds into a town day, one loop of the sky from 30 s before dusk): market 240–440
  every third day; show 300–360; wedding 380–440 (a chapel and any plaza); supper at the next dusk (30–90)
  after a wheat field's bubble is gathered. The wedding's couple: 2 people into empty homes.
- **The bought blocks' easing** starts a minute after the last purchase; one step a minute, never below 55.
- **The fire's light needs `setFire`**: the rules do not know where it stands otherwise.
- **Stall 170 gold** (was 50): with gold coming sooner (spars, a first fish of 10, no taper) the flag rose at 5
  minutes; 170 brings it to 7.1–7.7.
- `Producer.worker`, `Ripe.size`, `Gathering.crew` and `earned.why` are typed optional only so fakes written
  before Round A type-check; the rules always give them.

**Pacing** (20 seeds each, minutes of play, min / median / max)

| Player | Chapter 2 (first dawn) | Flag | Boat repaired | Wreck salvaged | Beacon relit | A Lighthouse affordable | Chapter 4 done |
|---|---|---|---|---|---|---|---|
| 3 × 10 min a day | 3.3 | 7.1 / 7.5 / 7.7 | 8.8 / 9.3 / 9.8 | 11.7 | 13.5 | 13.6 | 27.3 |
| 30 min a day | 3.3 | 7.1 / 7.5 / 7.7 | 8.8 / 9.3 / 9.8 | 10.8 / 11.3 / 11.8 | 18.3 / 18.8 / 19.4 | 21.9 / 22.4 / 23.0 | 32.1 / 32.6 / 33.1 |
| never away | 3.3 | 7.1 / 7.5 / 7.7 | 8.8 / 9.3 / 9.8 | 10.8 / 11.3 / 11.8 | 18.3 / 18.8 / 19.4 | 21.9 / 22.4 / 23.0 | 32.2 / 32.8 / 33.3 |

The sittings player's beacon comes at 13.5, under 14, because its first sitting's away gold (two hours of a
flagged town) pays for it at once. Never stuck on every run; no stretch of only waiting; **something done in
every one of the first fifteen minutes on every run** (asserted). The first fifteen minutes now (seed 3):
house and a street of trees by 0:15; an orchard and a second house by 1:20; dark at 1:30 and a spar on the fire
every 20 s (the barrel, the survivor, the chest, the far light, the cat) to 2:50; a third house; dawn at 3:15,
the fire held (+2 blocks), chapter 2; the fire built up to reach 13 at 4:05; felling and fishing (the woodcutter
taught) toward the stall, bought at about 7 (median 7.1); the flag at about 7.5; the boat repaired at 9.3; the wreck at
11.3; the fire built up to 16 and 19 with the wreck's gold. Before Round A the stall was at 3.5 and the flag
at 5.0 with a fixed night; the first fire fed at 1.5 (a spar); the fire first built up at 4.1–5.2.

**Numbers** (tuning.ts): wreck 6 blocks; stall 170 ×1.25; first night spars 5 (barrel 10 gold, chest 2
blocks, fire held +2); fire levels 60/160/360 gold for reach 13/16/19; felling 2 (3 at q ≥ 0.9), regrow 360
s; fishing 4–12, first of a day 10; a town day 480 s (one loop of the sky); bought blocks 55 ×1.1, easing a
step per 60 s; discovery: half the blocks the player's building took, 2–12, 4 gold a block; stall 0.45/s,
shop 0.36, a shop or inn on a stalled plaza ×1.5; fun: each place serves 20 within 30 columns; swelling: +0.5
× rate a second waited, to 1,200 s of play (and the away limit), sizes from 60/300/900 s; taught: woodcutter
after 3 trees (+1 block every 120 s within 12 columns), fisher after 3 fish (+0.12/s at the nearest stall
within 40 steps), gatherer after 5 taps (plump bubbles within 12 columns), double pay for the first 5 goes a
day; big days as above (market ×2, wedding +2 people and +5 happiness, show: fun met, supper: food ×2); boat's
sail 12 s before she lands; work reach 40 steps.

## Stage 3 (chapter 4, "Not alone"), branch `lights/3-rules`

**Done** (122 tests in `src/empire/lights/`): `Stage 3: the rules' first cut` (the interface, stubs); then the
rules (`towns.ts`, `raids.ts`, in `empire.ts`), tests named `an idle game is never attacked` and `an assault
under way plays out` (`raids.test.ts`), and the simulator through chapter 4.

**What the other owners call**
- Shell: after `createEmpire`, `setTowns(plan.towns)` (not saved; standing, met and the trader's clock are,
  by id). On any input, `touched(play)`: raids set out only in a game touched in the last 120 s of play.
- Towns: `meet(id)` when the boat or the light first reaches a town; `towns()` for banners (`stance`) and the
  trader's `visitDue`; events `trader { town, deals }` (she lands: moor her) and `traderLeft`. Her trader is the
  first town of `setTowns`'s list. For a load, `deal` answers a `Gathering` (crates from the producer to the
  shore): report `carried(id, i)`; the gold and `traded` come at the last crate (or 90 s on, if never reported).
- Interface: `traderHere()` (her deals and seconds until she leaves), `deal(town, index)` from her card
  (`{ ok: false, why: 'gold' | 'done' | 'gone' | 'nothing' }`; `fish: true` means the load is the next fishing
  job's catch, paid when the player fishes while she is here); `gift(id, gold)` (answers standing gained);
  `powers()`, `buyPower`, `usePower`; `mendPrice(squares)`, `payMend(squares, 'blocks' | 'gold')`; `raidDue`,
  `raiding`; the Cannon is on the tray from chapter 4; chapter 4's goal, then chapter 5's line.
- Defence: event `raid { id, ships, raiders, from, warned, landsIn }` when the sails leave the mist;
  `raidOver(id, { repelled, burnt, stolen })` once when it ends (`stolen`: whether raiders reached the
  treasury; the rules take the gold). Burn with `setRuin` edits and let the shell call `see()`: a burnt house
  houses nobody (its people wait, not leave), a ruined producer earns nothing, the player's ruins weigh on
  safety; mended (`payMend`, then the repairs, then `see()`), they come back whole. A raid not reported within
  5 minutes of play is closed with nothing lost (a raid left by a closed page). The first raid's loss: 40 gold
  at most.

**Calls I took (the contract left them, or I found it wrong)**
- **A deal adds +4 standing, not +8**: at +8 a town turned friendly after two calls; +4 makes it three, as asked.
- **The first raid comes 10 minutes of play after the first deal, not 90 s**: at 90 s chapter 4 ended 4.6
  minutes after chapter 3, before a second call or a friend to warn. At 10 minutes three calls come first, the
  town turns friendly (the route pays, the raid is warned: sails 60 s out) and the cannon is affordable.
- **Her blocks are priced at half the first bought block's price** (27 gold a block), not 60% of the player's
  `blockPrice`: that price climbs with every block bought, and a lot of 20 cost 1,890 gold at chapter 4.
- `raidOver`'s `stolen` is whether raiders reached the treasury (the rules own the sum); it answers the loss
  `{ stolen, burnt, seenOff }`, and null for a second report.
- Added: `traderHere()`, `raiding`, the raid event's `landsIn`. `deal` answers `{ ok, gathering, fish }`.
- A route's coin rises at the player's pier, else the first producer, else the first house.
- Safety counts only the player's own ruins (a find's old ruin is not the town's).

**Pacing, chapter 4** (20 seeds each; minutes of play, min / median / max; the model has no cannon, so its
first raid burns its first house and it mends)

| Player | Chapter 4 begins | Trader first lands | First deal | First raid | Chapter 4 done | Done after chapter 3 |
|---|---|---|---|---|---|---|
| sittings | 13.9 / 13.9 / 13.9 | 14.7 / 14.7 / 14.7 | 14.7 / 14.7 / 14.7 | 24.7 / 24.7 / 24.7 | 27.3 / 27.3 / 27.3 | 13.3 / 13.3 / 13.3 |
| daily | 20.5 / 20.5 / 23.6 | 21.3 / 21.3 / 24.4 | 21.6 / 21.6 / 24.7 | 31.6 / 31.6 / 34.7 | 34.1 / 34.1 / 37.3 | 13.6 / 13.7 / 13.7 |
| always | 20.5 / 20.5 / 23.6 | 21.3 / 21.3 / 24.4 | 21.6 / 21.6 / 24.7 | 31.6 / 31.6 / 34.7 | 34.4 / 34.4 / 37.5 | 13.9 / 13.9 / 13.9 |

Never stuck on every run. A run (seed 3): the trader lands 45 s after the beacon and her load (apples) is
sold at once; her blocks are bought on the second and third calls; the town turns friendly at the third
(route: rate 1.30 → 2.05 /s); the raid (2 raiders, warned) burns a house and takes 7 gold; mended for 2
blocks; chapter 4 done. When the first raid sets safety counting, happiness falls (no walls or cannon): the
rate drops by about a fifth, which is the cannon's argument.

**Numbers** (tuning.ts): standing from 30, neutral 25, friendly 50, met +5, a deal +4, gifts 1 per 25 gold up to
10 a town day. Trader: first call 45 s, waits 120 s, every 240 s; blocks 10–20 at 27 gold each; a load 180 s of
the producer's gold (×1.25 for what they want), at least 30; a hand-caught load 40. Route 0.5 gold/s.
Raids: first 600 s after the first deal, then 720 s after each; touched within 120 s; 60 s warning (25
unwarned); a raider per 8 people (2–12), a longship per 4 (1–3), the first 3 raiders in one; 10% of the
treasury, 150 at most, the first 40 at most; closed unreported after 300 s. Mend: a block per 3 squares, or
80% of those blocks' price. Cannon 250 gold, ×1.25 each. Powers: lightning 60, bomb 400, the Big One 5,000,
×1.15 each bought.

---

# Stage 2 running note (kept)

## Stage 2 (chapter 3, "Into the mist"), branch `lights/2-rules`

**Done** (97 tests in `src/empire/lights/`):
1. `Stage 2: the rules' first cut`: the boat, the finds, the Lighthouse, chapter 3's goal and the chapter into 4.
2. A lost light (Review Focus 2, `lostlight.test.ts`): a burnt Lighthouse's land sleeps; its homes, people and
   producers leave the counts (no gold, no boats to a dark shore) and come back whole when it is mended, through
   a save too. People leave only when their homes are gone, never because of mist.
3. The simulator plays on through chapter 3; tuned.
4. A mended ruin's buildings become the player's and pay their discovery prize.

**For the other owners**
- After `createEmpire`, the shell calls `setFinds(plan.finds)` (the finds are not saved: the world gives them
  back) and adds `empire.lights()` (relit beacons, saved) to its great lights; on the `relit` event it adds the
  light it carries. A Lighthouse built is the Light owner's `lightsOf` as before.
- Voyage: `found(id)` when a find is first seen; `relight(id)` when the boat lands at a seen dead beacon (needs
  the boat repaired and `beaconPrice` gold; null otherwise, nothing spent); `boat.repaired` gates the helm.
- Finds: `salvage(id)` from a wreck's, the timber's or a fragment's card (seen first; pays once: `blocks` and
  `earned` events at the find's column, y 0); `mend(id)` on a ruin whose column is clear, then apply the
  `repair` edits to its blocks; the next `see` pays the discovery of each kind not yet found (within
  `MEND_NEAR` 6 columns of the find).

**Interface additions** (in `lights-api.ts`): `Find`, `FindKind`; `boat: { repaired, cost }`, `beaconPrice`,
`lights()`, `finds()`; `repairBoat()`, `setFinds()`, `found()`, `salvage()`, `relight()`, `mend()`; events
`found { id, kind, x, z }` and `relit { id, light }`. Chapter 3's goal "Repair the boat and relight a dead
beacon" (2 parts); chapter 4's line "Trade with a survivor town, and see off a raid or mend after it" (0 of 2,
nothing of chapter 4 behind it).

**Pacing, chapter 3** (20 seeds each, minutes of play, min / median / max; flag at 7.6 / 7.6 / 8.6)

| Player | Boat repaired | Wreck salvaged | Beacon relit | A Lighthouse affordable |
|---|---|---|---|---|
| sittings (3 × 10 min a day) | 10.0 / 10.0 / 10.0 | 12.1 / 12.1 / 12.1 | 13.9 / 13.9 / 13.9 | 13.9 / 13.9 / 13.9 |
| daily (30 min a day) | 12.5 / 12.5 / 14.6 | 14.5 / 14.5 / 16.6 | 20.5 / 20.5 / 23.6 | 24.1 / 24.3 / 27.2 |
| always | 12.5 / 12.5 / 14.6 | 14.5 / 14.5 / 16.6 | 20.5 / 20.5 / 23.6 | 24.1 / 24.3 / 27.2 |

The sittings player's first break comes at 10 minutes, and its away gold (2 hours of a flagged town) pays for
the beacon and the Lighthouse at once: coming back is rewarded, as the design wants. Never stuck on every run.
The model sails 60 s to the wreck, dives 40 s, sails 90 s to the beacon and lands 20 s (a skiff at about 2 s
a column, finds 30 to 60 columns out); it waits at home fishing until the gold will be there on arrival
(about three minutes, the one slack stretch). It does not grow the town after the flag: a player who does
earns faster and gets there sooner.

**Numbers** (tuning.ts): boat repair 20 blocks; a beacon 900 gold, ×1.5 for each after; the Lighthouse 450,
×1.8 each; salvage: a wreck 10 blocks and 80 gold, the good timber 12 blocks, a chart fragment 40 gold; a
mended ruin counts within 6 columns.

---

# Stage 1 running note (kept)

**Done** (branch `lights/1-rules`, all eight units and the orchestrator's two changes, 83 tests in
`src/empire/lights/`):
1. the first cut (`Stage 1: the rules' first cut`): `src/empire/lights-api.ts`, `createEmpire`;
2. every producer of design 7.2 from the town's real plans; chains by walking distance; ripe bonuses; barns;
3. discovery prizes and three suggestions;
4. settlers by boat, the five wants, the happiness multiplier, the lowest want;
5. chapters 1 and 2: goals, progress, the tray, the `chapter` event;
6. away earnings (2 h, a town hall +2, each warehouse +1, to 8);
7. felling and fishing with their taper; blocks and specials bought at rising prices;
8. the simulator (`sim.ts`) on 20 seeds × three players; budgets measured.
9. (orchestrator, 2026-12-09) no waiting for settlers: the first boat 15 s after homes stand empty, then one
   every 50 s with as many as there is room for, up to 4; retuned to a flag at 7.6 to 8.6 minutes with no
   stretch of waiting; merged `lights/main` (the cove world) and checked there is room to build there.

**Next** (not started): the sawpit and quarry (Stage 4); trade per ship calling.

**Numbers**: `see()` 0.94 ms (median) on a 2,279-block town (budget 3); `tick()` 0.0005 ms (budget 0.05).

**Room at the landing** (`room.test.ts`, 10 seeds of the merged world): the fire lights 250 to 274 columns of
land; the model's town (10 by 12 columns, built in the order the model builds it, each house lighting 5 more)
fits there, but only 2 to 23 ways out of 1,764 placements tried: a squared-off town has little slack inside a
reach-10 cove. A player who lays out a long straight street at once will find its end in the mist until the
houses along it are up. FIRE_REACH 10 does not starve the first ten minutes: the opening needs about 60
columns and ten houses' worth (250+) is lit; it only rewards building outward house by house.

## For the other owners

- `import { createEmpire, type Empire } from '@/empire/lights-api'`.
- The shell calls `see(world, shape, dressing, mask)` after **every** edit (and again when the dressing lands),
  before the next `allows`: spending is read from the world, so `allows` has no side effects (a ghost may
  ask it on every pointer move). Undo and redo should be asked through `allows` too.
- `tick(now, play)`: `play` is seconds of play; only its differences count (it may restart at 0 each
  session). The first tick after `createEmpire` only anchors it. A clock jump the play did not cover, of a
  minute or more (a hidden tab, a closed game), is time away: the `away` event comes on the first tick after
  the town has been seen.
- The Town: `links()` are the chains at work (from, to, both cells, the good, the walk's share, its gold
  rate): draw the carts along exactly these. `gather(key, 'tap' | 'job')` returns the stops; report each
  with `carried(id, i)`; the pay comes at the last (or after 90 s of play if never reported). A barn's
  gathering is paid at once (`earned` at the barn), no stops to walk. `night` drives chapter 1's dark.
- The Interface: `goal.line` is English made with `phrase()`; show it through `say()`. `specials()` lists the
  tray's pieces with the next one's price and how many are held.
- Jobs: `jobPaid('fishing' | 'felling', quality 0–1, at)`.

## The interface as settled: changes from the contract's sketch

- `night` added (0 until the first house, rising to 1 through the first night, 1 after).
- `boatDue` added: seconds of play until the next settlers' boat lands, or null (the town may show its sail).
- `links()` and the `ChainLink` type added (what the town shows carried).
- `ProducerKind` names the producers (the sketch had `kind: string`).
- `specials()` entries carry `held`. A piece not yet for sale this chapter is listed only while one is held
  (the home flag); `buySpecial` refuses it.
- `allows` answers the longest affordable prefix of the edits (a dragged fence stops where the blocks end);
  it refuses only when not even the first costly edit can be paid.
- `setRaided()` added: safety counts from the first raid (for Stage 3).
- `see(…, mask: LightMask | null)`: null means everything is clear (tests, a world without mist).
- Names otherwise as sketched.

## Pacing table (20 seeds each; minutes of play, min / median / max)

| Player | Chapter 2 begins | Flag raised | Longest wait (s) | People | Rate at the flag (/s) | An hour away vs 5 min active (gold) |
|---|---|---|---|---|---|---|
| sittings (3 × 10 min a day) | 1.5 / 1.5 / 1.5 | 7.6 / 7.6 / 8.6 | 0 | 12 | 1.30 | 4697 vs 578 |
| daily (30 min a day) | 1.5 / 1.5 / 1.5 | 7.6 / 7.6 / 8.6 | 0 | 12 | 1.30 | 4697 vs 578 |
| always | 1.5 / 1.5 / 1.5 | 7.6 / 7.6 / 8.6 | 0 | 12 | 1.30 | 4697 vs 578 |

"Longest wait": seconds in a row with only time to pass (everything affordable built, the next piece not on
the tray) and no boat on its way (asserted ≤ 30). The town asks always had a suggestion makeable with the
blocks held (asserted). The model now builds the first step it can afford, at 3 s a piece (1.5 was a
machine's pace), and buys what blocks it can while felling for the rest. A run (seed 3): house at once;
the street; the orchard and a small house by 1.3 min; the night ends at 1.5 and the flag goes up; the stall at
2.6; then felling and buying a block at a time, the 8-block houses at 5.3 and 7.9; the last boat at 8.6. The
three players still land together: the opening fits in the first sitting.

## Every number (tuning.ts)

Wreck 6 blocks (design 8; see below); happiness starts 50; fences and walls 3 squares a block. Specials (price,
×dearer each, from chapter): stall 50 ×1.25 ch2; fountain 60 ×1.25 ch2; windmill 90 ×1.3 ch2; lighthouse 600
×1.8 ch3; cannon 200 ×1.2 ch4; flag 1500 ×1.5 ch5; monument 2500 ×1.4 ch5. Discovery: blocks = half the blocks
the recipe takes, 2 to 12; gold 4 a block. Blocks bought: 55 gold the first, ×1.1 each. Rates (gold/s): stall
0.3, shop 0.36, inn 0.48, bakery 0.36, pier 0.18, windmill 0.18, wheat field 0.09, orchard 0.15, paddock
0.15, herb garden 0.12, hives 0.12, barn 0.06, smithy 0.12, watermill 0.18, greenhouse 0.12, bandstand 0.06,
theatre 0.12, quay 0.36, port 0.72. Chains: grain 1, flour 1.5, loaves 4, fish 2, apples/wool/herbs/honey 1.5,
ship goods 3 units; a unit 0.06 gold/s; full within 12 steps, nothing at 40; a source feeds its 3 nearest.
Ripe: every 60 s staffed, worth 30 s of its rate (at least 5), golden ×1.5, by a job ×1.5; a barn within 12
columns gathers; unreported gatherings paid after 90 s. Workers: one per 3 people (rounded up). Coins: at
least 4 s of a rate, rounded up to 1, 2, 5, 10… Boats: the first 15 s after homes stand empty, then every
50 s ÷ the happiness factor, as many as there is room for up to 4; the first 12 whatever the mood, then at
40+. Wants from 6 / 12 / 20 / 30 people; green within 6 columns of a house, 8 per 20 people; 10 wall squares
a guard. First night 90 s. Fishing 5 × (0.5 + quality) gold; felling 1 × (0.5 + quality) blocks rounded, at
least 1; 5 full goes a 600-s town day, then ×0.6 each. Away 2 h, town hall +2, warehouse +1 each, max 8;
under 60 s is a pause. A tick counts at most 5 s.

## Design points found contradictory, and how they are settled

- **The wreck's 8 blocks** (design 7.1) against a 7-to-10-minute opening: 6 (the orchestrator allowed it).
- **Discovery "by its size"**: size is the blocks the recipe takes, not its pieces: counting trees and paths
  made a street of trees a mint of blocks.

- **Chapter 2's flag vs. Flag joining the tray in chapter 5.** The flag of chapter 2 is the home flag: one is
  given when chapter 2 begins. Bought flags (second towns) come in chapter 5.
- **"One worker per three people"** with two people would staff nothing: workers = ceil(people ÷ 3), so the
  first settler staffs the first stall.
- **Lighthouse and Windmill are pieces that stack**: the base piece costs one held special; a storey on its own
  kind costs a block.
- **"Erasing a ruin gives nothing"** against stock read from the world: the cost of a player's piece seen as a
  ruin and then erased is written off. Pieces in the world when the empire first saw it (`seq` below that
  world's `nextSeq`) are free and give nothing; that also keeps Stage 0's free-built towns whole.
- **Food from 6 people with no food yet**: a staffed stall or inn counts as one kind of food by itself (the
  market's own), each good carried to a stall, inn or shop one more. Without that, the first six settlers
  would make every town miserable before a stall could be bought.
- **Happiness "sets how fast people arrive"** and "past twelve only at 40": both kept; the boat interval is
  divided by the same factor that multiplies the producers.
- **"The rate is worked out from the plan by rule" vs. chain rules' own reach** (the bread chain sells within
  22 steps): the gold rule finds its own links by walking up to 40 steps, and gives them to the town through
  `links()` so the carts shown are the links paid.
- **The bakery**: a shop that bakes (by its sign, a baker, or the bread chain's post) is a `bakery` producer at
  a shop's rate; it sells what reaches it like a shop. The almanac's lone Shop is therefore a bakery.
- **Weaver** (design 7.2) has no building yet: wool goes to shops and inns.
- **Sawpit and quarry** are not recognised buildings yet (Stage 4): no producer of blocks yet.
- **Discoveries only of the player's own**: survivor towns and ruins in the world are never the player's
  discoveries (Stage 2 decides "each kind mended counts as discovered").
