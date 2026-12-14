# 21 alongside any pier            (fix, by eye)
Model: Opus   Branch: studio/sea/21-alongside-any-pier   From: lights/main at 0a64036d or later
Starts: after Neighbours 05's browser is free, or beside it when Derek is not playing. Browser: yes. About 80
turns: stop at 100 with the Result written.

## Why
Three acts bring the boat alongside a pier, each its own way: the salvage's davit (Sea 17b), the take-on at Home's
pier and the give at a town's (Neighbours 03b). They write her place over the voyage's read-only boat. At the give on
seed 7 she stops about 20 degrees off the pier, short of it (`.context/neighbours-03b/give.png` in wt-studio-hailbyeye).

## What the player gets
Wherever an act asks her alongside, she comes round any corner of the pier on open water, lies side to it a hand's
width off, and only then do crates or people cross.

## Done when
Seen in the built game at 1440 x 900, each picture opened, in `.context/sea-21/`. A commit after each line.
1. **Look first.** `ready=hail` (the give, seeds 7 and 12), the take-on at Home's pier, `ready=boat-mend` and the
   salvage: a picture and a line each.
2. **One way alongside.** The voyage owns it (`src/empire/voyage/`): asked for a pier (its cells), it finds the side
   with open water, a course to it round the pier's corners by water (the sea's own path search), and steers her in
   at a walking pace; it answers when she lies alongside or that she cannot. The salvage, the take-on and the give
   call it and stop writing her place. Tested on a pier with a corner to round.
3. **Seen.** `give-7.png`, `give-12.png`, `take-on.png`, `salvage.png`: alongside, crates over the pier.
4. **The gangway.** No ship of hers lays a gangway across the boat's berth (the cog at Home's pier in
   `take-on.png`): `gangway.png`.
5. **The ring on water.** An act's ring at a town's berth is drawn on the water by the pier, never on land:
   `ring.png`.
6. **The logbook's town stop.** With three or more story stops open, the town's stop seen in the logbook's first
   fold (`.context/neighbours-03b/logbook.mjs` in wt-studio-hailbyeye): `logbook.png`. Only to see.
7. Targeted tests (`src/empire/voyage`, `src/life/lights/sea`, `src/life/lights/towns`), typecheck and eslint on your
   files, the Free build line unchanged. Old saves load. Any new player line in nine languages.

## Yours to touch
`src/empire/voyage/**` (the new way in), the alongside parts of the salvage (`src/life/lights/sea/**`) and of
`src/life/lights/towns/hail.show.ts` and `hail.ts`, the ships' gangway (`src/life/lights/ships/**`, its berth check
only), the act ring's place. Not the joining (Neighbours 05 runs in the towns' files beside you).

## Read
`docs/studio/HOW-TO-WORK.md`. `17b-the-boat-clear-of-the-rocks.md` and `neighbours/orders/03b-the-hail-by-eye.md`
(Results and every Director's note).

## Director's notes (before the start, 2026-12-14)
From lights/main at the commit after a7104372 or later. Since this order was written: survivor towns are grown as
before Neighbours 03 again (03's `noPorts` moved saved worlds and was reverted), so the container ports, their piers and
the berths near them are back; re-find the give on seed 7 there, it may stop somewhere new. Neighbours 05 merged: a
joined town's berth and the Mole town's (`ready=join`, `ready=mole`) also bring her alongside; check both with your way
in. Do not touch `src/life/lights/towns/grow.ts`, the town maker or anything the world is made from. Browser port 5343.
