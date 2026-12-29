# Platform 39: smooth again

## The pass's result (2026-12-28 and 29, v195 to v199 and `fab2b8e3c`)

| | Before | After |
|---|---|---|
| The Angler on Auto, 2560x1440: frames over 33 ms, three runs | 24, 25, 38 | 1, 3, 0 |
| The Harpooners' pack, the same | 13, 7, 15 | 3, 1, 4 |
| The save in a late town: long frames, four runs | 2, 2, 3, 2 | 0, 1, 0, 0 |
| The star's flight: its worst frame, four runs | 67, 83, 83, 67 ms | 50 ms each |
| A Harpooner's way round land: the longest in one step | 22 to 77 ms (four runs) | 3, 5 ms |
| Phone, the graphics process at its peak in the pack | 517, 531 MB | 466, 469 MB |
| Phone, the graphics process in the opening film, at its peak | 550, 535 MB | 471, 465 MB |
| Phone, the same once the film is over | 441, 440 MB | 376, 377 MB |
| Phone, the page at its peak round the opening film | mostly 942 to 1006 MB | 833, 880 MB |
| A square of far sea missing, on a weak machine | seen, up to 6.4 s after the loader | not seen |

Phone numbers are Safari's engine at an iPhone's size on this Mac.

**An hour of fights in one page** (Angler, Sirens, kraken, pack, 13 rounds; Chromium; MB after each round, collected). Not mended, only measured:

| | Round 1 | Rounds 4 to 8 | Rounds 9 to 13 | Highest in a fight |
|---|---|---|---|---|
| Desktop, the page | 1275 | 1577 to 1712 | 1565 to 1753 | 2245 |
| Desktop, the graphics process | 1368 | 1263 to 1297 | 1280 to 1418 | 1610 |
| Phone size, the page | 1121 | 1380 to 1523 | 1409 to 1564 | 2002 |
| Phone size, the graphics process | 604 | 639 to 715 | 663 to 710 | 770 |

What the scripts hold stands still from round 6 on both (234 to 239 MB of objects, 186 to 192 on the phone). The page's process climbs for half an hour and then nearly stops; whether it stops altogether an hour does not show:
the last three phone rounds were its three highest (1559, 1544, 1564). No leak found in what the game holds; the rest is the browser's own free and scattered room. Not run in Safari's engine.

**Open:** nothing was tried on a real iPhone. The pack's single 433 ms frame (five runs) and the Sirens' long ones at night (three fights, two wins) did not come back: not explained; the pack's may
have been a Harpooner's way, mended since. The duel's foes still lay theirs in one go (`duel.rules.ts` `roundTo`); never seen to in four scenes and a raid. A few frames of 33 ms remain in every fight,
no two for the same reason. Some phone runs peak while loading (to 1005 MB): not touched.

Derek, 2026-12-27, playing v182 on an M5 Mac at 2560x1440 and 1x: "performance isn't looking too great now for some reason, please work on hillclimbing this".

1. Is it the game? The same moments timed in v176, v178 and v182, the processor and the graphics card apart; what got dearer between which.
2. Then climb: worst first, each measured before and after, no change in how it looks that one would notice.
3. Agents' headless browsers wait while Derek plays.

**2026-12-27, later: put off.** One review of the finished game, when the work now under way is merged and the Mac is free. Against v176 and v183, worst first,
then mended: a late town, a fleet of six at sea, a big fight, the Star Fortress and the Iron City, the world map, a flight, night at sea with the new
water; memory over an hour; opening time; phones.

## Result so far
**Nothing is mended, and nothing is measured well enough to believe.** No gain to ship.

**Agents' browsers (part 3): done.** `tools/turn.sh gpu` waits while someone plays in Comet, Chrome, Brave, Edge, Arc or Safari on this Mac, 20 minutes at most, then
browsers go one at a time. The sign, from one `ps`: a page of that browser over 20% of a processor and its graphics process over 10%. Seen while Derek
played: 50 and 18 or more; a while after: 8 and 12 at most. It cannot tell the game from a long video or another heavy page; that costs a wait. `tools/turn.sh playing` says yes or no.

**How it is timed.** `tools/frame-cost.mjs`: built games by turns, a fresh page for each, from a late save. `page`: the page's thread, all it did a frame, by Chrome's
own count. `card`: the frame drawn 12 times on end and waited for; the drawing calls are in it, so it is the most the card can have taken. `--free`: nothing holds the
frames back, the browser's own drawing is in it. `--graphics auto`: the level the machine finds. `--profile`: where the page's time went.
The late save is Platform 35's (seed 7, chapter 4, 52 minutes) with six ships and three wonders lit written in (`.context/p39/late.json`; `sail.json` has the six at sea).

