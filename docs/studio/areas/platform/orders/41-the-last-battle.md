# Platform 41: the last battle runs smoothly

## The result (2026-12-29)

Three runs each, before and after by turns in the same quarter of an hour, Auto, the ship fighting. The Iron City in the same rounds, beside them. "Work" is the page's own, from 8 s on.

| 2560x1440 | Field before | Field after | Wall before | Wall after | Iron City |
|---|---|---|---|---|---|
| Longest frame of the run, ms | 433, 483, 450 | 100, 133, 100 | 483, 500, 483 | 100, 67, 117 | 100, 100, 117 |
| Frames a second | 49, 49, 48 | 50, 49, 49 | 46, 54, 49 | 50, 54, 51 | 49, 44, 42 |
| Work, median ms | 14.9, 13.8, 13.7 | 14.0, 15.5, 14.2 | 14.1, 13.5, 13.8 | 13.7, 14.0, 13.9 | 11.6, 12.6, 13.2 |
| Work, p95 ms | 29, 24, 24 | 23, 26, 24 | 26, 23, 24 | 22, 25, 23 | 18, 19, 20 |
| Work, p99 ms | 43, 46, 44 | 36, 35, 38 | 41, 36, 39 | 32, 34, 31 | 22, 29, 28 |

| Phone size | Field before | Field after | Wall before | Wall after | Iron City |
|---|---|---|---|---|---|
| Longest frame of the run, ms | 300, 283, 300 | 117, 83, 83 | 183, 133, 217 | 83, 67, 67 | 50, 67, 67 |
| Frames a second | 58, 59, 59 | 60, 59, 59 | 57, 58, 56 | 58, 59, 58 | 60, 60, 60 |
| Work, median ms | 11.9, 10.7, 12.0 | 11.8, 10.8, 12.0 | 12.4, 11.7, 12.4 | 12.6, 12.5, 12.7 | 8.4, 6.8, 7.3 |
| Work, p95 ms | 20, 20, 20 | 18, 19, 18 | 23, 21, 24 | 20, 19, 21 | 16, 15, 11 |

An outpost coming down beside her, one run each: the worst frame 67 ms for a mirror and 67 for the foundry (Fighting had seen 185 and 240, on its own setup).

**Reached:** the long frame is gone, and on the desktop both scenes show as many frames as the city or more. **Not reached:** the page still works harder than at the city, some 1 to 2 ms a frame in the middle on the desktop and 4 to 5 at phone size,
and more in its slow frames. It is no one thing: her full late fleet's helms, more foes, more drawn and mended, 0.2 to 1 ms each. Less would be less battle.

**World's wall cut** costs nothing that can be measured: the same place under the wall with it and without, by turns, twice: 49, 49 against 49, 49 frames a second, the card 38 to 47 ms against 35 to 42 (its spread from run to run is as wide).

**Memory with the battle running:** see the end of this page.

**Sounds:** a battle uses about 30 MB of them by turns, the budget was 19.5, and each was let go a second after it was heard. What was heard in the last 20 s now stays, up to 34 MB (27 on a phone), and the smallest are never let go for room.
In a minute of the field at phone size 50 files fetched before, 42 after (one run each). The half hour's 300 was not run again.

## What was mended

