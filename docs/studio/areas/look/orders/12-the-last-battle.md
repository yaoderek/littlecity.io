# Look 12: the last battle

Order: `docs/studio/areas/wonders/orders/03-the-last-battle.md`. Three pieces: the ending, the air of the battle, the shield's glass.
**The ending is built. The other two are held, not begun**: Derek turned the drawn fortress down and the place is laid out anew (2026-12-29).

## The ending

E at the tower's foot, and nothing is said: no card, no words, no bars. 52 seconds, skipped like the other films, one line of one camera.

| seconds | |
|---|---|
| 0 to 9 | up from her own view as the day goes down; every light is out |
| 8.8 | the lamp takes |
| 11.9 to 35.4 | one ring of gold light goes out over the whole chart, the view behind it; the sea it has passed is teal again, each lighthouse and town lights as it is reached, the mist goes back with it |
| 29 | she and her ships are home (out of sight) |
| 35 to 52 | dawn over the beach the game began on, and the lit tower on the horizon; the builder's view |

- `src/life/lights/films/ending`: `beats.ts` the clock, `path.ts` the camera, `lights.ts` the towns' windows, `ending.film.ts` the film.
- `src/render/light-ring.ts`: the ring, told once a frame. The page draws it (`shaders/composite.ts`), the mist's front is held to it, lamps wait for it (`litBy`). Not told, nothing changes.
- **It knows of no wall, gate or citadel**: only the lighthouse's middle and its lamp's height (`MID`, `TOWER.lamp`), and her own view. It goes up over whatever stands there before it goes in. Anything taller than the lamp close round her would be flown through.
- Music: `public/music/empire/ending.mp3`, made to the film's clock. A beat moved needs `tools/music/ending.py score`, `mix`, `ship` again.
- Less motion: one still moment, and she is home. Seen again from the Almanac it moves nobody.

Mended on the way, for every high view: the chart's square end showed as a ruled line across the sea, and far water lay in stripes by night.

## Looking at it

Scene `last-light` (`&at=`, `&off=`: where she lies). `tools/film/ending.mjs`: pictures at any second, `--live` its frame times, `--skip 6`.
