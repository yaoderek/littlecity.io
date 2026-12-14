# 05e the lit window, and the storm's small things            (fix, by eye)
Model: Opus   Branch: studio/home/05e-the-lit-window   From: lights/main with 06a merged
Starts: after 06a has merged (the same files). Beside no other Home order. Browser: yes. About 60 turns.

## What the player gets
The first roof's window is plainly lit when someone is home, by day as well as by night, and the storm
that opens the game has nothing in it that should not be there yet.

## Done when
Seen in the built game at 1440 × 900, pictures in `.context/home-05e/`:
- **The lit window by day.** At the town's own zoom the first roof's window reads as lit and warm at
  noon, at dusk and at night (`05e-window-noon.png`, `-dusk.png`, `-night.png`), on seeds 7 and 1. Free
  build's windows are exactly as they are (`src/life/dusk/window-light.behaviour.ts` is Free build's:
  the Empire's light is laid beside it, not in it).
- **The fire's light follows the fire.** The warm light in slot 0 is lit when the landing's fire is
  (`landfallOn().lit`), not whenever it is dark; the storm no longer nulls slot 0 each frame.
- **Nothing on the sand before she strikes.** The wreck's crates and timbers are not seen in the storm's
  flashes; they are there from the strike on. `05e-flash.png`, `05e-after.png`.
- **Her bow clears the sand** at the last flash on seeds 1, 7, 12 and 23.
- **The town is never on the page before the film.** The veil starts with the page, not with the
  film's chunk (one line in `src/app/lights.ts` is yours for this).
- Targeted tests (`src/life/lights/opening`, `src/life/lights/shore`, `src/render/warmlight.test.ts`),
  `src/ui/lights/lights.e2e.test.ts`, typecheck and eslint on your files, the Free build line unchanged.

## Yours to touch
`src/life/lights/opening/**`, `src/life/lights/shore/firepool.system.ts`, `src/ui/lights/firelight.ts`,
a new Empire-only file for the window's light, the one line in `src/app/lights.ts`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). The Results of 04b and 05d.

## Not in this order
The guide. The door's light on grass (left as it is). Any change to the storm's length or its course.

## Result   (the builder fills this in, then stops)

Done, with one gap: the dormer's window.

- **The lit window by day.** Done for the first roof's wall windows. In an empire the new `src/life/lights/firstwindow.system.ts` lays a self-lit lamp-gold pane (`GRADE.lamp`) just proud of the first house's glass, under its bars, once its people are home (`litHeld`, or the landing done). It grows from the pane's middle over 1.4 s, and when the night lights the glass itself (glow ≥ 0.9) it hands over to the glass in the same gold. Free build's `window-light.behaviour.ts` is untouched. On seeds 7 and 1 the wall windows are plainly gold at noon, at dusk and at night. **Gap:** a dormer's window (`dormer.part.ts`) has no socket because the part returns no anchors, so it stays blue glass by day and lights at dusk as before. The round gable light in `rooftop.ts` is drawn inside the roof and has no socket either. Lighting those would mean giving the part an anchor and the plan a socket, which is outside this order.
- **The fire's light follows the fire.** Done (`firepool.system.ts`: slot 0 and the pool follow `landfallOn().lit`). This adds an import cycle firepool ↔ landfall, which is harmless at runtime.
- **Nothing on the sand before she strikes.** Done in `landfall.system.ts`, which was outside the touch list: the wreck's pile and spars are hidden until the strike. The storm is now the game's own world, so this was checked there: at 6.8 s the sand is bare.
- **Her bow clears the sand** on seeds 1, 7, 12 and 23. Done in `course.ts` (`BOW_REACH = 1.65`, `hullAlong`; the course itself is unchanged), with a test in `course.test.ts`.
- **The town is never on the page before the film.** Done. The one allowed line in `src/app/lights.ts` puts an `opening-veil` div on a fresh boot, and `film.ts` takes it over. There is no separate film chunk any more, but the page could still show the town for a frame before the storm's night came down, and the veil covers that.

Pictures (in `.context/home-05e/`): `05e-window-noon.png`, `05e-window-dusk.png`, `05e-window-night.png` (seed 7); `05e-window-day-s1.png`, `05e-window-dusk-s1.png`, `05e-window-night-s1.png` (seed 1); `05e-flash.png` (openingAt=6.8, just before the strike: the ship in the channel, the sand bare, the fire's stones unlit); `05e-after.png` (openingAt=9.5: the wreck, her crates, the fire lit and glowing).

Tests: typecheck and eslint on changed files passed. Targeted vitest passed: `src/life/lights/opening`, `src/life/lights/shore`, `src/render/warmlight.test.ts`, `src/life/lights/firstwindow.test.ts`. `src/ui/lights/lights.e2e.test.ts` 2/2 passed. `npm run perf:edit` within budget. The Free line still prints 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.

Traps: `film.test`'s `document` stub has no `querySelector`, so `film.ts` checks for it with typeof. A window's pane sits at socket z -0.0301 (the glass is at -0.031, the bars at -0.028); round windows sit at +0.0049.

Asks: should the first roof's dormer window also be lit by day? That needs `dormer.part.ts` to give a `window` anchor and the plan a socket for it (a world-shape change, with no-throw and before.test to rerun).

## After the merge (director, 2026-12-14)
Merged. Free line unchanged, typecheck and eslint clean; opening, shore, warmlight, firstwindow, no-throw 001-010
and every-scene seed 7 (17 files, 89) pass. Seen on the preview: `.context/director/d-05e-storm.png` (only her
boat in the storm, nothing on the sand), `d-05e-noon.png` (`ready=first-sale`). The dormer and gable windows unlit by
day: a card if Derek asks for them.
