# The economy: the numbers put to Derek (approved by Derek 2026-12-24)
Derek: the town's gold is fine early, "but it should soon be outpaced by the bounty from exploration and prices should raise"; raids "a real threat. between 20-30% of your gold".
The loop: sail, gold, workshops, Blocks, a bigger ship, richer water. The town makes Blocks, guards the gold, and earns a little. No new resources, ranks or hidden bonuses.
`model.py` holds every number (STAGES) and prints this:
```
                                                  Cog  Frigate   Galleon   Ironclad  the last
plan (4, 0, 4, 4, 6)
sails 60%, builds, defends                     16 min    47 min     2.1 h     4.9 h     8.3 h | works 18 | lost to raids 44896 | sea share 52% 71% 79% 85% 89%
sails 35%                                      23 min     1.2 h     3.2 h     7.5 h    13.2 h | works 18 | lost to raids 74187 | sea share 43% 59% 68% 76% 83%
sails 60%, never builds works                  20 min     1.8 h     7.2 h    23.1 h    53.9 h | works 0 | lost to raids 2366822 | sea share 57% 69% 79% 84% 89%
no defences: 85% of raids get through          16 min    57 min     2.5 h     7.2 h    15.9 h | works 18 | lost to raids 628082 | sea share 52% 71% 79% 85% 89%
no defences, raids every 10 min                16 min    57 min     never     never     never | works 8 | lost to raids 1395251 | sea share 52% 71%
defended, raids every 10 min                   16 min    52 min     2.4 h     5.8 h    10.5 h | works 18 | lost to raids 198490 | sea share 52% 68% 79% 85% 89%
never sails, best building                     26 min     2.4 h     9.1 h     never     never | works 13 | lost to raids 301177 | sea share 0% 0% 0%
Cog                            luck: 1 in 10 by 14 min, half by 16 min, 9 in 10 by 20 min
Frigate and a second cog       luck: 1 in 10 by 45 min, half by 50 min, 9 in 10 by 58 min
Galleon and a second frigate   luck: 1 in 10 by 1.9 h, half by 2.1 h, 9 in 10 by 2.5 h
Ironclad                       luck: 1 in 10 by 4.4 h, half by 4.9 h, 9 in 10 by 5.7 h
the last voyage                luck: 1 in 10 by 7.5 h, half by 8.4 h, 9 in 10 by 9.8 h
```
Not in it: the first minutes ashore, how well a player fights, time away, one-off prizes from wonders. It is a model, not a playtest.
Home 31 and 32, Fighting 32 and Sea 44 change no prices; Home 33 builds it.

## Unlock once, then build (Home 37)
The first ship of a stage costs what the model says, about three quarters to unlock and a quarter to build; every further one only the build. `model.py` prints the same as before: a stage's sum did not change.

| Ship | Unlock, gold | Build, gold | Build, Blocks | Stage |
|---|---|---|---|---|
| Skiff | - | 150 | 5 | |
| Cog | - | 600 | 25 | 600 |
| Frigate | 2,900 | 1,000 | 85 | 3,900 + a second cog 600 = 4,500 / 110 |
| Galleon | 14,250 | 4,750 | 315 | 19,000 + a second frigate 1,000 = 20,000 / 400 |
| Ironclad | 60,000 | 20,000 | 1,200 | 80,000 / 1,200 |

The galleon was 16,100 while a second frigate cost its whole 3,900; now that costs 1,000, so the galleon took up the difference. The light boats stand between them, from the fishing smack (300 + 100) to the submersible (30,000 + 10,000).

## Enough gold (Home 38, 2026-12-25)
Derek: "there's just not enough gold now. The prices are good". Prices, Blocks and raids stay; what the town pays is no longer kept at 1 to 3 a second. Counted on seed 7 from the rules: ordinary places pay 350, 1,050 and 2,440 gold in the first three waters, once in all, and nothing further out; the towers, the Court's ships and the Iron Fleet's pay once too; and of a galleon's ten minutes, seven and a half are the way out and home.

| Stage | A trip was to bring | It brings: again and again + once | Town was, gold/s | Part 1: reach | with new earners | with idle ships |
|---|---|---|---|---|---|---|
| First boat | 350 | 115 + 120 | 0.7 | 0.7 | 0.8 | 0.8 |
| Cog | 1,500 | 406 + 500 | 1.0 | 1.6 | 2.1 | 2.4 |
| Frigate fleet | 4,500 | 1,816 + 1,400 | 1.5 | 3.5 | 4.8 | 5.3 |
| Galleon fleet | 12,000 | 3,095 + 2,850 | 2.1 | 6.8 | 9.8 | 11.1 |
| Ironclads | 30,000 | 6,663 + 3,500 | 2.8 | 11.6 | 18.9 | 21.5 |

