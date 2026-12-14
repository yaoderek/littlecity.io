# 06b the keeper's hut            (fix card, by eye)
Model: Opus   Branch: studio/lighthouses/06b-the-keepers-hut   From: lights/main at 3e8df40f or later
Starts: now. Browser: yes (one of two; Sea 16g runs beside on 5342). About 50 turns: stop at 70.

## Why
Firstlight's hut (`firstlight.show.ts`) reads as a black box on a dark plinth in `ready=firstlight` (seed 7), and the
relight pill covers its roof. See `.context/director/d-firstlight.png` and `d-firstlight3.png` in `wt-lights`.

## What the player gets
Beside the dead tower a small weathered keeper's hut, plainly a little house with shut shutters and a door, standing
on the tower's own ledge in view from the usual camera, never behind the tower; the stack of blocks beside it.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/lighthouses-06b/`. A commit after each line.
1. **Look first**: `ready=firstlight` seed 7 and seed 1, dead. Say why it reads black: its colours, the mist's dimming,
   its footing, or the lighting. `before-7.png`, `before-1.png`.
2. **It reads as a hut**: weathered timber and a lighter roof; the footing no taller than it needs; on the ledge in
   view. The pill over the tower's lamp, clear of the hut's roof (if the pill's height is the slot's, say so in Asks).
   `dead-7.png`, `dead-1.png`, and one from the helm at 10 columns.
3. **Lit**: the warm window and the keeper at the door, the stack gone. `lit-7.png`.
4. Targeted tests (`src/life/lights/lighthouses`), typecheck, eslint on your files, the Free line unchanged.

## Yours to touch
`src/life/lights/lighthouses/firstlight/**`.

## Read
`docs/studio/HOW-TO-WORK.md`. `06-the-first-three.md`: the firstlight card's Result and the after-merge note.

## Result   (the builder fills this in, then stops)
