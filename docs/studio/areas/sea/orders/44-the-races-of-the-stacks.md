# Sea 44: the races of the Stacks

Derek, 2026-12-25: "Like boat races, but they are too close to the spawn area, and they should probably have their own region of the map. Like every region of the map should
really have one thing it's like specialized in … I want the boat races to really fill out like the area with like the mountains, like the irregular rock formations … not one race,
but like multiple races there and also like have a start point with like a dock or something that you would encounter, and then some of the races they should actually be like
challenging. Like right now, the opponent is way too slow, way too easy, and then it should actually possess some … difficulty, require good navigation and sailing. There
should be like maybe some races where you have to actually fight an opponent or like avoid environmental hazards like falling mountains, falling rocks, or like krakens, et
cetera. It can be kind of scripted, which would be good. But as long as it's fun and engaging."

**The place.** The Stacks (`ready=stacks`, about 640,870: karst towers out of green water) become the racing waters. The race off her Boatyard goes (its buoys, the Heron's
berth; wins already made are kept). In their midst, on the way in, a racers' dock she comes upon: a jetty on a rock, bunting, moored rivals, a board of the races, people
watching. Named on the map; a pin once seen; the Shop's race line and a Mission send her there once she owns a fast boat. E at the dock opens the board: each race with its name,
length, danger, prize, her best time and medal.
**The races: six, each a different thing to be good at**, laid by hand through the real rocks (add arches, gaps and chutes where a course wants one; old saves load):
1. *The Needle's Eye*: a first, honest race, tight arches. 2. *Rockfall*: ledges crack, dust and a shadow say where, then the rock comes down; the way through changes each lap.
3. *Running Fire*: two armed rivals; guns and gear allowed; sinking or outsailing both count. 4. *The Maw*: a kraken wakes under the course: arms rise by marks, the gap closes
behind. 5. *Whirlwater*: currents and whirlpools that throw a good line forward and a bad one back. 6. *The Falling Mountain*: the last: the great stack leans, splits and
comes down piece by piece behind and before her as she runs the gorge. Scripted, the same beats every time so it can be learnt, each beat told 1.5 s or more ahead.
**The rivals.** Three to five a race, each a named captain with her own boat and way of sailing (one cuts corners, one rams, one is best in the straights). They sail real lines with real
hulls: no passing through rock, ship or one another, no invisible catching up. The first race is won by a fair player in two or three tries; gold in the last needs a fitted boat
and a learnt course. The Heron as it was is far too slow: measure a scripted good line for each course and set bronze, silver and gold at about 85, 95 and 102% of its pace.
**Feel.** 60 to 100 s each. Count of three, a gun, crowds on the rocks; next buoy marked plainly on the water and the small map; place (2nd of 5) and time; slipstream behind a rival;
a fast restart (one key) and a clean way to give up. Damage from hazards slows and hurts but never costs her the ship for good in a race. Prizes: gold, a trophy pennant on her
mast for each gold medal, and for all six golds a racing hull that is hers alone.
**Also**: a one-page note, `docs/studio/areas/world/one-thing-each.md`: every region of the map, the one thing it is for now or should be, as a proposal for the director. No building.
**Check**: tests that every course is sailable by each boat that may enter and that no rival touches rock; a scripted sail of each race; 60 frames a second at 2560x1440 at the
Falling Mountain; still clear on a phone. Scenes `races` (off the dock), `race-1` ... `race-6` (at the start line). First report: the dock, the board and races 1 and 2, playable. Then the rest in twos.

## Result: first delivery (2026-12-24)

**In**: the racers' dock (jetty, bunting, moored rivals, people who cheer whoever goes by), its board, races 1 and 2. Named on the helm's small map and the big map once seen; a
Mission and the sloop's line at the yard send her there. The Boatyard's race is gone, wins kept in the save as `old`. Scenes `races`, `race-1`, `race-2`.

- Everything solid of a race (jetty, boats, fallen rocks) is a hull, never land: no saved sea is re-laid.
- Rivals are sailed by the helm's own step in the same wind (`race/pilot.ts`); nothing hurries one that has fallen behind. Home, they lie to off the line.
- *The Needle's Eye*: 2 laps, three arches. A sloop's good line alone is 72 s. In the field, at full pace it wins (70 to 72 s); at 70 to 90% it is mostly second (81 to 97 s).
- *Rockfall*: 3 laps, nine rocks by how far along she is. Good line 76 s; second lap the gap shuts and the buoys lead round.
- Medals: Needle 1:24.7 / 1:15.8 / 1:10.6, Rockfall 1:29.4 / 1:20.0 / 1:14.5. Damage of a race is mended after it.
- The view swings behind her at the start (`HelmJob.behind`) and after that is the mouse's alone, as Derek asked for the helm.

**Not in**: races 3 to 6 and their scenes, the hull for six golds, 60 fps at 2560x1440 at the Falling Mountain, a real player's hands on it.
