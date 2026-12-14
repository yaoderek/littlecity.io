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

**Line 1, look first** (`before-7.png`, `before-7-near.png`, `before-1.png`, `before-1-near.png`). It reads black from
its colours and its footing, not from the mist or the light: the walls `#8c7c69` come out about `#897163` on screen and
the roof `#74605a` darker still, mid-dark browns beside a cliff of about `#d0bdab` and grass of about `#b0af8e`. The
footing is `towerDark` stone, 0.6 tall and 1.04 wide, wider than its column, so it hangs down the cliff face as a dark
block about as tall as the walls: the plinth. Seed 7: the hut is one column below the tower's ledge at its front edge,
straight above the boat on screen. The relight pill (x 598-811, y 316-342) covers its roof because the pill rides over
the boat's mast (`sea/start.ts`, `place(relightB, top …)`, `top = drawnBoat(…)`), not over the tower's lamp, and the boat
lies just in front of the hut. Seed 1: the hut is on a low sand column by the water beside the boat, its dark footing
showing down to the beach; the pill sits above it, clear.

**Line 2, it reads as a hut** (`dead-7.png`, `dead-7-near.png`, `dead-7-turned.png`, `dead-1.png`, `dead-1-near.png`,
`helm-10.png`). Walls are now sea-silvered timber `#b6a084`, the roof a faded shingle `#a8735d`, shutters and door
darker browns; the footing is a light stone course 0.14 tall and only 0.06 wider than the walls, so no plinth hangs down
the cliff. The spot now weighs the level (a column below the foot costs 3 a level), keeps out from behind the tower from
the usual view, keeps out from under the boat-anchored pill, and the door turns to the quarter facing out from the
tower and toward the camera (never onto a rising column). Seed 7: the hut stands on the tower's own ledge, right of the
tower, door and shuttered window toward the camera, the pill well clear of its roof; at zoom 6 it plainly reads as a
little house with a chimney. Seed 1: there is no free column on the tower's own level beyond arm's length, so it stands
one level down on the sand in front, door and shutters in view, the pill clear above. From the helm at 10 columns it
shows beside the tower's foot, roof and door readable. What is still wrong: in seed 7 the block stack sits one level
below, front-left of the tower, and in the far view the pill's left edge touches it; in seed 1 the stack stands behind
the mast under the pill. Both come from the pill riding over the mast (Asks), not from the stack's spot.

**Line 3, lit** (`lit-7.png`, `lit-7-near.png`). After the relight the camera pulls out (zoom about 1.9); there the hut
is a small red-roofed house right of the lit tower on its ledge, the store's pill over the lamp. Close in (zoom 6,
taken 5 s later so the pull-out is over), the walls are warm, the window glows amber, the keeper in his yellow hat
stands at the door facing the view, and the block stack is gone. Nothing wrong with the hut here; the tower's own
walls stay dark when lit, which is the tower's look, not the hut's.
