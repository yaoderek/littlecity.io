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

**What changed.** One rule (`src/world/stands.ts`): a block with nothing under it, and nothing standing beside it to hold it, comes down, and so does all that stood on it. One helper for whatever is drawn apart from the blocks (`src/life/mischief/drops.ts`): `stand` (a thing on its blocks), `Footing` (a show's own pole, banner, brazier), `fall` (a thing already drawn), `line` (hung between two ends). What falls lies there as long as the ruin does; mended, it stands again. Empire only, nothing saved.

**Every drawer looked at**
| Drawer | Now |
| --- | --- |
| Flag blocks, trees, gun blocks | tip over, fall whole, lie where they land; a flag stands again by itself once what is under it is mended |
| Blocks with nothing under them; brackets and pillars | fall as the rubble does; the brackets go |
| Chimneys, finials, roofs (part of a house's own drawing) | break with their house, as before |
| Signs, awnings, lamps, weathervanes, bells, mill caps and sails, door leaves, water wheels, pots, statues, roof trees | fall (`fittings.ts`) |
| Laundry, bunting, festival lights | one end gone: swing down from the other; both: fall |
| Paving, turf, fences and low walls on a roof, and what stands on them | a slab or a length of each falls; garden plants just go |
| Smoke, window lights, lamp beams, jets | end at once |
| Birds, people, garrison | as before: they fly up or run |
| Iron City: stacks, cranes, clocks, gate bridge, portcullis, smoke | fall; smoke stops |
| Lookouts, outposts, towns' banners | brazier, pole and banner fall; put up again when mended |
| Her shipyards (stacks, crane, forge, sail, timber, slipway) and boatyards | fall with their dock or roof |
| Towns' pier guns | fall with the pier |
| Floating Isles: falls, rope bridges | the water stops; a bridge swings down from the end that holds |
| First lit window | dark once its house is in ruins |
| Port cranes, containers | already had falls of their own; not touched |
| Nations' places, finds, ruins to mend, camps' boats and chest, wreckers' rock, fallen tower, settlers, ships, sea life, weather | stand on the ground or float: nothing under them can go |
| Great towers and monuments | Fighting 38's; not touched |

**Not done**
- Mooring ropes and their posts stay when the dock under them goes.
- The town games' own things (supper tables, stalls, wedding arch, hulls on Free's slipways) do not ask.
- People may still walk over a roof whose paving has fallen: the walking map does not know of ruins.
- The Free game has the same hanging. Left as it is: the fix changes its digest.
- A street's small things past 130 pieces lying at once go into dust, as do all things past 320.
- If a blast is undone within a second or so, a sign may stay away until its district is next dressed.

**Numbers.** Iron City, 2560x1440, the same blast (size 1.6 at the stacks), 6 s. Runs of the same code differ a good deal: other work was on the Mac.
| | frames over 50 ms, each run | worst, each run |
| --- | --- | --- |
| old code | 5, 3, 1, 19 | 283, 183, 67, 100 ms |
| now | 4, 5 | 200, 133 ms |

Blocks left hanging after it: 85 and 9 on the old code (first two runs), 0 now. The town, a lookout and `tower-falls` at 1440x900: none over 34 ms. `missile-fleet`: 0 to 2 over 50.

**Films** (`tools/fall-film.mjs`, 8 a second): Iron City stacks and gate, town, lookout, `tower-falls`, isle and its bridge. Not filmed: an outpost, a town's banner, her shipyard, a pier gun, laundry swinging, mending afterwards, an old save opening (a test covers its blocks). Never flown by hand with the missile.

**Tests.** `src/world/stands.test.ts`: a blast brings down a stack of marble, house and flag and leaves its neighbour; an old save opens with nothing hanging.