| She sails 60% and builds | Cog | Frigate | Galleon | Ironclad | Last voyage |
|---|---|---|---|---|---|
| The approved table | 16 min | 47 min | 2.1 h | 4.9 h | 8.3 h |
| As it really was | 20 min | 1.1 h | 2.9 h | 13.4 h | never |
| Part 1 | 20 min | 57 min | 2.2 h | 5.6 h | 11.3 h |
| Parts 1 to 3 (earners, ships) | 18 min | 49 min | 1.8 h | 4.1 h | 7.2 h |
| All four parts | 14 min | 39 min | 1.6 h | 3.5 h | 6.2 h |
| All four, she sails 35% | 14 min | 49 min | 2.0 h | 4.4 h | 7.8 h |

The aim (the director, 2026-12-25): the sea stays the larger earner, home (town, new earners, trading ships) 35 to 45% of all gold; the
ironclad at 4 to 5 h, the last voyage at 7 to 8. Home's share in the model by stage: 42, 47, 45, 51, 56%. Trips that brought the whole
approved table beside such a home would end it at about 5.5 h, so what comes back again on a trip is 100, 100, 85, 65, 55% of the table
(`AGAIN_SHARE`), and what pays once is on top. Minutes of income to the next thing worth buying: was 2, 3, 6, 16, 32 by stage; now 1, 2, 3, 6, 10.
**The rule** (`REACH_PAYS`): every building pays a fifth of its first pay more for each town that joined her and each lighthouse lit.
**New earners** (`home/tuning.ts` RATE; prices in `shared/tuning.ts`), each paid back in 12 to 15 minutes at the reach she has when it opens:
Fish market 120 gold, 0.14/s (with a pier); Counting house 200, 0.16 (first ship); Glassworks 480, 0.25 (frigate); Great exchange 1,000, 0.4
(galleon); Mint 2,700, 0.8 (ironclad). A second and a third of a kind pay less, never nothing. The planner of the model wastes no minute and so is ahead of
the aim (ironclad 3.5 h); a player who sails a third of the time meets it (4.4 h, 7.8 h). The earners were made big enough to be noticed, on purpose.
**Trading ships** (`ROUTE`): a cog 0.28 to 0.56 gold/s by distance; a pathfinder 1.25 times that, a frigate 1.75, a galleon 6, an ironclad 12.
One end is a harbour of her own, two routes a harbour, one more with each great market.
Guesses in it: she wins half the fights the sea deals; a catch every four minutes; how many towns and lights she has by each stage (0, 3, 7, 11, 16).

## A town that works together (Home 39, 2026-12-25)
Derek: "the number of buildings connected by a road to a specific building should boost its gold production"; a larger field or orchard "should scale". Two rules, both in `home/tuning.ts`; no price and no building's own pay moved.

**Roads bring customers** (`STEP`, `SERVES`; found by `home/roads.ts`). Each house joined by road to a building that sells adds 5% of its own pay, up to as many as it serves: stall, smithy 4; bakery, shop, bandstand 6; inn 8; Fish market 10; theatre, Glassworks 12; Counting house 16; Great exchange 24; Mint 32. One house counts for every building on its road. A house that is itself a shop is no customer. No road: as before.

**Bigger pays more** (`SIZE`): its pay times its size over the smallest that counts, no ceiling. Fields and herb gardens by squares (4), orchards by trees (4), paddocks by lengths of fence (10: the ground in one is free), barns (6 blocks), theatres (24), docks by their Docks. The larger of a kind is paid in full, a further one less, so one field split in two never pays more.
Field squares cost a Block for each 4 up to 16, for each 2 up to 64, then one each: a bigger field is back in about ten minutes. What was laid before is hers and free.

| Town, gold a minute (no ships) | Careless | Some roads | Planned | Planned to careless |
|---|---|---|---|---|
| First boat | 49 | 52 | 62 | ×1.27 |
| Cog | 123 | 149 | 187 | ×1.52 |
| Frigate fleet | 288 | 359 | 476 | ×1.65 |
| Galleon fleet | 589 | 762 | 1,047 | ×1.78 |
| Ironclads | 1,134 | 1,502 | 2,205 | ×1.94 |

| She sails 60% | Cog | Frigate | Galleon | Ironclad | Last voyage | Home's share by stage |
|---|---|---|---|---|---|---|
| Careless | 14 min | 39 min | 1.6 h | 3.5 h | 6.2 h | 42, 47, 45, 51, 56% |
| Some roads | 14 min | 41 min | 1.5 h | 3.3 h | 5.6 h | 44, 53, 56, 58, 63% |
| Planned | 15 min | 45 min | 1.5 h | 3.0 h | 5.7 h | 50, 61, 60, 64, 71% |

