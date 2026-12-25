# Fighting 39: nothing hangs in the air
Derek, 2026-12-25, after flying missiles into cities: "flags and other objects don't drop when the building below them is destroyed."

## Why
A blast breaks blocks (src/life/mischief/engine.ts, src/world/damage.ts) and the drawing breaks each structure's own mesh (src/gen/damage). What stands ON a building is drawn by others, each by its own rule, and most never ask whether what is under them still stands:
- flag blocks (`kind: 'flag'`; engine.ts line 211 even skips them);
- what the rules dress a roof or wall with (src/rules/decoration, e.g. D13 flags; chimneys, finials, signs, awnings, lamps, roof gardens, laundry lines, bunting between houses);
- what the shows stand there (towns' and guarded places' flags, the ironworks' stacks and cranes, cannons, gulls sitting on ridges, people on roofs and walls, smoke, lights in windows, beams of lamps);
- blocks left with nothing under them (upper storeys, bridges, stairs, walls' walks).

## What should happen
One rule for all of it: **when what it stands on goes, it falls.** Not vanishes, not hangs.
- It drops from where it was, as the support breaks: a flag's pole tips over and flutters down, a chimney falls in bricks, a crane buckles, a cannon tumbles, lines and bunting go slack at the broken end and swing down. It lands on what is there, with a little dust or a splash, and lies there as wreckage as long as the ruin lies; mended with the building, it stands again.
- A block with nothing left under it and nothing solid beside it to hang from falls as the rubble does.
- Smoke, light, birds and people let go at once: smoke stops, lights go out, gulls fly up, people are blown or run as today.
- Hundreds may fall in one blast: near and large ones fall properly, small far ones go into the dust together. Shared meshes, a cap, a pool. No frame over 50 ms at 2560x1440 at the Iron City beyond what today's blast costs.

Build it as one helper a drawer asks ("does what I stand on still stand? else hand my mesh over to fall"), then go through every drawer in Empire and use it. List in the Result each one looked at. Leave no exceptions unsaid.

## Limits
- The Free game: its digest does not change. If the same hanging is there too, fix it only if the digest stays; else say so.
- Saves: nothing new saved; an old save opened with ruins shows no hanging thing. What the player built and its mending are as today.
- Fighting 38 (workspace halifax) is at work on the great towers and monuments (parts/lights/great, lighthouses/towers.show.ts, sea/missile/pilot.ts `spared`): leave those files to it. Your rule covers what stands on built wonders once it lets them break.

## How to work
First see it: `?empire=new&ready=missile`, fly into the Iron City, and `missile-fleet`, `town-bombarded`, `tower-falls`; film before and after at 8 a second. Pictures only through `tools/turn.sh gpu`, one at a time, no visible window. Few tests: the rule itself, old saves. `tools/check.sh src tools tests` runs everything in about three minutes.
Report as soon as flags, chimneys, cranes and hanging blocks fall in the Iron City and a town, with the commit; I publish that; then do the rest.

## Result
