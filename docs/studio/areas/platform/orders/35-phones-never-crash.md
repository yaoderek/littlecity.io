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

## Tried (iPhone ruler, MB, page + graphics; medians, WebKit told it has 4 GB as a phone has)
A saved town `--save record.json --url '?empire=1'` (the dock-fleet scene, kept) unless said. Its peak at the start: 1208 + 614,
1771 together. Kept rows are one commit each.

| | before | after | |
|---|---|---|---|
| Ten unseen full-screen layers of the interface (the ships' glows, the ships' map, the horizon's canvas) leave the page while unlit | peak gfx 614, together 1771; end gfx 561 | peak gfx 532, together 1715; end gfx 519 | kept, 3 runs each |
| On a phone the map's painter starts once the map is near, not as the town comes in | peak 1226 + 546, together 1742; end page 1109 | peak 1166 + 528, together 1675; end page 990 | kept, 3 runs each; the map opened with M looks as before |
| Built scripts written in ASCII (escapes for a few dashes and quotes): Safari kept 40 MB of the game's source at two bytes a letter | together 1701; end page 1000 | together 1684; end page 983 | kept, 4 runs each |
| A district's own land, its quay and its lane without whole-map tables (720 MB of them asked for in one opening) | together 1817 | 1841 | lost: a new table costs only what is written on it |
| A phone's tiles built by the town worker, not a worker of their own, opened only while there is work | together 1653 | 1676 | lost: the work's own memory moved with it |
| The movers' room on the card made once, at the 1.7 M vertices it comes to, not grown four times | together 1697 | 1734 | lost |
| Moving meshes stay off the card until shown | together 1702 | 1742 | lost |
| Sky and table textures sent whole each frame | | | nothing to win: WebKit does not copy the whole array |
| A collection forced all the way through the opening | 1250 page | 1125 page | not a fix; most of the peak is really held |
| Safari is seen to look for what nobody holds every half second (`Looks`, src/core/rest.ts), in the page and in both workers. Now and then, once it had looked through everything, it let 1.8 GB be made before the next look, and what we held to make it look raised that further | told 16 GB, 4 of 18 openings of a saved town ran away (two of them builds with trial changes): page 1773 to 2230, one still rising | none in 12 openings (6 of a saved town); a usual opening as before | kept; never seen when told 4, 6 or 8 GB |
| The buffers that make it look are 64 MB, not 256 | | | same looking in Safari on an empty page (32 too, 8 not) and in Chrome |
| A phone works out the districts within 48 columns before its first frame, not 240 (the desktop's reach: its own 120 came only after); the rest come from the worker | saved 1612, new game 1466 | saved 1563, new game 1357 | kept, 3 to 4 runs each; same picture at 0, 1.5 and 5 s after the loader |
| The town worker lets a district's tables go after its shape too, not only after its dressing (with the workers looked after as above) | saved 1612, new game 1466 | saved 1549, new game 1354 | kept, 4 runs each |
| The movers' table sent whole each frame, not in some 35 spans | saved 1549, new game 1354 | 1596, 1482 | lost (3 runs) |
| Safari made to look between the pieces of the first drawing; frames 80 or 250 ms apart through the opening | saved 1695 | 1652 to 1705; 1690 to 1847 | lost |
| A phone drawn softer: 1.5 times, 1 time | graphics 539 | 545; 465 | 1.5 wins nothing; 1 is a blur |
| A phone's workers let go when they have rested five seconds, opened again when wanted (the town's; the town's and the tiles') | settled page 835 | 812; 822 | lost: at rest they hold little |

First batch (the three kept rows), peak of page + graphics together: a saved town 1806 to 1654 (3 runs each); a new game with
its film 2208 to 2038 and 25 s of sailing 2019 to 1890 (one run each: noise is 50 to 100). Opening time is the same.

Second batch (Safari's looks, the smaller first shape, the tables let go), against the first, page + graphics together at the peak,
medians of 3 runs each unless said:

| | told 4 GB | 8 GB | 16 GB (the Mac's own) |
|---|---|---|---|
| a saved town | 1608 to 1583 (2 runs before) | 1587 to 1547 | 1683 to 1536 |
| a new game | 1382 to 1324 (one run each) | 1491 to 1288 | 1553 to 1475 |
| a new game through its film, 55 s | | | 1604 to 1524; the page after it 984 to 886 |
| 25 s of sailing (`?empire=new&ready=fleet&seed=7`, W held) | 1954 to 1797 | | |

Runs of the same build lie up to 350 apart at 16 GB and 200 at the others. Three runs of the first batch alone and with one part each
gave more for the parts (the rows above) than the parts give together.

Third batch, on v167 (Mac on battery in Low Power Mode, load 10 to 99: a page's work takes about twice as long, and peaks are not to be
compared with the tables above). v167 told 4 GB, medians of 3: a new game with its film 1199, a saved dock town 1143, 25 s of sailing
1567, a big saved Empire 1402.

| | before | after | |
|---|---|---|---|
| A phone's sound bank: a group unused 60 s goes, not 180 (but the piano and the town's); the kraken's and the serpent's come with a boss, not with the helm; a fight's music at 32 kHz | some 460 s of sound at the helm, 50 MB | by count 9 MB less at the helm, a third less of a fight's music; peak 1283, 1325 to 1294, 1272 | kept by the count; the peak shows nothing |
| An item's own drawing is let go once the pools have it packed (what falls off a wall is made again) | big save: 41 MB of them held | 14 MB held; peak 1322, 1312, 1346 to 1387, 1350, 1295 | kept by the count; the peak shows nothing |
| Drawings of ruins let go after 30 s | 27 MB suspected | the same 27 MB: other meshes, the Colossus's body for some 12 of it | lost, taken out |
| Safari no longer made to look 25 s after the start (big save, 90 s) | page 829 at the end | 1162 | lost: the looks stay |

The big save's page going from about 575 to 829 some 50 s after the loader: not a leak. In four later runs held 60 to 95 s (v168) it stood at 780 to 840 from the start and
stayed there; let grow only a tenth between collections (JSC_*HeapGrowthFactor=1.1) it settles at 789 against 827, so
some 40 is garbage and the rest is held. No worker had a message when it grew. Why some runs held 575 first is not known.

Fourth batch, on v168 (battery, Low Power Mode, load 9 to 45), told 4 GB, page + graphics together at the peak, 3 runs each in turn:

| | before | after | |
|---|---|---|---|
| A phone draws, dresses and works out the world 44 columns round her, not 72, 80 and 120 (first only for one closed in the middle of a game; now all, so a page opened again is as light) | dock town 1552, 1550, 1491; big save 1424, 1503, 1594; 25 s of sailing 1806, 1812, 1775 | 1435, 1430, 1238; 1536, 1442, 1466; 1739, 1708, 1775 | kept: medians 120, 37 and 67 less; the same picture at a phone's size over the town, out to the chart, and at the helm at three distances |
| The tray asks what changed seven times a second, not every frame | 250 of the 2061 MB made and thrown away in 15 s at rest (Chrome) | not measured again | kept by the count; garbage hardly shows in the peak |
| The Colossus's near parts are unpacked when it is first seen near | 12 MB held by everybody | none till then | kept by the count |

Smoothness, 2560 by 1440, the same Low Power Mode, one run each:

| | before | after |
|---|---|---|
| A step of the sharpness: the page's shader was built in that frame, as the game starts two steps from the next one | 177 and 159 ms | 24 and 55 |
| The World Tree hit by a missile: a wave's town is worked out over more frames before it is written | worst 867, p95 200 | worst 367, p95 117 |
| The World Tree growing again (30 s after, 45 s before) | worst 250 | 117 |
| A missile on her own town | worst 117, 56 of 68 frames over 34 | 117, 23 of 91 |

Then, against the "after" above (one run each, load 9 to 40):

| | before | after |
|---|---|---|
| The World Tree hit: what fell looks a column up once, hashes 40 at a time, late pieces and the scorch over frames | worst 367, p95 117 | worst 150, p95 83 |
| The first building broken there, after the strike | 1133 ms | 700, behind the fireball |
| The World Tree growing again | worst 117 | 163, then 117 |
| A missile on her own town | worst 117, 23 of 91 frames over 34 | 83, 16 of 130; first broken 217 ms after the strike (650 in a run that took pictures) |

What the page holds, against v171 (6feb881c0): the big save 28 s after the loader, everything collected twice, MB, median and range:

| | before | after | |
|---|---|---|---|
| One mist field in the page, not three: beside it only the columns that differ while a light spreads or the picture eases | arrays 146 (139 to 150) | 134 (134 to 139) | kept: both textures read back off the card the same, byte for byte, exploring, a light spreading and after |
| A shape kept packed for the card lets go of the loose arrays it was packed from; read again, they are unpacked | arrays 134 (134 to 139) | 112 (105 to 134) | kept |
| Those two together, as sent (6 runs before, 3 after) | arrays 153 (147 to 166), the whole page 726 (695 to 776) | 113 (108 to 128), 664 (664 to 686) | the peak 1558 (1469 to 1697) and 1504 (1472 to 1523): within the noise |
| A district's lane, a boat's way and the land laid out, in tables their own size, not the map's | arrays 153 (147 to 166), 6 runs | 149 (139 to 153), 6 runs | not kept: 25 MB by the count, but most of such a table is never touched, and so was never held |

## What the page holds once settled (d3ed93419, the big save, 20 to 28 s after the loader)
The page process alone: 872 to 895 MB, 789 to 829 after a collection. One run for each figure; runs differ by 50 to 100.

| holder | MB | how it was measured |
|---|---|---|
| Compiled code: 7,784 functions, none by name over 1 MB but the many called `update` (4) and `step` (2) | 224 (163 in a second run, half a minute later) | the footprint before and after Safari was made to drop it |
| of it, the optimiser's second copies of busy functions | about 125 | the same with the optimiser off: 98 |
| Objects, maps and small cells (1.5 million; maps 41) | about 117 | the heap snapshot's own sizes |
| Tables as large as the whole map, 74 of them | 112 | live arrays counted by the code that made them; a page never touched costs nothing, so at most this |
| Smaller arrays, 15,000: mostly the shapes of things, kept in the page after they went to the card | 80 | the same |
| Dropped and not yet collected | 45 to 65 | the footprint before and after a collection |

The two workers together: 29. Not named: about 200 (text about 40; the rest probably half-empty blocks and WebKit's own).
The snapshot alone misleads: it finds 156 MB of arrays where 192 are held, as it leaves out those on a shared buffer.
The 64 MB buffer of src/core/rest.ts is among the live arrays but never touched, so it costs nothing.

Among the tables: finding a boat's way 12, the river field 12 (and 12 in the tile worker), the mist 13 (its field three times over) and the light masks 5, the
lanes' shore 7 (one whole map for each district), districts' own land laid out 8, water masks 7.

## What the graphics process holds once settled (v172, 962f12d5f, the big save)
Two runs, 468 and 538 MB. The game asks for 181; the rest was named by taking one thing away at a time.

| holder | MB | whose |
|---|---|---|
| The game's own buffers and textures, 181 asked for and what the driver rounds them up to | about 208 | ours |
| The interface's layers, which Safari draws at 3x: with the interface hidden the whole falls to about 420 | 40 to 100 | partly ours |
| Held only while frames are drawn, gone when they stop | about 80 | the driver's |
| The canvas and its spare copies | about 55 | the browser's |
| The graphics process itself, on an empty page too | 16 to 45 | the browser's |

Nothing here was made smaller: only the interface's layers are left to win, and they are the interface.

## Loading late: what it could win at most (v172, the big save, MB, medians of 3)
Measured before building a loader: builds with the systems left out altogether, the most that loading them late could ever save.

| build | its script | the page settled | the peak, page + graphics |
|---|---|---|---|
| as it is (one run done again: another browser had been counted in it) | 11.74 MB | 759 (758 to 763) | 1463 (1423 to 1491) |
| without the kraken's drawing | 11.73 | 766 (758 to 769) | 1487 (1474 to 1554) |
| without the drawing of all the fighting, the films, the races, the meetings at sea and the lighthouses | 11.31 | 724 (710 to 731) | 1571 (1474 to 1594) |

Not built. The kraken alone is 13 KB of script, as her shapes and flesh are shared with the race, the serpent, the ships and the gifts: nothing to
win. All of them together win some 35 MB settled and nothing at the peak, against a hitch to hide at each first meeting: Safari makes a function's
code only once it is called, so a system nobody has met costs little but its text.

## A lighter phone: each cut left out altogether (v177, 2026-12-27, the big save at home, MB)
The most each could win. Medians; runs in brackets. "Collected" is the page alone after a forced collection; "at the end" is page + graphics
28 s after the loader as it stands, garbage and all; the peak is page + graphics. High, not Auto. One run says little: the same build differs by 100 at the peak.

| left out | collected | at the end | peak |
|---|---|---|---|
| nothing (6) | 764 (735 to 769) | 1492 (1352 to 1531) | 1524 (1494 to 1590) |
| every moving system, 164 of them (3) | 590 (579 to 637) | 1067 (1062 to 1172) | 1245 (1210 to 1484) |
| that, and all the cuts of the world below at once (2) | 592 | 1062 | 1218 (1159, 1276) |
| pieces of the world over 90 columns from home (1) | 765 | 1481 | 1522 |
| the far world but for its coarsest tiles (1) | 757 | 1499 | 1589 |
| wonders built ahead at 44 columns, not 160 (1) | 774 | 1542 | 1549 |
| full detail within 20 columns, not 44 (3); the same picture at home | 747 | 1483 | 1625 (1578 to 1665) |
| people, small life, extra smoke (1) | 752 | 1384 | 1489 |
| the level Low (1) | 760 | 1404 | 1493 |
| the interface, hidden (1) | 748 | 1247 | 1544 |

The moving systems by group (2 runs each, their mean), and the points of moving things held for the card, 1.94 million with all:

| left out | collected | at the end | peak | points held |
|---|---|---|---|---|
| wonders, lighthouses, places, ruins, towns, nations, finds | 722 | 1295 | 1589 | 1.04 M |
| fighting | 727 | 1386 | 1527 | 1.64 M |
| ships and the port | 734 | 1406 | 1453 | 1.84 M |
| the sea | 758 | 1444 | 1607 | 1.83 M |
| the shared life (people, birds, weather) | 757 | 1431 | 1629 | 1.90 M |
| home, work, raids, sound, looks | 820 | 1529 | 1690 | 1.89 M |

So: holding less of the world wins nothing (it is streamed already). What moves is some 425 at the end and 280 at the peak, spread over every group;
the largest is what belongs to far places, nearly half of all the points, held while she is at home. Even with all of it gone the peak is 1.2 GB.

## Far places, on phones only (v178, 2026-12-27, the big save at home, MB)
v178 as it is, 3 runs: collected 777 (776 to 791), the page late 886 (781 to 910), graphics late 517 (498 to 518), peak 1606 (1490 to 1707).
With the far systems left out altogether: 729, 778, 484, peak 1470 (1409 to 1522). So the "up to 200" of the table above was mostly noise: on v178
the most to win is about 50 collected, 108 of the late page and 33 of graphics. "Late" is the median of the last 12 samples.

| what (one build, by turns, 3 runs each) | before | after |
|---|---|---|
| Moving things nobody sees are off the card, and back before the frame that shows them (src/render/parked.ts): 1.45 of 1.9 million points | graphics late 505 (496 to 506) | 454 to 468; page and peak the same |
| That, and far towers, ruins, reefs, foes' ships and the World Tree not made until she comes near (src/life/lights/late.ts) | page late 927 (908 to 959), graphics late 498 (496 to 510), collected 749 (739 to 785) | 786 (730 to 832), 460 (448 to 462), 729 (646 to 755) |
| The peak, both together | 1613 (1494 to 1620) | 1482 (1395 to 1634): the runs overlap, not claimed |

The price, in Chrome at a phone's size on the Mac (not on a phone): the worst frame as she takes the helm is 40 to 57 ms, against 29 to 35, as the
longship, a warship and the World Tree are made then, one a frame. Sailing to six lighthouses is no worse than before, and the film from the World
Tree to the Great Lighthouse has the same pictures. The solid blue blocks far off for some seconds are the far world's coarse tiles: v178 has them too.

## The first seconds (v179, 2026-12-27, the big save at home, MB)
She opens at some 830 + 455. Then, two to four seconds on, the page climbed 100 to 200 and fell back: seventeen handings-on of some ninety far
districts' shapes, worked out one on top of another behind the loader. Left out altogether: peak 1251 (1198 to 1253) against 1502 (1308 to 1614),
but her gold fell from 380 to 298 a minute: the rules count what stands on lit land out there. So, on a phone (src/core/rest.ts `Turns`): lit land and what is near
first and at once; the rest three at a time, a wonder's alone, each turn once Safari has let the last one's scraps go; past 300 columns not till
she is at the helm or has the chart before her; the land tools' island last.

| 3 runs each by turns, watched till the last is done | before | after |
|---|---|---|
| peak, page + graphics | 1400 (1392 to 1616) | 1346 (1337 to 1363) |
| the page 5 to 9 s from the start, highest | 927 (897 to 965) | 799 (788 to 799) |
| settled | the same | the same |

Not kept, or not so: a wait after every handing-on seemed to win 200 (1181 to 1231), as the work had only moved past the end of the measuring; every
fourth or eighth, or once after the loader: 1184 to 1584, nothing. Graphics stand at 600, not 460, for some seconds in about half the runs, old and
new: the game holds 100 to 118 on the card all the while, the rest is the browser's own.
Now the highest is the moment the loader goes: some 865 + 460.

## The moment the loader goes (v181, 2026-12-27, the big save at home, MB)
Tried: the loader stays while Safari clears the scraps, on a phone only. Three runs each by turns, watched 6 s after the loader; machine load 6 to 7.

| she waits | the page alone, highest | page + graphics, highest | the loader goes at |
|---|---|---|---|
| nowhere (v181) | 846, 850, and 762 in a slow first run | 1339, 1329, 1218 | 3.5, 3.4, 5.2 s |
| after the first town is dressed, about 1 s | 851, 850, 863 | 1275, 1304, 1295 | 3.4 to 3.7 s |
| and again after the first picture, 0.4 to 0.6 s | 831, 820, 813 | 1375, 1266, 1376 | 4.3 to 4.6 s |
| and twice before the town is dressed | 943, 808, 852 | 1413, 1324, 1394 | 3.5 to 5.5 s |

Not kept: no wait lowers the page beyond the noise, and page + graphics follows the graphics' own jumps (447 to 603).

Smaller or reused arrays: not built. What the page was made of at its highest (four more runs, two of them with the first wait): objects 544 to 633,
arrays 132 to 167, compiled code 49 to 62. Collected, the same four hold arrays 115 to 131 and objects 499 to 524. So the arrays that go again are
some 35 at the most, though hundreds of MB of them are made: most of a table as large as the map is never touched.
In the two of those runs without a wait the highest was 18 and 73 above the end of the run. What is left is what the game holds, not the opening.

## At the helm (v181, 2026-12-27, the big save, MB): the highest of all now
She opens, lies at home 8 to 12 s, takes the helm, stays or sails to two lights near by. Six runs of v181, load 7 to 11: the page goes from 715 to
790 up to 1039 to 1277, and page + graphics to 1582 to 1785, against 1218 to 1375 at the opening. Once all scraps were cleared (2 runs) the page held
106 and 188 more than at home, nearly all of it objects: the plans of some 60 districts, not 18, and the land tools' island being made ready.
The rest is scraps: in Chrome 719 MB were made in the first 1.5 s, against some 140 a second at home; 196 of them by the World Tree.

| 3 runs each by turns | before | after |
|---|---|---|
| The World Tree finds which bone each of its 422,400 places goes with without a list for each (130 of the 719): the page's highest in the first 3 s at the helm | 1096 (1067, 1096, 1106) | 1002 (870, 1002, 1030) |
| the page's highest over the whole 12 s | 1148 (1084 to 1269) | 1101 (1086 to 1167): the runs overlap, not claimed |

The same places go with the same bones (compared with the old way, four sizes of tree). What rules the peak now is a second climb some 5 to 8 s after
she takes the helm.

Then what comes in during that climb, 3 runs each by turns, a 12 s stay at the helm:

| | the page's highest | 12 s after she takes the helm |
|---|---|---|
| as it was | 1111 (1094 to 1153) | 1002 (941 to 1028) |
| the island not made ready for the land tools at sea | 1120 (1078 to 1154) | 948 (941 to 963) |
| nothing past 300 columns made at sea | 1067 (1055 to 1069) | 924 (919 to 932) |
| both: the most to win, but the wonders far off are gone | 986 (912 to 1038) | 910 (888 to 916) |

Kept: both, but a wonder is still made at any distance, and all is when she flies high. 3 more runs each by turns:

| | before | after |
|---|---|---|
| the page 12 s after she takes the helm | 1015 (989 to 1020) | 910 (899 to 935) |
| the page's highest | 1111 (1103 to 1171) | 1074 (1013 to 1145): the runs overlap, not claimed |

Pictures in Chrome at a phone's size, eight ways round from the harbour and four from each of two places out at sea: the same.
Measured with a trial switch; the version kept was built for the sea pictures, not measured again, and the rule for flying high came after it.

Then a wonder too waits past 300 columns, as the coarse shape Platform 38 gave it, and what is far and not made yet (towers, ruins, ships, a reef,
the World Tree) is made 0.1 s apart in view and 0.5 s out of it, not 12 and 50 ms. On top of the two above, 3 runs each by turns:

| | the page's highest | page + graphics, highest |
|---|---|---|
| before | 1085 (1038 to 1152) | 1588 (1548 to 1661) |
| the wonders wait | 1026 (994 to 1062) | 1535 (1487 to 1555) |
| made further apart | 1067 (1035 to 1085) | 1572 (1546 to 1589) |
| both | 989 (964 to 1010) | 1493 (1464 to 1511) |
| the same save with all the sea discovered: before | 1095 (1088 to 1138) | 1598 (1598 to 1653) |
| both | 967 (940 to 985) | 1478 (1441 to 1483) |

**All of it together, as committed (d37b23c8e), against v182 without it**, 3 runs each by turns:

| | v182 | with it |
|---|---|---|
| page + graphics, highest | 1747 (1701 to 1809) | 1488 (1461 to 1533) |
| the page, highest | 1234 (1186 to 1292) | 988 (959 to 1029) |
| the page 12 s after she takes the helm | 1148 (1103 to 1148) | 877 (870 to 923) |
| the opening, highest | 1287 (1256 to 1341) | 1332 (1328 to 1367): not touched here |

In Chrome at a phone's size: the worst frame as she takes the helm 58 and 61 ms, was 58 and 69; sailing to six lighthouses no worse. The same pictures
of the World Tree, the Upside-Down, the Star Fortress and the Great Lighthouse from 240 to 560 columns, sea discovered and not, and the first
14 s at the helm. An eye raised high still has the whole world made: 7,181 pieces at the helm, 12,240 from there. The helm is still the highest, some 160 over the opening.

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
