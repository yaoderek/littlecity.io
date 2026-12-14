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
