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

Lines 1, 2 and 3 are done and committed, one commit each, and line 4's checks have all been run.

**What changed.**
- The first night's two (`landfall.system.ts`, `fire-circle.show.ts`, commit 98cbe665). On the first night the landing's two go to the fire as dusk begins. They sit side by side on the circle's logs until dawn, then go back to what they were doing. A roof put up after dark does not call them off. The first block's timing (06a4) is unchanged: dawn after the last spar is where it was, as the landfall tests show.
- Windows by who is home (commit 37bb00f3). The one line in `window-light.behaviour.ts` now reads `isOccupied(ctx.stage, home) ? empireLight(time) : OFF`, and only in an Empire. The fire circle calls `setOccupied(stage, house, false)` for each sitter's home as they sit, and `true` as each one walks in through their own door. While the landing's two are at the fire, the first night's roof stays dark the same way. Every home with nobody out is lit as before, island homes included. Free windows keep their own hours.
- The lamplighter (`src/life/lights/home/moments/lamplighter/`, five files, commit 82a630de).
  - From the first dusk after the Flag she walks from her door along the paths to the town's lamps within 18 columns of the landing's fire, taking the nearest one next, up to 24 lamps.
  - At each lamp she stands to its screen side, raises her pole to its head, and the lamp catches as she touches it.
  - Lamps on her round stay dark until she comes. Lamps in other towns keep their own hours.
  - Where there are no lamps, she lights a lantern on a short post beside each door.
  - Late in the night (at night progress 0.7) she walks the round again and puts each one out. The 45 s dawn is too short for a whole round, so this round starts late at night and runs on into the dawn. Until she reaches a lamp, it burns through the dawn.
  - She claims 'paths' in the moments deck, pays nothing and saves nothing.
  - The only change to the lamps themselves is in `src/life/dusk/lamps.system.ts`. It adds `byHand(stage, ids)`, `putOutLamp` and `lampsOf`, and only the lamplighter calls them. With `byHand(null)` the lamps keep their old timetable, so Free is unchanged.
  - Her name is in nine languages (`lamplighter.lines.ts`) and in `docs/empire/glossary.md`.

**Prepared scenes.**
- `ready=fire-circle` is the first night, with the landing's two at the fire.
- `ready=fire-circle-town` is the grown town's circle, with windows going dark and coming back.
- `ready=lamplighter` is the chapter 2 town after the Flag, 24 s into dusk, with her round under way, zoomed on the plaza.

**Pictures** (`.context/home-08e/`, 1440x900, each opened):
- `first-night.png` (crop `first-night-crop.png`): the landing's two side by side on their logs at the fire, first night.
- `windows-dark.png`: the circle full, its homes' windows dark, the other homes lit.
- `windows-home.png`: half have gone in and their windows are amber again; the rest are still dark.
- `half-lit.png` (crop `half-lit-crop.png`): she stands beside a lamp with her pole raised to its head as it catches; lamps behind her are lit, lamps ahead are still dark.
- `all-lit.png`: the round done, all 11 of her lamps lit (99 s in).
- `dawn-out.png`: late in the night she has her pole at the left lamp, and the plaza's lamps behind her are already out. A probe read the lit count falling one lamp at a time (9, 8, 7, 6).
- `door-lanterns.png` (crop `door-lanterns-crop.png`): the no-lamps case, with lantern posts by the doors and some already lit. It was taken with a temporary probe that hid the lamps, since every prepared town has lamps; the probe is removed.

**Tests run** (targeted, via turn.sh heavy):
- `src/life/lights/home`, `src/life/dusk`, `src/empire/lights/home` and `src/life/lights/landfall.test.ts`: 33 files, 179 tests passed.
  - New tests: the first night's two (landfall.test.ts), windows by who is home (fire-circle.windows.test.ts), and lamplighter.test.ts.
  - lamplighter.test.ts covers the rules (dusk, paths, not before the Flag, saves nothing), the lamps by hand (dark until lit, burning through dawn until put out, the rest on their own hours, `byHand(null)` restoring the timetable), her round (within reach, nearest next, none far away, lanterns where there are no lamps) and the scene.
- every-scene seed 7 parts 3, 4 and 5, which hold fire-circle-town, fire-circle and lamplighter: passed.
- Typecheck is clean, and eslint is clean on every file I changed.

**Free line:** `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged.

**Asks:**
- The fire circle's logs lie round the fire like spokes, pointing at it, and some sit out on the sand away from the seats (visible in `dawn-out.png`). They would look better laid tangent to the ring.
- Only the fire circle sets occupancy. Settlers out at work or walking the town at night still leave their home lit. A general "who is out" from the crowd would make the windows truer.
- At the default zoom a lamp's lit glow is small, and the lamplighter's lighting reads best zoomed in (the scene opens at 4.6). A slightly larger lit halo on Empire lamps would carry her work at normal zoom. This is for the lamps' owner.

## After the merge (director, 2026-12-14)

Merged into lights/main. The Free line held. Typecheck and eslint clean; the home, dusk and home-rules tests pass (167); every-scene seeds 1, 7, 12 and 23 pass (seed 7 failed once while Fighting 06c merged under the run, and passed again on the merged trunk). Seen: `first-night.png` (the two at the fire), `windows-home.png` (some dark, some lit), `half-lit.png` (the lamplighter mid-round). The Asks (logs like spokes, settlers out at work leave homes lit, the lamp glow small at the default zoom) go to the board as small cards.
