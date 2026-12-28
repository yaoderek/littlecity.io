# Wonders 02: you know what to do

Derek, 2026-12-27: "the upside-down city seems to be unconquerable, or really difficult to figure out how to conquer... as well as with other monuments, it should be intuitive where and how to conquer a specific monument... when you enter the monument, like, destroy XYZ, it should be very obvious what to do and where to do it."

## What was wrong (read, not played)
- Every light was lit with E only within 6 columns of one hidden spot, nothing drawn there; at the Upside-Down City it is under the overhang, 11.7 columns from its landing stage. The World Tree and the Sky Village the same.
- Lighting an unguarded wonder never counted as conquered. The Missions named one light and pointed at it in another's waters.
- After the last gun nothing brought her to the light: a place could be won and left dark. The Iron City's last pin was on its middle.
- With no gun, or too weak a hull, the three great fights never woke and nothing said why; nor did the Great Lighthouse asleep.

## One rule for all
1. **Winning lights it.** The last gun, chain or bell done, its light comes on by itself with its film and reward. Old saves won and dark: as she next comes near.
2. **The unguarded** (World Tree, Upside-Down City, Sky Village; the Great Lighthouse once six are lit): "Light it", E, from anywhere close round them, their dock too, for any ship. They count as conquered: title and map.
3. **On arrival**, after the film, one short line: the Missions' first row while she is in its waters, its reward beside it.
4. **Where**: everything still to be shot is marked in the world all the time she is there, one quiet mark for all wonders, gone as each falls; the row counts them.
5. **If she can't yet**: what she needs ("Bring a ship with guns", "Light 6 wonders first: 2 of 6").

Platform 37 makes the Drowned Cathedral's light come from its bell; Fighting 46 reworks the Iron City. This order's rule and mark, their fights.

## How it is made
- `src/life/lights/fighting/wonder-task/`: the rules (what is to be done at the wonder whose waters she is in; lighting a won one), the show (the row, the marks), the lines.
- A fight says its own words through `WonderFight` (`../wonder-fights/fights.ts`): `says`, `hint`, `count`, `marks`, `lightsAfter`. A new wonder needs nothing else.
- `src/empire/lights/lighthouses/around.ts`: how near is near enough (14 columns past its edge).
- A Missions row may be `first`, `gives` something, and stand `instead` of another (`src/life/lights/todo.ts`).
- Scenes: `light-upside-down`, `two-guns-left`.
