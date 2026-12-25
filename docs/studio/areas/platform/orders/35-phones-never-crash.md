# Platform 35 Phones never crash: hill-climb memory and the start      (core, the top priority)

## Derek, 2026-12-25
"browser memory is way too high and shit crashes all the time on phones. this is unacceptable, hillclimb on reducing
initial startup and memory requirements"

## The ruler
`tools/iphone-memory.mjs` (built game, Playwright's WebKit at an iPhone 14's size, macOS `footprint` of the web and
graphics processes; `--gc`, `--parts`, `--eval`). Chrome's numbers hid this: judge by WebKit. One run at a time (it locks);
`npx vite build --outDir .context/mem/x` takes 2 s, a run about 20 s. It is a Mac, not a phone: absolute numbers may
differ on an iPhone, the direction does not. `tools/page-memory.mjs --pools`, `low-memory.mjs --snapshot` and
`heap-paths.mjs --buffers` name what is held.

## Baseline (lights/main d65430704, MB, page + graphics)
| | peak | settled, after a collection | open |
|---|---|---|---|
| Free, new town `?seed=7` | 230 + 275 | 152 + 251 | 1.1 s |
| Empire, a town `?empire=new&ready=dock-fleet&seed=7` | 1345 + 493 | 949 + 493 | 6.7 s |
| Empire, new game `?empire=new&seed=7`, 62 s | 1418 + 967 | 1113 + 502 | 4.1 s |

Known: nearly all of the page's memory is still held after a collection (WebKit malloc 670, typed arrays 215, compiled code
75). Each worker is worth only about 45. src/core/rest.ts's 256 MB blocks are not touched in WebKit (measured), so they are not
it. In Chrome the live heap is 145 plus 240 of array buffers, in many holders of 6 to 14 MB: old shapes and plans
(`CardPool.woke` → `previous` → `partOutputs`), district tables laid out over the whole map (`OwnLand`, `obstacle`),
a finished `warming` generator holding its tables, `packedOf`, three.js objects (10 MB of Object3D for pool meshes).
Vertex pools 157 on the card: far 47, movers 45, chunk 41, dynamic 14.

## Goal
On the iPhone ruler, page + graphics together, at the PEAK: Empire under 900 first, then 600; Free under 300. Open in half
the time. Nothing lost at a desktop: same picture there, same Free digest.

## How
Take the largest, find its cause, fix it, measure, keep it only if it wins, commit it alone, one line in a table here with
before and after; again. Losses are written down too. Prefer causes to tricks. What helps every machine goes everywhere; what
costs a picture (smaller far reach, coarser far pieces, a 1024 shadow and map, fewer movers, 1.5x) is for phones only, seen at
phone size before it is kept.
Leads: old plans let go; page-side copies dropped once on the card; tables per district, not per map; the start's work in
order rather than all at once (the peak is 400 over what settles); code asked for only when needed (content-all, scenes, every
language); the drawing buffers of a phone at 3x in Free.
Also find what a phone does when it runs short: `webglcontextlost`, a reload loop, a town lost. A page that is closed must
reopen lighter and with the town whole.

Do not lower memory by breaking saves. Saves are a hard constraint. No new test files unless a rule needs one.
Send the director a commit after every two or three kept wins so each can go out; do not wait for the end.

## Done: the opening film (page + graphics, MB; iPhone 14, `?empire=new&seed=7`)
| what | before | after |
|---|---|---|
| Flat inputs read off a triangle's first corner in the film's own context: WebKit wrote a list of the lighthouse's 2.5 million corners again for each drawing | graphics 910 in the film | 490 |
| The lighthouse keeps only what the film's eye can see, packed a drawing at a time | 37 MB on the card | 19; 15 on a phone |
| The title on one sheet, a 1024 shadow at a phone's size, the tower and the shadow let go at the fall | graphics 484 in the storm | 452, 426 before the beach |
| On a phone the beach comes in full only as wide as its picture (`EyePose.stream`'s lift) | page 1165 to 1200 at the landing | 890: no step |
| The tile builder (src/render/tiles) lets go as it builds, and may ask again after 8 s, not 60: its first burst is under the loader, its second at the hand-over, so what that one dropped stayed | peak 1760 after the film, 1430 settled | 1090 to 1290, 885 to 960 |
| Not kept: the same in the town worker | peak 1292 | 1217, within the noise of a run |

All together: in the film 806 + 476 (the same game with no film settles at 850 to 870 + 430 to 460); the landing 808 + 501 to 527; the peak
after it 1087 + 555; settled 883 + 495. The highest left is the start of the page, 1110 to 1250 with a film or without. Runs differ by some 50 to 100.