**One rough look**, v176 against v182, one run each, High, 2 s a scene, NOT alone on the Mac. Milliseconds a frame:

| | Page, v176 | Page, v182 | Card, v176 | Card, v182 |
|---|---|---|---|---|
| Late town | 9.1 | 8.8 | 9.3 | 9.3 |
| A hard fight | 7.0 | 8.5 | 8.8 | 7.4 |
| Off the Star Fortress | 4.9 | 6.2 | 7.3 | 8.0 |
| World map open | 6.1 | 5.7 | - | - |

The Star Fortress's two are not the same moment (her ship was sunk in v176's). Sailing is left out: the two builds were in different places. `sail.json` is
meant to mend that and has not been run. v178 is built and was not timed. The card is not measured with the map open: the tool's way of drawing draws nothing there.

**Suspects, none proven, in the order to look:**
1. Auto (`src/render/auto.ts`, since v177). It may raise the page's half to Ultra by itself (full detail to 104 columns, not 72; 100 people, not 60), and comes down
   only when one frame in four has over 12 ms of page work. The sharpness has a governor of its own. So a fast Mac may be kept with little room, and any
   extra is a late frame. In v176 the page's half was not judged. First to run: `--graphics auto`, v176 against now, and which level it comes to.
2. The way to the mission (`src/life/lights/sea/chart/goal-way.ts`, Sea 52): up to 1 ms a frame while it is laid, over a chart of a million columns (5 MB of arrays each
   time), and laid again whenever `voyage.solid` is another object. To see: how often that is with a fleet and wrecks about.
3. The far land over its memory budget on a long save (order 38): some 14,000 tiles built and let go in two minutes, on the workers. There in v178 too.
4. The new near sea: islands, stops ashore, life in the water, the towns' dress, wrecks. Look 09's lamps and shades (`composite.ts`). Not looked at.
5. The Mac itself: other agents' browsers while Derek played. The card stood at 68 and 69% busy in two looks, all programs together.

**For the review.** Builds of v176 and v178 with names kept for the profiler: `.context/p39/d176`, `d178` (`build.sh` makes them; v183 to be added). Bratislava (Look 11) waits to be told
when timings are done, and wants the page pass's own cost at the helm and over the town.

**2026-12-28, Derek again: "queue up a performance/memory agent pass after all these are done".** Two halves of equal weight: smoothness and memory.
Starts when these are merged: the Angler, the Sirens, the Harpooners' boarding, the whirlpool, the air guns and the missile, the ocean (Look 11). The Mac is then
this order's alone: no other agent builds or opens a browser. Memory: at the start, in a late town, at sea, in and after each of the new fights and a flight, after an hour
(does it come back down?), the browser's and the graphics card's apart, on the desktop and at a phone's size. What the new things load is let go when they are gone.
Mended worst first, each with before and after, no change in looks one would notice.

**Looked for in that climb, and ruled out** (half an hour each, same fights): with the sound off the page holds some 100 to 200 MB less. Not from the volumes set five times a frame (`mischief/sound.system.ts`: nine tenths of the calls gone,
the same climb), nor from a decoder made for each file (one for all: the same). Both left out. Over 100 MB of the first runs' climb was our own tool: Playwright's debugger keeps a copy of all a page fetches.
Long runs therefore with `node --import ./tools/lib/no-copies.mjs`. Seen beside it: the sounds outgrow their budget in such a tour, and some 300 files are fetched and decoded again in half an hour.

## Added on 2026-12-28, evening
- The Sirens: one 229 ms frame at night in `sirens-last` (and one of 168 ms), not explained. Timed alone since, from the call to the win, and the win by night and by day: it did not come back (longest 63 ms in the fight, 35 ms round the win; the page idle in both). It was seen while a game was played on the same card. The 550 to 650 ms frame at the start of those runs is most likely the profiler starting: three runs without it had none. Platform 37's `.context/tmp/slow2.sh` in the andorra workspace times it.
- `tools/turn.sh playing` now also asks for a hand on the mouse or keys within five minutes. A game tab left open no longer holds turns back, but it still draws: time old against new by turns, and say so when a tab was open.

## Results (2026-12-28)

