# 08e the evening: the first night's two, windows going home, the lamplighter            (core)
Model: Opus   Branch: studio/home/08e-the-evening   From: lights/main at the 08b merge or later
Starts: now. Browser: yes, port 5349 (Fighting 06c runs beside on 5350). About 110 turns: stop at 140, Result written.

## Why
Home 08 and 08b made the fire circle and the tide (read both Results). Three evening pieces are left: on the first
night only one settler sits at the fire (the landing's two go off for spars); every Empire window is lit all night
whether anyone is home; and nobody lights the lamps. Derek wants a town that is visibly alive.

## What the player gets
The first night, the two who came ashore sit together at the fire. On later nights, while the town sits round the
fire its windows are dark; as each family walks home their window warms amber, one by one. After the Flag, at dusk a
lamplighter walks the paths with a pole and lights each lamp in turn, and at dawn puts them out the same way.

## Done when
Seen at 1440 × 900, every picture opened, in `.context/home-08e/`. A commit after each line.
1. **The first night's two** (`landfall.system.ts`): from dusk of the first night until dawn, the landing's two sit
   at the fire (the circle's seats), then go back to what they were doing. The first block's timing (06a4) must not
   move: dawn after the last spar stays as it is. `ready=first-night` or the scene that shows it. `first-night.png`.
2. **Windows by who is home.** You may change `src/life/dusk/window-light.behaviour.ts` by the one line 08b names:
   in an Empire, `isOccupied(ctx.stage, home) ? empireLight(time) : OFF`. The circle calls `setOccupied` as people
   sit and go in (`src/life/dusk/occupancy.ts`). Every home with nobody out is lit as now: no home dark all night
   by mistake (island homes too, 12c). The Free line must not move: this file is shared, so check it after.
   `windows-dark.png` (the circle full, the windows dark), `windows-home.png` (half gone in, half lit).
3. **The lamplighter** (`src/life/lights/home/moments/lamplighter/`, the moments slot's five files, `ready=lamplighter`):
   from the first dusk after the Flag, in a town with paths, she walks the paths from lamp to lamp, raises her pole
   and each lamp lights as she touches it (the lamps are dark at dusk until she comes); where there are no lamps she
   lights a lantern at each door. At dawn she walks round again and puts them out. She claims 'paths' in the moments
   deck, pays nothing and saves nothing. `half-lit.png`, `all-lit.png`.
4. Targeted tests (`src/life/lights/home`, `src/life/dusk`, `src/empire/lights/home`), every-scene for your scenes
   by seed, typecheck, eslint on your files, the Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
`src/life/lights/home/moments/`, `landfall.system.ts`, the one line in `window-light.behaviour.ts`, the lamps'
on/off in an Empire only.

## Not in this order
The storyteller (08c). The bell's ringing picture (needs a boat coming in: a later card).

## Result   (the builder fills this in, then stops)
