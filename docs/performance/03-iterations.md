# Little City · Startup iterations

This is the index of the measure → profile → fix loop: one line per round. Each round's problem, decisions, trade-offs and benchmarks are in its own file under [slices/](slices/).

## Rounds

1. [Round 1 · Wait for the geography worker](slices/startup-r1-geography-wait.md) (`2c80b6e`, kept). The page no longer abandons the chart-geography worker after 4 s and redoes the geography on the main thread. The world stage after the worker drops from about 6 s to 2 s on the VM.

The loop stopped after round 1. On this VM the remaining gap is software-rendering cost (SwiftShader), which a real GPU does not pay. See the [README](README.md) and the [plan status](PLAN.md#status-19-december-2026).

## Overall results

The table gives `action` medians in ms. Seed 7, 1280 × 793, `opening=0`.

- **Machine:** Linux VM, no GPU, `gpu` = SwiftShader.
- **Runs:** RUNS=2, or RUNS=1 at `CPU=4`.
- **Comparability:** these numbers are not comparable with the reference-machine numbers in the README.

| Path | Loop start (`f72a319`) | Now (`2c80b6e`) |
|---|---|---|
| Survey, cold | 144,429 | 149,822 |
| Home, cold | 183,915 | 166,996 |
| Survey, cold, `CPU=4` | 240,312 | 235,362 |
| Home, cold, `CPU=4` | 306,171 | 264,666 |
| Loader gap, worst median | 120,071 | 108,877 |
| Startup JS requests | 46 | 46 |

# Crystal smooth · frame iterations (Platform 33, from 22 December 2026)

The loop of [order 33](../studio/areas/platform/orders/33-crystal-smooth.md), on the studio's own Mac (M5, its real graphics
card), 2560 × 1440 at 1x. One line a kept round, in the order they were kept, each a commit of its own; what was tried and
dropped is under them. Two tools: `tools/frame-stutter.mjs --suite` (every scene of the order, six seconds of one thing) and
`tools/play.mjs` (the built game played for a minute in real Chrome with a real mouse's events).

## Kept

1. `85635c0f4` The frame's tool: every scene of order 33 in one suite, the card's time by pass.
2. `c33aaa0f1` The Empire's noise read from pictures the card works out once: a frame's 21 to 19 ms at home, 18 to 15 at the helm.
3. `64a944efe` Open grass and water shaded once a pixel of the page, after the cloud is known: 19 to 11 ms at home, 15 to 12 at the helm.
4. `aaf2c004e` Only what the eye sees of a pool is drawn, piece by piece: at the helm 0.8 of 3.8 million vertices, a frame's 12.2 to 11.2 ms.
5. `0a518675c` The grounding picture drawn again only where something changed, by dirty rectangles: 3.1 ms on the card each time to nothing to speak of, texel for texel the same.
6. `9fa6509b7` The frame's tool: the JS in the thread's own time, and what each function throws away.
7. `811db7f82` A piece come up moves only what stands on it, not every prop of the world: sailing's garbage 18.7 to 14.7 MB a frame, 269 to 345 frames in 6 s.
8. `0b925a6c2` Districts worked out in a worker: frames over 25 ms from 102 to 72 sailing, 53 to 34 building, 46 to 40 turning.
9. `c160f5877` Pieces and a chunk's land drawn in workers, byte for byte the page's: the page's own JS sailing 14.4 to 6.4 ms a frame, frames over 25 ms 60 to 17; turning 9.3 to 5.8 ms, 30 to 11.
10. `84d917638` A district keeps only its own columns, and lets its rules' tables go once they have run: 899 to 225 MB of whole-map tables alive in a fight.
11. `3c616a8a0` Chunks and tiles kept on the card alone: the page after a collection 1.3 GB to 0.9, no vertex copied twice; a lost context fills them again, with the mist, the chart and what is drawn in runs.
12. `82e34a4a1` Sea fields and the fleet's route grid kept in small pages, only where the sea was read: 225 to 87 MB of whole-map tables alive in a fight.
13. `f3c8a16a4` A district's yes/no tables made the size of its own box, not of the whole map.
14. `805807e1e` Districts she comes near handed on together, at most every 0.4 s: 76 joins of the world to 17 as a fight opens, all in by 5.5 s instead of 8.
15. `09cea066e` The rules read the whole town without making a pair for every piece.
16. `56634080c` Hull tests by squares of the sea known to be empty, a ship measured once a pose, and ways round lying ships laid over the sea already looked at: the same ways to the last bit.
17. `c0574bb2f` What waits on screen found by one search of the page a frame, not ten; the loader not looked for once it is gone.
18. `d80000a6e` The town worker changed for a fresh one once it has worked and rests: 430 MB held at rest in a fight, 40 of it in use.
19. `7cb029e02` The chart's finest tiles let go once their parent is made and the page has them: 94 tiles held at most, not 341, 60 MB less.
20. `0aa287da7` A tile worker's spare buffers held to 4 MB.
21. `bc21c4161` The heights' picture without the colour nobody read, the shade in its two channels: 24 MB less on the card, the shade the same to the texel.
22. `23a97966b` The frame's tool: the wonder fights, the Cathedral, a raid and the block works among its scenes.
23. `431779f7a` The page's sound made under the loader, off the page's thread: the frame of 50 to 570 ms about 2.5 s in is gone, sound still starts at the first tap.
24. `6d716c248` A barge near her was always there and works only its own river; one that comes or goes over the map's edge finds its way a part a frame: a frame of 380 to 600 ms gone.
25. `b6f15d5d7` Every way the town's and the page's shaders are compiled stands in one table, and a test reads each through: a function or uniform a variant uses and does not have fails it; the frame's tool opens the nave and the map of lights and reports a shader that fails.
26. `70ccd844c` The rules' look keeps what has not changed: what is hers of each district is kept with the district, what the world holds with the world; under sail it took 370 ms in eight seconds, now 110, its worst frame 27 ms, now 9.
27. `010a1f3fe` The mist finds what was newly explored four columns at a time and once, and no longer copies the whole chart's mask: 140 ms in eight seconds of sailing gone.
28. `46ef78ac8` What the birds, crowds, yards and silhouettes read of the town they read by district, once; the windows of the night wait for the night, the fire's water for a fire: settling 350 ms in eight seconds of sailing, now 175; frames over 25 ms 13, now 4.
29. `3bd144d86` The work that may wait stops at 8 ms of a frame, not 12; a district grown far off is no new dressing; the solid ground is read a column at a time, when somebody is thrown: the Iron City 78 late frames in twelve seconds, now 59, sailing 9, now 6.
30. `a2cdb974f` Flat inputs read off a triangle's first corner, as Metal and Direct3D have it: the browser no longer writes a list of corners for every draw. The same picture to the last bit; the card's frame at the Iron City 12.6 to 10.9 ms, held still 15.7 to 12.4, the harbour 9.9 to 8.1, open sea 11.5 to 10.6.
31. `fdddbbf6f` The mist worked out once a block of four pixels, not at each: a small pass writes its tones, and the page lays what lies between them wherever four neighbours agree (91% of it at the helm); only the wonders in reach are looked for, once a pixel. The card sailing 10.8 to 8.0 ms, the Iron City 10.9 to 9.5.
32. `d463d98be` The sailing boats' lane worked out by rows, on flat tables, and open sea passed at once: the same lanes, 23 ms each, now 3 (a 30 ms frame while sailing).
33. `fc5a8e05a` The page is no longer searched every frame: things there is one of are kept once found, classes asked of the browser's own lists, and a class is written only when it changes. 0.34 ms of lookups a frame at the helm, now 0.02.
34. `b8af694f3` Each frame looks only at the pools that hold something: of the big chart's 4,400 chunks and tiles all but a few hundred are empty, and they were asked, culled and walked by three in every pass. One render's work in the page at sea 0.8 to 0.4 ms, the Iron City 1.4 to 0.65.
35. `4500b5a5d` A click no longer reads the whole world for the works' yards: the first click after a district came took 36 ms at the Iron City, now 2.
36. `65756cdaa` The world's maps, joined from its districts', are each made when first read, not all ten in the frame a district comes in: the worst frame's work at the Iron City 53 to 34 ms.
37. `eafba32ef` Big pieces are built within 160 columns of her and let go beyond 208: every wonder of the chart was built, sent and kept in every scene, five to six million hidden vertices, 140 to 160 MB on the card. The one frame that sent 47 MB is gone; sent a frame 1.4 to 0.5 MB; the nave's late frames 9 to 3, sailing's p99 33 to 17 ms.
38. `ea17b71dc` "Sail there", the launch and coming alongside look for their way toward where she is going, not over the whole sea: 200 ms and 25 MB on the big chart, now 1 to 3 ms, and none at all where there is no way; held on her way by a hulk across a strait she lays it again round the other side. Sailing's one frame of 167 ms is gone.
39. `99eec51ff` tools/play.mjs: the built game played for a minute in real Chrome, with a real mouse's events: frames, the delay from an input to its picture, the governor's levels.
40. `e3b03462c` Everything the Empire first shows in the middle of play is drawn once behind the loader (the helm's eye, the piece in hand, the map, rain, the next step of sharpness): a shader's last half is built by the driver when it is first drawn, and all waited for it. Taking the helm stood still for 1.1 to 2 s with new shaders, now 0.17 s; the freezes of 0.8 to 1.4 s in the first five seconds are gone; the storm's code is left out where no opening is told. The play tool: --cold, --start, --keep.
41. `75c73204d` The pier's price tag looks for its place nine times quicker, the same place: each ship's outline measured once, not once for each of hundreds of spots tried, every frame.
42. `30b5b9e57` tools/play.mjs: nothing of a played page leaves the machine (it is taken for a player's, so the game's analytics ran).
43. `bea937b57` Building: an edit is laid over the world and only the district it touched is worked out, told and drawn. 20 houses made 1,055 walks over 26.0 million entries; now none over the whole world. A click shows its house in 39 and 49 ms, before 106 and 152; frames over 20 ms in the town session 38 and 65, before 125 and 124; the worst 67 and 83 ms, before 217 and 217 (`play.mjs`, before and after in turn, twice).
44. `53f1cf710` Every frame's repeats: a pool's boxes are gone over as flat numbers, a pier's tags look for their place ten times a second, hulls far apart are known to be. A fight and blowing up after it: p99 50 to 17 ms, frames over 20 ms 26 and 28 to 10 and 11.
45. The tools measure what is played: `edit-cost` lays its edits over the world as the page does (an edit worked out 22.7 to 4.7 ms, the look after it 24 to 12), and `play.mjs` holds the button down through a drag (Chrome had let go of the page's hold on the pointer, so tags under the hand ate the drag).
46. `4173380e4` `play.mjs` counts the instructions the page and Chrome's graphics process carry out (macOS's own count for a process), the one figure other work on the Mac hardly moves: the same build gave 172, 171 and 174 million a frame in turn, where its frames over 20 ms went from 5 to 119. Two sessions more: `towers`, `moor`.
47. `60c9f7ab7` Blow-ups: a blast, and each step of the mending after it, tells life of it a few systems a frame as a landing does, not all of it in the frame that works the town out; what life, the cannon, the finds and the lights read of the whole town after it they keep by district, and so do the layout and the list of what stands in each chunk. Towers falling: frames over 20 ms 13, 11, 10 to 9, 5, 5. The town session 121, 106 to 96, 49, its p99 83, 67 to 83, 33 ms; a fight the same.
48. `0f4c24f53` A raider that sails asks where the hulls near it lie, not where every hull on the water lies: the whole list was made for each of a score of raiders at every tick, and for each every foe again to know which of her moored ships are seen. The rules at sea 1.35, 1.26, 1.34 ms a frame to 0.82, 0.81, 0.77; a frame's work 118 to 105 million instructions. (One list a tick, put right as each sails, was quicker to write and wrong: a fleet tells where its ships lie when all have sailed, and fought otherwise.)
49. `e31f95e42` The preview of the piece in hand is worked out over a few frames, at most 3 ms in each; a click takes it up where it is and finishes it, and a preview over open water no longer divides the chart into districts anew. Roofs, land uses and orchards of the districts are read as one, not poured into new maps. The town session: frames over 20 ms 25, 39 to 16, 15; JS p95 16.5, 19.4 to 14.0, 15.7 ms; panning and turning, no late frame.
50. `487f589cf` After an edit six readers went through the whole chart again: the trader's landing (how far every column is from land, 72 ms at worst), the wonders' guns (every guarded box cell by cell, 11 ms), the boats' lane (43 ms when something was built on the water), the moorings (every socket of the world for each rowboat, 4 ms), a yard's houses (64 levels of each column, 4 ms) and the water each gull flies over. They read what is kept. The town session: frames over 20 ms 8, 12 to 5, 3; JS p99 25.6 to 18.6 ms.
    Not worth doing: a cap on the sharpness governor's climb. At the sharpest level (5120 x 2880 drawn) the town, the voyage and the fight, twice each, had 27 late frames in six runs, a level down 19: 60 a second either way.
51. Where a thing of the page lies is asked when it can have changed: the canvas's own place is kept until the window changes, the guide's hand and rings ask about what they point at ten times a second while it lies still, the hull under the pointer is looked for when the pointer moves. A profile of the town: `getBoundingClientRect` 0.19 to 0.03 ms a frame, at the helm along the docks 0.054 to 0.008.
52. "Is there a pier here I can sail in to?" was gone through whole, every way in to five moorings, each time she had moved 0.4 columns: up to 5 ms at once and lists made for every step. It is worked out in the same scratch numbers (1,000 plans the same as before) and a part each frame; the word comes at most 0.1 s after a fresh look's. Past five piers at 12 columns a second, the same way in both: 0.47 to 0.09 ms a frame, p99 2.2 to 0.72 ms, 785 to 17 KB of garbage a frame. At 4 columns a second there was little to win (0.013 to 0.011 ms).
53. `Math.hypot` makes a list at every call in this engine, and the game asked it 12 to 15 thousand times a frame. `hyp` (src/core/hyp.ts) gives the same bits for two numbers (20 million pairs compared) and makes nothing; the 19 files that ask most use it. Garbage a frame, two runs each, the same within 1%: along the docks 4.42 to 3.92 MB, the fight 4.22 to 3.90 (51 to 53 together). The median frame does not show it: JS 4.4 ms at sea and 5.4 in town before and after; the slowed processor (x4) 48 a second before and after.
54. An even pace on fast screens. The 60 Hz runs could not see it: the maker's laptop is a 120 Hz screen, the ultra-wide 144 Hz, and there the frames came 8, 17, 8, 8, 17 ms while the governor took the sharpness down (to the ink at half resolution) for it, a 45 ms hitch at each step. `src/render/pacer.ts` gives every frame the same whole number of refreshes and the sharpest level that can be drawn in them; late frames are the measure and whose fault they were, the card's clock only says when there is room to go back. New levels between (a pixel ratio of 1.75 and 1.5 with the ink whole; 1.25 times on a 1x screen). Real Chrome window at 120 Hz, frames a beat or more from the last, before and after: laptop size at 2x, town 610 and 593 to 195 and 283, the fight 153 and 175 to 88 and 76 (now an even 60 at full sharpness, was 114 with half the ink), sailing 300 and 258 to 259 and 298 (no better, but the ink whole); 3440 x 1440, town 447 to 34, sailing 667 to 10, the fight 672 to 55 (68 uneven frames a second to an even 60). 60 Hz screens, phones, Safari, Firefox and the Free game: as before.
55. What waits its turn in a frame (the preview of the piece in hand, a dressing, chunks coming in, life told of an edit) had slices of 3 to 6 ms, sized for a frame of 16.7; on a 120 Hz screen one of them on top of the frame's own 4.3 ms made it late. `slice` (src/core/slices.ts) cuts them to the frame's own length: as much a second, in more frames. The town at 120 Hz, JS p95 10.7 to 9.8 ms, p99 15.5 to 13.7. At 60 Hz every slice is as it was.
56. A blast went through the whole chart again for a few pieces: the land's mask for every hull (a million columns, 10 ms), what stands in the water (every block, 5), which far districts are lit (each waiting one's columns, 17), the ruins and the lights' list (every block, for a sound piece that is a ruin now: its place in the world's order is told by its number), the observatory's highest ground (the whole table for a district's few columns, 5), the water near a district (a look in the map of blocks a column). Real Chrome, a fight and blowing up after it: the sea's part of the frame after the first blast 18, 19 to 3, 4 ms; working the town out after it 55 to 39 ms with the profiler on.
57. Every dressing handed on joined the walking graphs of all the districts into one: with the whole chart dressed, 240,000 places and 418,000 links put together anew for a house, a second copy of every link, and routers sized by it. Nobody walks from one district to another, so life reads the districts' own graphs in place (`src/resolve/walks.ts`: a place's number is its district's and its own), with a router for each district somebody walks in; the joined dressing's lists are put together only when read. `perf:edit`, a house: the dressing 85 to 32 ms, all of it 106 to 55 (twice). In the page, where far districts are dressed as they come near, it is less: the script's p99 18.0, 18.0 to 16.3, 17.6 ms, the slowest click 67, 54 to 60, 45, 4 MB less kept. A test holds it to the joined graph, place by place and link by link.
58. `35e2b5a54` A district coming in far off, or built on, cost one long frame three times over. Its plan came from the worker as one message (a harbour's is 3 MB, 10 to 16 ms to copy in): now in pieces of half a millisecond, read within the frame's slice, without what the page can file itself, and not read at all once nobody wants it. The view then went through every structure, chunk and tile of the world: now the districts gone and come, their chunks, and the tiles over those (`plan-delta.ts`), for every click too. The island's warm-up ran in steps of 10 to 17 ms: now of one. In a fight at 120 Hz `setTown` took over 3 ms 36 times of 41, now never of 21; late work under the dressing poll 123 and 166 ms to 20 and 12, the script's p99 17.6 and 19.7 to 15.1 and 12.9 ms.
59. `061d9ee7c` The frame a building breaks in did everything at once: the town worked out, the pieces of trees and of what is hit twice cut and drawn, the rules' look (twice: at the edit, and with its dressing), four lists of the whole world asked for the first time, the movers' pool pressed together. Now the flash and the bang come at once and the town with the damage is worked out behind them in the frame's slice, 80 ms at the most (`workedAhead`, `piecesAhead`); the rules look once, with the dressing, whose facts the worker brings; the first lists are read behind the loader; bridges, lights, moorings, what ships steer round and the pier's free squares follow the districts that changed; the pool gives a freed place to the next that fits. The fight on the laptop's own screen, `35e2b5a54` before and after, twice each: worst frame 67, 59 → 24, 26 ms; over 20 ms 8, 6 → 1, 1; script p99 19.2, 15.2 → 10.5, 12.6, worst 61, 65 → 19, 27. The town reads the same (p99 13.3, 14.2 and 15.1, 15.3). Looked at: a house and its trees, a fire after it, the tall tower, the same picture by picture.
60. `7b88550d1` The lane the little sailboats keep to was worked out afresh every 10 seconds of a voyage, 11 ms in one frame, whatever had been built. On the big world it now stands while no water column newly built on lies within its clearance.
61. `dfbffb172` A click waited for the rules to look over the town: 5 to 9 ms of the 20 or so from the finger to the picture. They look in the frame after the one that shows the house, with no slice of the dressing beside them, and always before the next edit, undo or erase is asked about, so nothing is spent twice; the next square's preview waits for them too. A grown town on the laptop's own screen, before and after, twice each: click to picture 22.3, 21.9 → 13.6, 17.4 ms at the median, 37, 30 → 22, 26 at the slowest; the script's p99 the same within its noise (15.8, 16.5; 14.8, 18.5). (Found in the pictures: the tray kept the old count after an undo, for it counted what came back before they had looked.)
62. `de4925cf9` In a young town every house at the light's edge made the mist's field again over the whole chart: a million columns looked at five times, up to three copies of 4 MB, both textures sent whole, 15 to 35 ms, most when the light of the last house was still spreading. The two fields are now kept for good and brought on in place, only in the columns that changed (`src/render/mist-fields.ts`; byte for byte what it was, tested over 60 changes on top of one another), and only those rows go to the card; the distance to the light's edge is found in two passes, not by looking round every column; which chunks show through the mist is kept the same way. `setMist` 34 → 1 to 2 ms. A new session of the play tool, `edge`, on the laptop's own screen, before and after, twice each: worst frame 84, 75 → 34, 25 ms; over 20 ms 13, 15 → 3, 6; the slowest click 107, 70 → 41, 34 ms. perf:edit's mist 3.4 to 4.0 → 0.3 ms, all 49 to 53 → 42 to 45. 4 MB less kept.

## Tried and dropped

- **Lean vertex inputs:** 24 numbers a vertex down to 12 (pattern, cut and ink in one tag; the slot's numbers, the normal and
  the distance worked out in the fragment stage). The card, held still: 10.55 to 10.69 ms at sea, 12.35 to 12.55 at the Iron
  City. Nothing left to win once flat inputs are read off the first corner.
- **Fewer questions that lay the page out** (`getBoundingClientRect`, `offsetWidth`): 43 a frame, but 0.64 ms a frame in all
  on a Mac under heavy load. Nothing to win. (Measured again in play on a quiet Mac: 0.19 ms a frame in town; done as step 51.)
- **Ink only where there is an edge:** two small passes marked the 4 by 4 pixel blocks lying on one flat face, and the ink's
  search ran on the rest, 15 to 29 % of the page; the picture was the same to the last pixel in six scenes. But the marking
  reads the whole id and depth pictures once more: held still, at the helm 6.88 to 7.82 ms, at home 6.02 to 7.33, and with a
  loop of fixed length 6.88 and 6.65. The search it saves is 0.7 to 1.5 ms; `textureGather`, which would halve the marking,
  is not in WebGL 2.
- **The card's timer as the measure of the pace:** with frames on each other's heels it reads twice the drawing (it counts
  the wait for the one before), and a card with little to do slows down until it reads twice again. Step 54 went by it at
  first and sailed at 40 a second.
- **The canvas's buffer once, not four times, when the sharpness changes:** the page writes `width` and `height` twice over,
  but Chrome does nothing for a size it already has (0.0 ms). The first write waits until the card has done what it was
  given, 6 to 33 ms in a real window, and one is needed. Same with and without.
