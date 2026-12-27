# Platform 38: no single slow frame

Derek: "the game should always load fast and feel smooth". Loading is done (Platform 36); this is the last performance job asked for. Empire only.

Hunt single slow frames, not averages. On the built page, by script:
- the first 30 s after opening (the shaders drawn after the loader);
- Auto changing its level;
- a new area opening;
- a missile, a rocket and a bomb hit;
- the World Tree and the Colossus hit (100 to 133 ms);
- buying and launching a ship;
- opening the map and the Shop;
- a raid landing.

List every frame over 33 ms with its cause, then mend from the worst, each measured before and after. Timings only while no other browser runs. Nothing may look different. Report after the first five.

## How it is measured
`tools/slow-frames.mjs` plays each moment on the built page at 2560 × 1440, High, and names what the page was doing in each frame over 33 ms (its head says how to run it). Causes are looked for with one browser turn; the numbers before and after are taken with `tools/turn.sh alone` (both turns, so no other browser runs), old and new in turn, three times.

## Every frame over 33 ms found, and its cause
On the build before this order (2560 × 1440, High). Causes from the profiler, with now and then another browser on the Mac; the table below this one is the clean count.

| Moment | Worst frames (ms) | Cause | Now |
|---|---|---|---|
| Any game, about 6 s after opening (it fell in the town, ship, raid, area and bomb runs) | 83 to 100 | The World Tree's houses, stairs and ropes and what each branch carries, worked out in one | mended |
| The first missile leaving | 83 to 100 | The noise and the shapes of a blast's cloud, made in one | mended |
| The World Tree hit | 100, 83, 83, then 100 frames of 33 to 50 | One 69 ms arch of the fall drawn whole in flight; the fall, the wave, the plan and the town all in the frame of the hit; afterwards each worker taking its own share of a frame already full | mended, not to nothing |
| The Colossus hit | 83, 50 | The blast's shapes; a 25 ms arch | mended |
| Any game, 6 s after opening | 33 | The first boats' sea lane, 27 ms in one | mended |
| Opening | 117 to 133, 50 | The first drawing of the sea and sky (a shader's first use, 63 ms) and the film's noise picture (43 ms): the loader's last frames, before anything moves | left |
| A ship unlocked, 2 s after | 483 once, 167 once, none in four runs | The page does nothing in it. The hull's glow on the blueprint begins about then: probably the browser building that effect the first time. Never seen with no other browser running (twelve runs) | watch |
| Auto changing level | 50 | 25 ms of memory being cleared | open |
| Levels changed by hand | 33 | A shader's first use at High | open |
| The map, the Shop | 83 once, 33 | Not settled; the 83 may be the profiler's own start | open |
| A missile at the fleet | 33 × 3 | A garrison's patrol and memory being cleared | open |
| The rocket | none | | |
| The bomb | 33, 33 | Not settled | open |
| A new area, a raid landing | only the World Tree's | | mended |

## Before and after: the first five
Frames over 33 ms and the worst of them, three runs each, old and new in turn, no other browser running, no profiler. (33 ms is one missed refresh.)

| Moment | Old: count | Old: worst (ms) | New: count | New: worst (ms) |
|---|---|---|---|---|
| World Tree hit, 24 s | 41, 45, 44 | 67, 83, 83 | 7, 7, 8 | 33, 33, 33 |
| Colossus hit, 24 s | 2, 1, 1 | 67, 83, 83 | 0, 0, 0 | none |
| Missile at the fleet, 20 s | 2, 2, 1 | 83, 67, 67 | 1, 1, 0 | 33, 33, none |
| Ship unlocked and bought, 34 s | 1, 1, 1 | 83, 67, 83 | 0, 0, 0 | none |
| Town, first 25 s | 2, 3, 3 | 67, 67, 67 | 1, 1, 0 | 33, 33, none |
| New game, first 30 s, after its first 0.2 s | 2, 1, 1 | 67, 100, 67 | 0, 0, 0 | none |

(The town and the new game were timed one commit earlier; that commit changes only a struck wonder's fall.)
A new game's first two or three frames, as the loader goes, are as they were: 83 to 133 ms old, 83 to 117 new.

**The look.** The World Tree begins to fall 3.1 to 3.3 s after the hit, as before (3.2 to 3.3), and the Colossus at the same 0.6 s. An earlier
step of this order had the Tree wait 5.7 s: the tool now tells when each part of a fall begins. The houses round the Tree break over the same 3 s,
some of them a few tenths of a second later than they did.

## Second part: first visits, and the new world
A first visit is its own case: the page's shaders are new to the card, and the first use of each holds up every picture. macOS keeps them
for every later browser, so a run hides it unless the tool is told `--cold`.

Old is v178. No other browser running, no profiler unless said; the frames of each run over 33 ms, the worst first.

| Moment | Cause | Old | New |
|---|---|---|---|
| A town, first visit | Two of the helm view's shaders used first in the town's first second and a half; now behind the loader | 283, 183, 67; 217, 150, 50 | 50, 33, 33; 50, 33, 33 |
| The opening film's end, first visit | Not named by the profiler. Gone in every build that draws those two shaders behind the loader, there in every one that did not: so very likely the town's own first use of them | 667; 617; 567 | none; none; none |
| The opening film's first half second, first visit | The other shaders, drawn once each while the picture is still dark, on purpose | worst of each run 67, 117, 83, 117 | 100, 117, 283, 133, 117: more of them, all in the dark |
| An island's stop, 20 s, desktop | 29 ms of a ruin's stones cut in one, just after the loader; now a little each frame. (That could come at any time in play: as she could first pay for a ruin) | 50, 50, 67 | 33, 33, 33 |
| The same at phone size | The game's first frames | 33, 33 | 33, 33 |
| The voyage, home past Haverstock and Penmarsh to the first small lighthouse, 110 s, profiled, desktop and phone size | | not timed | none in 6604 frames, each |
| The storm film's city as loose specks | Its coarse far version at the first shot; films now ask ahead for the wonders they show | specks for a second | whole from the first picture |
| Auto changing level | 25 ms of memory being cleared, with the processor slowed to a quarter by the test itself | 50 | left |
| The map, the Shop | None of their own. Once in a fight behind them: 42 ms, a fleet ship's way laid anew round what lay across it (`layRound`) | 50, once | left |

Sea 49's 83 and 150 ms as a stop comes into view were not seen, old or new. Stops are now drawn one a frame in any case, not up to nine in one.

**What it costs.** On a first visit the opening film's loader goes 0.4 s later (5.4, 5.6, 5.6 s; was 5.4, 5.2, 4.9). A town's: 5.7 and 5.5 s, was 6.1 and 5.0. With the shaders known to the card a town's is the same (4.1, 4.2; was 4.0, 4.3).