- Chimneys, garrisons and dogs made as she comes near; the aim, the relit hills (Fighting 52's four commits).
- A hit whose town was not worked out in 0.4 s: the rest in slices, not all in one frame (`app/main.ts`).
- A town's district coming in: its things, its birds, its garrison and its figures over several frames (`render/index.ts`, `life/runtime.ts`, `garrison.system.ts`).
- The same answers asked for less often: castles' gates, facades, the mist's edge, the barge's river.

Tools: `slow-frames.mjs` `drowned`, `wall`, `iron`, `cut`, `falls`, and `--mid`; `memory-battle.mjs`.

## The memory (2026-12-29, after v206)

MB of the page's process, macOS's own number, a minute of the fight; "held" is what is left after a collection. Chromium at an iPhone's size, not a phone.

| Phone size, Chromium | Field before | Field after | Wall before | Wall after | City before | City after |
|---|---|---|---|---|---|---|
| Runs | 2 | 3 | 2 | 3 | 2 | 3 |
| Page, the most | 1889, 2087 | 2051, 1758, 1945 | 1857, 1741 | 1668, 1472, 1710 | 1611, 1787 | 1447, 1462, 1574 |
| Page, mean of the minute | 1766, 1735 | 1686, 1585, 1720 | 1641, 1547 | 1426, 1346, 1403 | 1431, 1474 | 1334, 1249, 1368 |
| Page, held as the fight ends | 1181, 1122 | 1124, 1116, 1050 | 1203, 1127 | 952, 989, 942 | 1048, 1107 | 869, 867, 908 |
| Page, held a minute after | 1226, 1211 | 1096, 1007, 1064 | 1097, 1103 | 881, 850, 890 | 998, 1019 | 809, 811, 866 |
| Card's process, the most | 877, 864 | 700, 824, 749 | 832, 780 | 644, 644, 641 | 733, 725 | 719, 752, 742 |

| Phone size, Safari's engine, by turns, 2 runs | Field before | Field after | Wall before | Wall after | City before | City after |
|---|---|---|---|---|---|---|
| Page, the most | 1967, 1971 | 1769, 1697 | 1887, 1823 | 1561, 1649 | 1700, 1538 | 1517, 1539 |
| Page and graphics together, the most | 2685, 2742 | 2350, 2273 | 2570, 2526 | 2115, 2236 | 2380, 2189 | 2140, 2149 |

| Desktop 2560x1440, one run each | Field | Wall | City |
|---|---|---|---|
| Page, the most, before / after | 2112 / 2221 | 2438 / 2125 | 1784 / 2112 |
| Page, held, before / after | 1311 / 1346 | 1268 / 1274 | 1207 / 1149 |
| Card's process, the most, before / after | 1607 / 1595 | 1443 / 1440 | 1545 / 1534 |

One run says nothing of 300 MB either way in a peak. The desktop was not meant to change and is not known to have.

**Reached:** what the field and the wall hold is at or below what the city held, and the city holds less too. **Not reached:** the field's peak (1758 to 2051 against the 1442 asked). In Chromium that is no better than before beyond the spread. The wall's peak is 1472 to 1710, nearly the city's 1447 to 1574, but not below it.
The rest of the peak is what has been dropped and not yet collected: in the field Chrome looked through the page for the first time after 25 s and freed some 500 MB. When it looks is its own affair (tried below). In Safari's engine, an iPhone's, the peak did fall, in every run of the field and the wall.

### What the difference was, by part

From snapshots as the fight ended, before any mend, one of each scene; so not of the peak's own moment. Field against city, MB:

- **Dropped, not collected:** the most of it. At the field's end 1728 and 1812, collected 1320 and 1314.
- **Towns' things in range:** 97 against 58 for props drawn, and most were not in range. Her own land stays dressed wherever she is, since the rules read it; the scene's save has some 90 such districts.
- **Tables of districts that had been broken:** 75 against none.
- **Moving things (ships, crews, garrisons, birds, doors):** 20 against 12, not told apart further.
- **Pieces of what fell, kept after they lay:** 29 against 12.
- **Sounds decoded:** 75 against 76, so no part of the difference; 60 to 68 a minute after.
- **Ways and masks for boats:** about 60 against 45, a megabyte a district.
- **The drawn ring, and saves being written:** neither showed as a holder of 5 MB or more.

### What was mended

- **On phones:** props further than 128 columns from where she looks are neither drawn nor held, and are drawn again from 104 (`render/index.ts`, `farThings`). A town she has left lets its dressing go at 88 columns, not 176. Two tile builders at most, not four.
- **Everywhere in the Empire:** a district that is broken or built on lets its tables go at once (`districts.ts`); the pieces of what fell go once they lie (`damage.ts`).
- **Shared with Free, the same answers (its digest is unchanged):** boats' ways keep a district's window, not the whole map (`sea-lanes.fact.ts`, `waterway.ts`); the grass reads a district's own columns; the mist's and the harbour's spent arrays are given back at once (`doneWith`, `core/rest.ts`).

Seen on a phone: going home from the battle, the last flower boxes and tufts come in over the second after the houses. No slower frame, and the same picture after that.

### Tried and lost

| | |
|---|---|
| The tile builders' "780 MB" | most of it was not memory: the untouched 64 MB buffers that make a browser look, counted by the tool. Giving their meshes back at once: no change |
| Making Chrome look during the fight, a dozen buffers or one at a time | peak 2038 and 1858, 2038: not better |
| One tile builder | home from the battle 0.3 s later |

Frames at phone size, three runs by turns: longest 83, 67, 83 before and 67, 67, 67 after in the field; 33, 33, 50 and 50, 50, 50 at the wall; work's median 7.4, 8.2, 7.9 and 6.9, 7.2, 7.8 in the field.

## A save of the last battle, opened (29 December)

Fighting saw 12.7 s for a save made in last-shield against 5.7 s for the Iron City's, one run each on the development server.
On a build (page's address to the loader gone, desktop, old and new by turns, two runs each):

| | old | new |
|---|---|---|
| last-shield's save | 5.0, 4.0 s | 3.3, 2.9 s |
| Iron City's save | 3.5, 2.8 s | 2.7, 2.7 s |

So 1 to 1.5 s, not seven; on the development server it was 7.5 against 5.0 s in one run here (the 12.7 s was not seen again).
Not the broken things: all lit land counted as "kept" and was dressed before the first picture, however far off. Each
wonder lit lights more of it: 43 districts up to 237 columns off, against 17 at the Iron City (some 690 and 280 ms).
Now lit land with nothing of the player's on it, more than 96 columns off, is dressed after the loader has gone, the nearest first
(`START_LIT_NEAR`, src/app/main.ts). The rules read the dressing only of the player's own pieces, and those are kept as before.
The same save opened old and new: the same blocks, floors, edges and list of 38 broken things, at once and 6 s later.

The foe's health bar shows only at a helm (src/life/lights/fighting/bar/bar.show.ts): ashore it lay over the gold.

## The inner ring and the last stand on v207 (29 December; stopped, the fortress is to be rebuilt)

**Frames**, twice each by turns, Auto, from 8 s on. Both are level with the field:

| | City | Field | Inner ring | Last stand |
|---|---|---|---|---|
| Desktop, a second | 60.0, 59.8 | 59.5, 59.2 | 59.1, 59.2 | 58.8, 57.7 |
| Desktop, longest of the whole run, ms | 50, 33 | 117, 83 | 67, 67 | 83, 100 |
| Phone size, a second | 60.0, 60.0 | 60.0, 60.0 | 59.7, 59.7 | 59.8, 59.8 |
| Phone size, longest of the whole run, ms | 33, 33 | 50, 67 | 67, 50 | 67, 83 |

**Memory**, MB of the page's process, a minute of the fight, "held" after a collection:

| | City | Field | Inner ring | Last stand |
|---|---|---|---|---|
| Desktop, the most / held (one run) | 1889 / 1263 | 2326 / 1847 | 3034 / 2096 | 3256 / 2211 |
| Phone size, the most | 1573 | 2371, 2061, 2222 | 2532 | 2139 |
| Phone size, held | 978 | 1541, 1307, 1375 | 1619 | 1538 |

**Open: the field holds more on v207 than on 9789990da.** Phone size: the most 1896, 1646 there against 2061, 2371, 2222; 1332, 1336
against 1741, 1822, 1777 after 5 s already. Not known why. Suspected, not tested: `START_LIT_NEAR` (far lit land now dressed by the
workers just after the opening), or Fighting's piece 3. The test: v207 with `START_LIT_NEAR = Infinity` beside v207, by turns.
