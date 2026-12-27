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
