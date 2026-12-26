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
