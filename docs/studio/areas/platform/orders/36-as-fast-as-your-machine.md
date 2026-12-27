# Platform 36: as good as your machine can, and always smooth

Derek, 2026-12-26: "add some graphics settings that also auto adjust allowing for worse graphics if hardware is bad and vice versa […] i think it should be pretty adaptive. the game should always load fast and feel smooth".

What is there: a governor of sharpness alone (`src/render/quality.ts`, `pacer.ts`, `leeway.ts`), a guess at the start from the card's name (`deviceLevel`), and `src/life/quality.ts` (`lifeLow`), which few systems ask. Everything else is drawn in full on every machine, and she can choose nothing. Opening the dev site at v171, once each, browser cache cold: a new game 6.5 s on this Mac, 12.2 s with the processor four times slower; a big prepared town 9.7 and 34 s.

Keep the governor: many of its rules were learnt the hard way (read its head comment). Build on it, no second one beside it. Empire only.

## 1. Levels of the whole picture
Four: **Low, Medium, High, Ultra**. One table (`src/render/` one file) says what each means for everything that costs, and each system reads its own line from it; none asks about the machine by itself any more (`phoneSized` as a stand-in for "weak" goes where it means that). Find what costs by measuring each alone on the card and on the processor, in town, at sea, in a fight and flying: for instance
sharpness and ink; the sea's detail; the mist's and the sky clouds' samples, the clouds in the world; shadows and light shafts; how far the full world is drawn before its simple picture; how many people, birds and beasts and how often they think; smoke, splashes, shrapnel, coins; a big town's far houses; memory kept for later.
- Low must still be the same game and pretty: flat, clean, inked; never blurry before everything unseen has been given up. What tells her something (rings on the water, health, aim, a raid's sails) is the same at every level.
- Ultra uses what a strong machine has to spare: further full detail, more life, richer sea and clouds, as long as it holds the screen's own pace.

## 2. It finds its own level
- First guess before anything is drawn: the card's name, memory, cores, screen, phone or not, and what this machine settled at last time (kept in the browser, with the version).
- Then by what frames really do: down quickly when it is not smooth (within two or three seconds), the thing that costs most for what is seen first; up slowly and seldom. A step must not be seen as a pop or felt as a stall: nothing rebuilt all at once, no shader made in play. No flutter between two.
- Tell what is late: the card (draw less) or the page (do less: fewer walkers, slower thinking, smaller pieces of work a frame).
- Near the memory a phone allows: give up caches and detail before the browser ends the page.
- Aim: 60 a second on anything from about the last six years at some level, a steady 30 at worst.

## 3. She can choose
In the menu, `Graphics`: `Auto` (what it is now, said beside it: "Auto · High"), `Low`, `Medium`, `High`, `Ultra`. One row, at once, no reload. A chosen level is kept to; if it runs badly for a while one quiet line offers Auto, once. Match the menu's own look; nine languages.

## 4. It opens fast
Aim, cache cold: something of the world to see in 2 s, playing in under 4 s on this Mac and under 7 at four times slower; a second visit under 2.5. Measure what the seconds are spent on first (fetching, reading code, shaders, making the world, first pictures), then the largest: load only what the first minute needs and the rest while she plays, make near home first and the far world after, keep made things between visits, fewer shader kinds before the first frame. The opening film may cover the work behind it, never wait on it.
Platform 35 cuts memory at the same time (map tables, shapes kept in the page, late loading of the kraken): speak through me, and leave those to it.

## How
Parts in this order, each sent by itself: the table with Low to Ultra and the menu row (1 and 3); finding its level (2); opening (4). Pictures of each level side by side in the four places; a table of milliseconds and memory for each level. Timings on a quiet Mac, a minute each, three runs. No flags for a debug build. Few tests. A small line at `?fps` with the level and what it gave up last, for Derek.

## Part 1, the result (2026-12-26)
The table is `src/render/levels.ts`; every costly system reads its line. High is the game as it was. Menu row Graphics; `?fps` shows the pace, the level and what changed last; `?graphics=low` for scripts; `tools/levels.mjs` measures (`--levels`, `--cpu 4`, `--shots dir`).

Card, ms a frame, 2560x1440, the least of three rounds beside seven other agents (Low / Medium / High / Ultra): town 4.4 / 6.4 / 7.3 / 9.2; sea 4.5 / 6.2 / 6.9 / 8.8; fight 6.0 / 7.2 / 8.1 / 9.4; flying 5.9 / 7.2 / 7.8 / 8.5.

- On the card sharpness counts most, then the pencil marks (grass strokes, the pen's wobble, the paper). Clouds, cloud shadows, tile detail and the amount of life save nothing measurable there.
- On a processor four times slower the levels hardly help: the page takes 26 to 32 ms a frame in a fight at every level. Part 2 needs something to give up there.
- At one sample a pixel the ground's thin step beside a beach shows as faint dots; it did before, under the grass strokes.

## Part 2, the result (2026-12-27)
**Auto finds its level in play** (`src/render/auto.ts`, pure and tested; wired in `src/app/main.ts` beside the governor and the pacer, which still find the sharpness). Two halves: the card's (sharpness, pencil marks, clouds) follows the sharpness once it has stayed two seconds; the page's (people, small life, how far the full detail reaches, turns, memory kept) goes by the page's own work in a frame. So a slow processor keeps a sharp picture and a slow card keeps its people. The menu says the lower of the two.
- First guess before anything is drawn: the card's name, cores, memory, phone or not, or what it found last time (`lc:graphics.found`, dropped when `TABLE` in auto.ts goes up).
- Down after about two slow seconds, a level at a time; up after twelve quiet ones and only where the level above has room; a level up that had to be taken back waits a minute, then two, up to sixteen.
- Marks, small life, rain and the near distance go over in seconds, not at once.
- A phone: never Ultra by itself; a level down when Chrome says the heap is three quarters full, or when the last visit never ended (its browser closed the page). Safari does not tell its memory.

Seen in a fight at 2560x1440 with the processor slowed four times: High to Medium to Low in five seconds, longest gap 33 ms meanwhile, the sharpness kept for eleven; back at full speed up again after eleven seconds.

**The fight on Low at a quarter of the speed: 18 to 26 ms of page work a frame, not 16** (accepted). What stands still or is only read takes turns, far fleets think less often. What is left is a flat list (rules 1.1 ms, life 1.6, drawing 1.0 at full speed, nothing in it over .3); the one large saving is running the fight's rules every other frame, and ships beside her would stutter against the view.

**The dots on the grass at Low:** where ground marked for the page met ground that shaded itself, single pixels were shaded wrong. They take their neighbour's colour now (`seamStep`, page-ground.ts).

## Part 3, the start: what the seconds were (2026-12-27)
Hardly any of it was fetching. In order of size: the page standing still for its shaders (asked for only once the world was made, then waited for at the first use of each); the town's own making; the bar looking through all 77,000 blocks again for each of its rows; far silhouettes nobody saw yet; twenty shaders drawn once each, one a frame, with the loader up; the chart's geography made anew on every visit.

What changed: the view is made while the world still is (`makeView`, main.ts), so the shaders link meanwhile; her world counts as whole as soon as it is read (`layerEdits`), so what stands of a kind is looked up once; far silhouettes come from the tile workers, the World Tree and the sky's clouds after the first pictures; the loader waits only for shaders the first moments show (`later`, first-draws.ts) and draws as many a frame as fit; the geography is kept beside the near sea (near-keep.ts); a new Empire at `?empire=1` has its sea begun with the page, not after everything else is here. Two questions to the card that waited for all its shaders are put off.

Seconds from the address to the loader gone, built page from this Mac, 1440x900, old (v175) and new in turn (two runs at full speed, one at a quarter):

| | first visit | second visit | first, a quarter | second, a quarter |
|---|---|---|---|---|
| new game | 3.9-4.0 to 2.5-4.3 | 3.5-3.7 to 1.5-1.6 | 11.0 to 6.7 | 9.6 to 4.8 |
| saved town, 77,000 blocks | 4.4-4.9 to 3.1-3.2 | 3.4-3.5 to 1.7 | 13.9 to 8.8 | 11.1 to 6.3 |

Not reached: something of the world within 2 s on a first visit (2.2 to 3.5), and a saved town's first visit at a quarter of the speed (8.8, not 7). What is left there: the near sea's making in its worker (about a second) and the shaders.
