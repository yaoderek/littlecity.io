# 11 her sail in a fight, and a word that follows its ship            (card, by eye)
Model: Fable   Branch: studio/sea/11-her-sail-in-a-fight   From: lights/main with Fighting 05c merged
Starts: when a browser is free and no other Sea order is running. Browser: yes. About 50 turns: stop at 60.

## What the player gets
Her own boat shows the fight she is in: a rent in her sail at each hit, and when she is crippled the sail
comes down and she rows. A line said over a ship stays over that ship as it sails.

## Done when
Seen in the built game at 1440 × 900, pictures opened, in `.context/sea-11/`:
1. **Her sail torn.** One rent more at each hit she has taken (the same count her holes use), plain from
   the helm's view. `sail-1.png`, `sail-3.png` in `ready=duel` (`ready=duel-lost` opens with three).
2. **Her sail down when crippled**: lowered on the yard, not gone, while the oars are out; set again when
   she is mended at her pier. `crippled.png`, `mended.png`.
3. **A said line can follow its ship**: `sayAtSea` takes a ship to follow; "No sail, no gun: home to be
   mended.", "Grapnels! Turn away." and the gun's words ride with her. `line-follows.png`, two pictures
   five seconds apart.
4. A way for a show outside Sea to ask for her rig's state (torn n, lowered) without reaching into
   `boat.system.ts`: Fighting's duel calls it.
5. Targeted tests (`src/life/lights/sea`), typecheck and eslint on your files, the Free build line
   unchanged; her frame cost at the helm no worse (say the number before and after).

## Yours to touch
`src/life/lights/sea/**` (her rig in `boat.system.ts`, the said lines), and the two or three calls in
`src/life/lights/fighting/duel/duel.show.ts` that say a line or tell her rig.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` (top). The Result (Asks 1, 2) and Director's notes
of `docs/studio/areas/fighting/orders/05b-the-duel-seen.md`; its pictures `6-crippled-oars.png` and
`4-grapnels.png` in `../wt-studio-duel/.context/fighting-05b/`.

## Not in this order
The sloop's own look. The duel's rules. The sea's other loose ends (03e's Asks).

## Result   (the builder fills this in, then stops)