Home is over the 60% aimed at late in a planned town; the director let it stand (2026-12-25): what a town pays grows with her reach, so she still has to sail.
**The lever, if the late game runs too fast:** what the late earners pay (`RATE.exchange` 0.4 and `RATE.mint` 0.8, then `glassworks` 0.25), since by then most of a town's gold is theirs. A step of 4% or lower ceilings hardly change anything.

## New area discovered (Sea 49, 2026-12-26)
Derek: gold is annoying to get. The chart lies in 45 named areas (`src/world/big/areas.ts`); sailing into one pays once, by its water, whatever ship she comes in (the director: one rule, no cap by ship; what guards far water is the danger there), and makes every building that sells pay a tenth more (`AREA` in `sea/pay.ts`, `REACH_PAYS.area`). Prices, Blocks and raids stay. `python3 docs/studio/economy/model.py` prints this at its end.

| Water | Home's | 2nd | 3rd | 4th | 5th |
|---|---|---|---|---|---|
| An area pays | 500 | 1,200 | 2,000 | 3,500 | 6,000 |

All of them together: 122,800. **Gold on the water** (`AFLOAT`: 20, 30, 40, 80, 150 a thing, by its water; `src/life/lights/sea/afloat`) lies thick enough that one who bends a little for it takes 2.9 a minute, counted over 2,000 straight stretches of the real chart; it took the place of the rafts that washed in and the driftwood log. The first five minutes at sea bring 528 beside the first area's 500 (294 before).

| She sails 60%, "some roads" | Cog | Frigate | Galleon | Ironclad | Last voyage | Home's share |
|---|---|---|---|---|---|---|
| Before | 14 min | 36 min | 1.4 h | 3.1 h | 5.5 h | 44, 48, 55, 57, 63% |
| With areas and gold on the water | 10 min | 30 min | 1.2 h | 2.6 h | 4.2 h | 28, 47, 41, 51, 64% |
| The same, planned town | 11 min | 32 min | 1.1 h | 2.2 h | 4.0 h | up to 68% |
| The same, she sails 35% | 13 min | 33 min | 1.3 h | 3.0 h | 4.9 h (6.6 h before) | up to 71% |

**One early dash** through far water in the first boat (the best route, nothing stopping her: 54,500 gold in ten minutes, 78,000 in fifteen): frigate to galleon still takes about 30 minutes (41 without it), the galleon stands at 58 min to 1.2 h. Blocks hold that stretch, not gold, so a lower ladder hardly moves it and the ladder stands. Such a dash does bring the ironclad to 2.0 to 2.2 h.

**Outside the aim:** the last voyage comes at 4 to 5 h, not over 5. At half the ladder it is 4.2 to 4.4 h, and lower late earners (`RATE.exchange` 0.5, `RATE.mint` 0.4) move it by minutes: more gold buys workshops sooner, and Blocks were what the late game waited for. Only prices or Blocks would bring it back. The model's planner wastes no minute; a player is slower.

## Wrecks that give things (Sea 50, 2026-12-27)
A wreck pays no gold or Blocks: it gives a piece from the Shop, two rockets, a map, or a find the Shop never sells. Taken as half of what she would have bought: Cog 11 min, frigate 32 min, galleon 1.1 h, ironclad 2.6 h, the last voyage 4.1 h (4.2 h before). At 35% sailing 4.8 h (4.9 h).

## The first mend (Home 41, 2026-12-27)
The beached boat costs 25 gold, not 50 (`BOAT_REPAIR`): at 17 gold a minute from the first stall that is a minute and a half, not three, with nothing else to do before she has once been at sea. It is spent once, before the first stage of the model, so no time in the tables moves by more than that minute and a half. A game half way there finds it cheaper.

## A cargo worth the trip (Home 42, 2026-12-27)
Derek, of 220 gold to the Iron City: "really terrible". A cargo now pays for its way and its danger (`pay.ts` `PAY.jobs.cargo`, `loadPay`): the minutes it takes the ships of that water, one more to load and unload, times 130, 180, 360, 600 or 1,200 gold by the water it goes to; a quarter more within 150 columns of a fort that still fights. The way home pays the same again. Every third load also pays a thing for her ship she has not got.

