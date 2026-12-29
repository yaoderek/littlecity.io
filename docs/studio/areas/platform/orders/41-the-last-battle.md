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

**Memory with the battle running**, phone size, a minute of it, one run, MB: the page 1679 to 2010 in the field, 1434 to 1701 at the wall, 1321 to 1442 at the Iron City; the graphics process 742 to 771, 698 to 768, 668 to 803. What lives after a collection:
291 of objects and 375 of arrays, 255 and 343, 209 and 319. The field holds more because more town is in; no leak was seen in a snapshot. **Not mended.** Chromium at an iPhone's size, not Safari's engine and no iPhone. Desktop memory not measured here.

**Sounds:** a battle uses about 30 MB of them by turns, the budget was 19.5, and each was let go a second after it was heard. What was heard in the last 20 s now stays, up to 34 MB (27 on a phone), and the smallest are never let go for room.
In a minute of the field at phone size 50 files fetched before, 42 after (one run each). The half hour's 300 was not run again.

## What was mended

- Chimneys, garrisons and dogs made as she comes near; the aim, the relit hills (Fighting 52's four commits).
- A hit whose town was not worked out in 0.4 s: the rest in slices, not all in one frame (`app/main.ts`).
- A town's district coming in: its things, its birds, its garrison and its figures over several frames (`render/index.ts`, `life/runtime.ts`, `garrison.system.ts`).
- The same answers asked for less often: castles' gates, facades, the mist's edge, the barge's river.

Tools: `slow-frames.mjs` `drowned`, `wall`, `iron`, `cut`, `falls`, and `--mid`; `memory-battle.mjs`.