Out: v195 (Auto keeps room for a fight), v196 (the save written away from the page, the flight's worst frames), v197 (the map's tiles on a phone).

- **Auto, fights at 2560x1440**, frames over 33 ms, three runs: the Angler 24, 25, 38 → 1, 3, 0; the pack 13, 7, 15 → 3, 1, 4. Not timed on a screen faster than 83 Hz.
- **The save, late town**, long frames, four runs: 2, 2, 3, 2 → 0, 1, 0, 0. Cut off at each of its steps in a real browser: no town lost, block for block. Not tested: Safari, Firefox, a full disk.
- **The star's flight**, worst frame, four runs: 67, 83, 83, 67 → 50 each time. Frames over 33 ms: no sound gain (46, 34, 34, 34 → 19, 41, 29, 30).
- **The map's tiles on a phone**, graphics process at its peak in the pack, Safari's engine: 517, 531 → 466, 469 MB (32 MB of it the array itself).

What we learned about memory, so that nobody looks again:

- What is made and dropped while loading does not set the page's peak. The mesh builder's outgrown buffers were 393 of 999 MB of arrays in the first 15 s; with them used again the peak was 1033, 1015, 1047 against 982, 1030, 959. Left out.
- A new game peaks at 789 MB (one run), the late town at 960 to 1080: most is there before the town.
- The allocators' own lists show 64 MB buffers that were never touched (`src/core/rest.ts`): count with macOS's `footprint`, not with them. V8 also boxes decimal numbers in cold code, which Safari's engine does not: its script totals say little about an iPhone.
- The ready scenes play a game forward as they boot, so their loading peaks are higher than a player's. For loading, use a save.

**After the opening film on a phone** (`49516a848`; Safari's engine, iPhone size, new Empire, seed 7; the graphics process, MB after a collection):

- Film played: 441, 440 → 376, 377. Its peak in the film: 550, 535 → 471, 465. Skipped after 2 s: 431, 431 → 384, 385, 387. Without the film: 308 to 354.
- The card's own store grows with the corners drawn in one pass and is never given back, even when the context is gone (inferred: one instance a draw, or the pass cut up,
  shrinks it). The great wave is 2.9 million corners. On a phone `InkStage.sends` cuts such a picture into pieces of 300,000.
- The movers' pool gives back room nothing has wanted for some 3 s (`parked.ts`).
- Same pictures at ten held moments (six to the pixel, four within what the old differs from itself), same frame times over the whole film. Not tried on a real iPhone.
- Compare such runs only with a TAP in both: a tap starts the sound, some 40 MB, which `opening=0` alone never has. With one in both the film leaves nothing on the page that shows.
- 36 MB of the card's come and go between two runs of the very same build (surfaces the system may take back): no gain under that is one, unless its own line in `footprint` shows it.

**The world-sized tables on the page**: closed, nothing to gain. In Safari's engine a table takes memory only where it is written (80 MB untouched: 1 MB). Really held in the late town: the
rivers 2.2 MB of 12, occupancy under 1 MB; the districts' tables were not measured, but are written only in their own rows. A dug river still copies the rivers' whole (12 MB): seldom, left.

**The seconds after the opening film on a phone** (Safari's engine, iPhone size, new Empire): the page's highest came some 2 s after the hand-over, when the workers were asked for
some 600 silhouettes in 5 s while the town came in. For 15 s after the film they are asked for one every 40 ms. Rise over the film's own level: 183 to 260 MB (five runs) → 93, 131.
The whole run's peak: 942 to 1006 → 833, 880 (an earlier trial of the same: 866, 875, 964). Some runs peak while loading instead, which this does not touch. The film starts when it did.

**A missing square of far sea**: a player could see one, on a weak machine, in the first seconds (`plane-fortress`, processor 6 times slower: up to 6.4 s after the loader). A chunk drawn in
full makes its neighbours be drawn fine too, built or not. Plain sea now lies under those (`src/render/tiles/gaps.ts`), only while there are any. At full speed: the first 1.2 s only.
In a biplane at full speed, 4 times slower: once more, 10 to 12 s in, under the mist, where nothing shows. `tools/sea-holes.mjs` counts and takes the pictures.

Tools: `memory-fights` (fight after fight, never loaded again; `--parts` what the page is made of), `memory-parts` (what a process is made of), `load-alloc` (who allocates while loading), `memory-long` (a long stretch, or the same round again and again), `memory-tour`, `save-cut`, `slow-frames --whole`.
