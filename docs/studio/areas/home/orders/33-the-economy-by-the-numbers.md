# Home 33: the economy by the numbers (the first two hours)
Derek approved this, 2026-12-24: "yes i like this progression scaling … yes 8 hours is good. i do like this 2 hour progression". Read `docs/studio/economy/README.md` and run `docs/studio/economy/model.py` first: its STAGES table is the target.
**The loop**: sail, gold, workshops, Blocks, a bigger ship, richer water. The town makes Blocks, guards the gold, earns a little. Early the town's gold is fine; the sea's soon outpaces it. No ranks, no new resources, no hidden bonus: do not add a system. If a number needs one, stop and say so.
1. **One table.** What everything at sea pays (places, wrecks, foes, monsters, towers, wonders, races, treasure, fish) in one file by stage, read by the rules that pay it. Today they are spread through `src/life/lights/**` and are 20 to 900 gold; the Colossus pays 360. Set them so an ordinary trip brings about 350 (first boat, 4 min), 1,500 (cog, 6), 4,500 (frigate fleet, 8), 12,000 (galleon fleet, 10), 30,000 (ironclads, 12). A great wonder pays once about one and a half to two trips of its stage. What a foe pays goes by how hard it is, not by how strong she is.
2. **The town's gold**: about 0.7 a second as she first sails, 1 with a cog, 1.5 with the frigate, 2.2, then 3 at most by the end (today 8 to 11). Flatten by what further buildings of a kind add and by the big ones, not by cutting the first stall and orchard. What a building says is what it pays.
3. **Prices**: cog 600 + 25 Blocks; frigate and second cog 4,500 + 110 together; galleon and second frigate 20,000 + 400; ironclad 80,000 + 1,200. Every ship costs Blocks now. Everything else to match: about a third more again of each stage's spending goes to gear, fittings, defences, harbour works. The other boats and the Shop's items fall at the stage they help in. Mending stays cheap.
4. **Workshops are bought with gold** and are the thing to rush home for: each further Block a minute dearer (the model: 100, then 17% more each). Buying Blocks for gold stays a rescue, never the best way.
5. **Idle.** No input for 3 minutes with the game open: gold and Blocks at a quarter, back at the first touch, said on the counts ("resting"). Closed: no more than 20 minutes' worth in all, as now, at that quarter; the same for Blocks. No attack begins while she is idle.
6. **Guide and Missions**: always one next goal in sight with what is missing ("Cog: 240 more gold, 6 Blocks").
**Prove it**: a test that plays the real rules at the model's trips: cog about 16 min after first sailing, frigate about 47, galleon about 2.1 h (each within a fifth); without workshops, without sailing, the times get as much worse as the model says; no loop that mints gold (trade, sell a ship, the market, races again and again). Then tables of before and after. Stages past the galleon: priced by the table, not tuned.
**Old saves**: nothing taken away; gold, buildings and ships as they are. The Free game unchanged (digest).
**Beside you**: Home 32 (first boat, its cannon, selling ships at half), Home 31 (menus), Fighting 32 (foes' reach), Fighting 33 (wonder items), Fighting 34 (raids: theft, how often, attack loot), Sea 44 (races; take their prizes into your table last). Keep edits in their files to the pay numbers.

## Result (branch `yaoderek/economy-by-the-numbers`)
**The first two hours, minutes after she first sails** (each within a fifth of the model, held by `economy.test.ts`):

| | Cog | Frigate and second cog | Galleon and second frigate |
|---|---|---|---|
| The model | 16 min | 47 min | 2.1 h |
| Her town, yard and works played on the real rules (trips' gold granted by the table) | 14 min | 44 min | 2.07 h |
| The rules' numbers in the model's play, the first sail as Sea 46 and Home 36 make it | 18 min | 49 min | 2.2 h |
| Sails 35%: the model's, the rules' | 23, 23 min | 75, 75 min | 3.2, 3.2 h |
| Never builds works: the model's, the rules' | 20, 20 min | 1.8, 1.8 h | 7.3, 7.2 h |
| Never sails: the model's, the rules' | 33, 30 min | 2.3, 2.3 h | 9.1, 9.3 h |

The trips themselves are added up from the table, not sailed by hand: whether an ordinary trip really takes 4, 6 and 8 minutes and meets that much is for Derek's play to say. The shipwrecked sailors' 100 gold is in the table (`PAY.sailors`) for Sea 46 to read.

| Stage | Town, gold a second | Model | A trip | Model | Ships: gold, Blocks | The rest: gold, Blocks | Model |
|---|---|---|---|---|---|---|---|
| First boat | 0.72 (0.30 before the field and mill) | 0.67 | 355 | 350 | 600, 25 | 165, 15 | 200, 15 |
| Cog | 0.98 | 1.00 | 1,510 | 1,500 | 4,500, 110 | 1,500, 68 | 1,500, 70 |
| Frigate fleet | 1.45 | 1.50 | 4,520 | 4,500 | 20,000, 400 | 7,903, 240 | 8,000, 250 |
| Galleon fleet | 2.11 | 2.17 | 11,410 | 12,000 | 80,000, 1,200 | 31,000, 680 | 30,000, 700 |
| Ironclads | 2.75 | 3.00 | 32,270 | 30,000 | – | – | – |

**What she plays now.** What the sea pays is one file, `src/empire/lights/sea/pay.ts`, by the water she is in (how far from her fire). Tables: `src/empire/lights/home/economy.test.ts` with `LC_ECONOMY=<file>`.

| Pays | Before | Now |
|---|---|---|
| A Red Sails brig, Grey frigate, ship of the line sunk | 120, 240, 600 | 700, 1,500, 3,750 |
| Red Sails pair, both sunk (with their chest) | 390 | 2,300 |
| A tower's stores: near, far, Grey Court | 60 each | 200, 900, 1,900 |
| Kraken, by water | 120 | 180, 540, 1,500, 3,900, 9,000 |
| Colossus, Drowned Cathedral, Floating Isles | 360, 420, 420 | 21,000, 7,200, 18,000 |
| Iron City, stores and treasury | 7,860 | 48,500 |
| A second Stall; a Theatre; a Port (gold a second) | 0.24; 0.40; 0.40 | 0.07; 0.22; 0.22 |

| Costs, gold + Blocks | Before | Now |
|---|---|---|
| Skiff | 150 | 150 + 5 |
| Cog | 400 | 600 + 25 |
| Pathfinder | 1,800 | 2,200 + 60 |
| Frigate | 2,400 | 3,900 + 85 |
| Galleon | 5,000 | 16,100 + 315 |
| Ironclad | 12,000 + 150 | 80,000 + 1,200 |

- **Ships' prices are two numbers** (`SHIPS[kind].unlock` and `.build`, about three quarters and one quarter; the cog and skiff come unlocked), and she pays both till Home 37 sells them apart. For Home 37: a second frigate then costs 1,000 and not 3,900, so the galleon must take up those 2,900 for the stage to stay at 20,000.
- **Works**: each further Block a minute 17% dearer from 100 gold; levels cost gold alone; no falling share.
- **At rest**: a quarter after three minutes, “resting” by the gold; back at the first touch, a moved mouse too. Closed: a quarter of 20 minutes at most. No raid, route raider or thing of the sea's deck begins meanwhile.
- **Missions** always has the next ship and what is missing; a click opens the yard's card. (A line whose words change with every coin was made anew each time and lost real clicks; now written in place.)
- **Scenes**: `next-ship`, `resting`.

**To know**
- An old save keeps its gold, Blocks, buildings, ships and levels, but its town earns by the new rates, far less a second than before. Home 18's promise to older towns (`works.kept`) no longer pays: it was a hidden bonus, and it alone kept them over 3 a second.
- The Iron waters (after the ironclad) are priced, not tuned: too little there pays once.
- 17% more each is steep past the plan's 20 Blocks a minute: a Factory (12 more) costs 2,240 as her first works, about 21,600 when she makes 14, about 55,000 at 20.
- Selling Blocks, repairs, Automend, the fist and chart prices are as they were.
- Home 18's own model (`home/middle.ts`, used by nothing but its test) is gone; `economy.test.ts` takes its place.