| To | Columns | Minutes | Paid at most | Pays | Minutes of what such a town earns |
|---|---|---|---|---|---|
| Haverstock | 90 | 1.6 | 75 | 210 | 8 |
| the edge of home water | 140 | 1.9 | 75 | 250 | 9 |
| the second water | 220 | 2.7 | 225 | 480 | 4 |
| the same, by a fort | 220 | 2.7 | 225 | 600 | 5 |
| the third | 350 | 3.4 | 400 | 1,240 | 6 |
| the fourth | 520 | 5.6 | 950 | 3,340 | 12 |
| the fifth | 650 | 5.9 | 2,000 | 7,110 | 12 |
| the fifth, by a fort | 650 | 5.9 | 2,000 | 8,890 | 15 |

What a town earns a minute: 27, 120, 190, 267 as seen in played towns, 600 a guess. The campaign with a cargo on every trip out and home (`model.py`, last lines): the last voyage at 3.9 h, where the old pay gave 4.1; half her trips, 4.1.

## The submarine dear, planes dearer (2026-12-29)
Derek: the submarine is "highkey op, switch its cost with the hella expensive aircraft carrier"; planes are "hella cheap. they should cost blocks too".

| | Was: gold / Blocks | Now |
|---|---|---|
| Submersible (unlock + build) | 40,000 / 500 | 120,000 / 1,600 |
| Aircraft carrier | 120,000 / 1,600 | 40,000 / 500 |
| Glider | 600 / 12 | 1,500 / 50 |
| Biplane | 9,000 / 180 | 12,000 / 300 |
| Blimp | 28,000 / 520 | 30,000 / 600 |

None of these is in the model's stages: its times stand.

## Fighting pays Blocks (2026-12-29)
Derek: "make combat pay more blocks too". Gold stands. In all, every piece of the wreck taken:

| Beaten | Was | Now |
|---|---|---|
| A sloop, a brig | 4, 10 | 10, 24 |
| A frigate, a ship of the line | 18, 50 | 42, 100 |
| An ironclad, a cruiser, a battleship | 70, 60, 160 | 150, 140, 320 |
| A kraken or a serpent, the first of each | 12, 24 and 30 | 75, 120 and 140 |
| The Angler, the Sirens, the first time | 48, 64 | 180, 224 |

Twenty a minute of works cost about 9,500 gold in all, thirty 47,000: a battleship is a quarter of an hour of the first.

## Container ships (Home 46, 2026-12-30)

| | Gold | Blocks | |
| --- | --- | --- | --- |
| Container ship | 7,500 | 300 | two minutes in a dry dock |
| Container port | 2,500, then 3,000, 3,500… | | two ships each |
| Dry dock | 6,000, then 7,200, 8,400… | | |
| Sea fort | 12,000, then 14,400… | | |

A container ship brings 1,000 gold every two minutes: 500 a minute. An ironclad's route brings 202 to 403. With her half of a port she is paid
back (gold, not Blocks) in 17.5 minutes for the first two, 18 for the next two, 19.5 for the ninth and tenth; 23.5 for the first two with the dry dock counted.

`model.py`, the last voyage at 60% of her time at sea: 4.0 h without them, 4.0 h with two, 4.7 h building four then eight, 5.3 h building two, six, twelve
(she spends on ships what would have gone to the end). At 35%: 4.5 h without, 4.4 to 5.5 h with. The campaign was about 4 h in the model before this, not 8.
These runs are of the town as it was before Home 47 (below), which alone brings the last voyage to 2.5 h; the two have not been run together.

**The sea and the town.** Counted as the town's, these ships take the town's share of the last stage from 51% to 64 to 74%: more than fighting brings.
They are ships, but they ask nothing of her once built. If that is too much, the port's price or its two ships are what to change.


## Many of every building (Home 47, 2026-12-30)
Derek: "placing down one factory causes sawpit, quarry cost to scale… it should be independent (and scale a bit less aggressively)", "you should be able to place down a lot of factories and brickworks and have to space out your empire", "consider this for the scaling of all other productive buildings".

One law (`home/works.ts` priceOf, `home/tuning.ts` CLIMB): the next of a kind costs `first × (1 + step × how many of that kind she has)`; no other kind and no house makes it dearer. What is bought pays in full, however many. What is built from Blocks alone pays 15% less each, to a floor of 5% (FURTHER). A works' level costs its share of a new one. This replaces Home 33's `makingPrice` and its "a third of the one before".
A house near or by road adds 5% to a works too: Sawpit and Quarry use 4 houses, Brickworks 6, Factory 12.

The 1st / 2nd / 3rd / 5th / 10th, nothing else bought; gold a minute before towns, lights and houses:

