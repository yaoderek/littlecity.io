# 06b7 no ghost, no swapping            (fix, by eye)
Model: Opus   Branch: studio/home/06b7-no-ghost-no-swapping   From: lights/main at its head
Starts: now. Browser: yes, port 5340, one short run at a time (another browser agent runs beside you).
About 60 turns: stop at 75 whatever is left, with the Result written.

## Why
06b6's Result (read it) left two visible faults: after a tap with Auto in hand a pale ghost of a House shows
under the pointer; and the guide's ripe note trades places with other notes (chain-save, town-homes) as bubbles
come and go, so the line the player is reading jumps.

## What the player gets
With Auto in hand, nothing pale hangs under the pointer after a tap; the guide's note holds still while she reads.

## Done when
Seen in the built game at 1440 x 900, each picture opened, in `.context/home-06b7/`. A commit after each line.
1. **Before, look.** `ready=ripe` (seed 7): tap a ripe bubble with Auto in hand, `before-ghost.png`; three
   frames a second apart while bubbles come and go, `before-swap-1..3.png`. Say the cause of each in the Result.
2. **No ghost.** With Auto in hand the hover preview shows only what a tap there would place, and nothing after a
   tap that gathered or paid (the pointer's next move shows it again if a place is under it). `ghost.png`.
3. **No swapping.** A guide note, once shown, stays until its own thing is done or a note of a higher rank (the
   guide's existing order) comes; two notes of the same rank never trade places while both hold. A test in the
   guide's tests with notes coming and going. `swap-1..3.png`.
4. Targeted tests (`src/ui/lights/guide`, `src/ui/lights` files you touch), typecheck and eslint on your files,
   the Free build line unchanged; old saves load.

## Yours to touch
`src/ui/lights/guide/**` (the note's choice only), the Empire hover preview with Auto in hand (find where it is
drawn; if that is a Free file, change it only behind the Empire's own check, the Free line unchanged).

## Read
`docs/studio/HOW-TO-WORK.md`. `06b6-the-ripe-arrow.md` (the Result and the notes).

## Result   (the builder fills this in, then stops)

Branch studio/home/06b7-no-ghost-no-swapping. Pictures in `.context/home-06b7/` (the worktree's), driven by
`look.mjs` there on the built game, port 5340.

Before, looked at (before-ghost.png on `ready=ripe` seed 7; before-swap-1..3.png on the new `ready=waits` seed 7,
the ripe town with the waits' notes still to say):
- The ghost. The Empire's only "no preview here" was the fire (`noPreview` in src/ui/lights/index.ts). Over a
  ripe bubble the pointer's cell got the House preview of the Auto block in hand, and the tap that gathered
  left the pointer where it was: once the bubble was gone the town changed, the preview was worked out again
  for that cell, and a pale House hung there until the pointer moved (in before-swap-1.png it is still there
  54 s after the last tap).
- The swap. `advance` (src/ui/lights/guide/steps.ts) let the first wanted step in the list put out the note on
  screen once it had held HOLD (2.5 s). The waits (town-ripe, town-homes, wish-goods, chain-save) come and go
  with the town: town-ripe stands first of them, so each new bubble put out "No empty homes ... Add House
  blocks." under her eyes (63.5 s: homes; 64.0 s: ripe), and each gathering brought the other back.
