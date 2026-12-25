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