| | Cost, was | Cost, now | Pays, was | Pays, now |
|---|---|---|---|---|
| Sawpit, Quarry (Blocks a minute) | 100 / 215 / 295 / 555 / 2,675 | 100 / 120 / 140 / 180 / 280 | 2 each | 2 each |
| Brickworks (Blocks a minute) | 100 / 305 / 455 / 995 / 7,065 | 150 / 180 / 210 / 270 / 420 | 2.5 each | 2.5 each |
| Factory (Blocks a minute) | 2,240 / 15,780 / 103,820 / 4,495,110 / 55,448,763,645 | 2,500 / 3,000 / 3,500 / 4,500 / 7,000 | 12 each | 12 each |
| Fish market | 120 each | 120 / 216 / 312 / 504 / 984 | 8.4 / 2.5 / 0.8 / 0.2 / 0.2 | 8.4 each |
| Counting house | 200 each | 200 / 320 / 440 / 680 / 1,280 | 9.6 / 2.9 / 0.9 / 0.2 / 0.2 | 9.6 each |
| Rocket works | 200 each | 200 / 400 / 600 / 1,000 / 2,000 | 9.6 / 2.9 / 0.9 / 0.2 / 0.2 | 9.6 each |
| Glassworks, Chart house | 480 each | 480 / 816 / 1,152 / 1,824 / 3,504 | 15 / 4.5 / 1.3 / 0.3 / 0.3 | 15 each |
| Great exchange | 1,000 each | 1,000 / 1,800 / 2,600 / 4,200 / 8,200 | 24 / 7.2 / 2.2 / 0.5 / 0.5 | 24 each |
| Mint | 2,700 each | 2,700 / 4,860 / 7,020 / 11,340 / 22,140 | 48 / 14.4 / 4.3 / 1.0 / 1.0 | 48 each |
| Stall (Blocks) | 1 each | 1 / 11 / 21 / 41 / 91 | 14.4 / 4.3 / 1.3 / 0.3 / 0.3 | 14.4 each |
| Windmill (Blocks) | 2 each | 2 / 6 / 10 / 18 / 38 | 6.6 / 2.0 / 0.6 / 0.1 / 0.1 | 6.6 each |
| Shop, Inn (their Blocks) | the same | the same | 12 / 3.6 / 1.1 / 0.2 / 0.2 | 12 / 10.2 / 8.4 / 4.8 / 0.6 |

Paid back, at the reach she has by then: the first in 5 to 9 minutes, the tenth in 51 to 60. (With no towns or lights yet, the first in 9 to 13.) A second and a third Factory are 6,500 gold together, ten 47,500, for 120 Blocks a minute (192 with 12 houses each).

| Campaign (`model.py`, Home 47) | Cog | Frigate | Galleon | Ironclad | The last voyage |
|---|---|---|---|---|---|
| Sails 60%, before | 10 min | 31 min | 1.1 h | 2.3 h | 4.0 h |
| Sails 60%, now | 10 min | 25 min | 52 min | 1.6 h | 2.5 h |
| Sails 35%, before | 12 min | 30 min | 1.3 h | 2.7 h | 4.5 h |
| Sails 35%, now | 15 min | 35 min | 1.0 h | 1.9 h | 3.0 h |

The town is 28, 47, 50, 66, 75% of the income (sails 60%). So the campaign is shorter, and the sea is no longer the larger earner from the galleon on; the ships as priced use few of the Blocks. Hence:

### Proposal, not built: big ships dear in Blocks (waits for Derek's yes)
Gold as it is; cog and smaller untouched.

| Ship | Blocks now | Blocks proposed |
|---|---|---|
| Frigate | 85 | 600 |
| Galleon | 315 | 8,000 |
| Ironclad | 1,200 | 55,000 |

| Factories, with houses | Ironclad, sails 60% / 35% | The last voyage, sails 60% / 35% |
|---|---|---|
| Ships as now (ten) | 1.6 / 1.9 h | 2.5 / 3.0 h |
| Proposed, ten | 3.9 / 4.1 h | 7.8 / 8.1 h |
| Proposed, five | 4.7 / 4.8 h | 10.5 / 10.6 h |
| Proposed, three | 5.4 / 5.5 h | 12.5 / 12.7 h |
| Proposed, none | 7.4 / 7.5 h | 18.4 / 18.4 h |

Assumed: one works and one other building laid each five minutes, eight of a kind at most, a last voyage of two more ironclads; Blocks won in fights not counted. The change is three numbers in `src/empire/lights/sea/tuning.ts` SHIPS (`blocks` of galleon, frigate, ironclad); the stages in `home/economy.test.ts` and STAGES in `model.py` pin the old ones. The submersible (1,600), carrier (500) and planes would then look cheap in Blocks beside them.
