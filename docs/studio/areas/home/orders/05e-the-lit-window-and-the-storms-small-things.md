# 05e the lit window, and the storm's small things            (fix, by eye)
Model: Fable   Branch: studio/home/05e-the-lit-window   From: lights/main with 06a merged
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
