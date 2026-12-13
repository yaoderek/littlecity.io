# 05b one ship against one ship, seen            (core)
Model: Fable   Branch: studio/fighting/05b-the-duel-seen   From: lights/main with 02b and 05a merged
Starts: when 02b and 05a have merged. Browser: yes (one of the studio's two).

## What the player gets
A black-sailed sloop comes out at her. She sees its ring close round her own ship and throws the helm over;
she brings her side round, waits for her ring to draw tight, and fires. Holes show in both ships. At the
sloop's fourth it drops its flag, and she lays alongside and takes it.

## Done when
- **`duel.show.ts`** draws, from 05a's rules only: the foe's ring round her ship on the water, in the
  foe's colour (her own ring keeps Sea's), wide to tight, opening when she turns hard; smoke at the foe's
  rail, its ball in the air, a splash or a hit on her; her hits as holes and a torn sail, one more at each;
  crippled: sail down, gun crew sitting, oars out.
- **`sloop.show.ts`**: the wreckers' sloop, black sail, a lantern at her stern, told at 20 columns from a
  longship, a cog and the hulk; her hits shown; struck: sail and flag down, lying still.
- **Grapnels**: lines in the air from the foe to her for the 6 s, and the paper line "Grapnels! Turn
  away." once; cut, they fall in the water.
- **Words** on the shared paper card, once each a fight: "She strikes her flag.", "No sail, no gun: home
  to be mended.", "They are aboard: {n} gold gone." The pill "Mend her · 2 blocks" at her own pier when
  she ties up crippled, the shared pill.
- **No raid while she fights**: `holdRaids('helm', …)` while a helm is taken, `holdRaids('fight', …)` from
  a foe's first shot to the fight's end.
- **Played by hand, and timed.** Scene `duel`, three times: fight it as a player would. Give for each: how
  long, hits given and taken, whether the turn spoiled a shot you saw coming. A fight should take 60 to 120 s
  and be winnable two times in three by someone who has read only the screen; if not, change `DUEL`'s
  `lay` or `wait` (nothing else) and say the numbers.
- **Pictures** (1440 × 900, 1x) in `.context/05b/`: (1) both rings on the water, hers on the sloop and
  the sloop's round her; (2) her hard turn with the sloop's ring opened; (3) a hit on the sloop; (4) grapnels
  in the air; (5) the sloop struck, her alongside, "Take her"; (6) scene `duel-lost`: crippled, oars out;
  (7) the pier with "Mend her · 2 blocks". Look at each before you list it.
- Targeted tests pass (`src/life/lights/fighting`, `src/life/lights/sea/acts`), typecheck and eslint clean
  on your files, the Free build line unchanged.

## Yours to touch
New: `src/life/lights/fighting/duel/duel.show.ts`, `src/life/lights/fighting/foes/sloop/sloop.show.ts`.
`DUEL`'s two numbers. One line in Sea's sailing for `craftPace` only if Sea's lead has said yes on the board.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. Orders 02b's and 05a's Results.

## Not in this order
Fleets (06). The old sea fight in `src/life/lights/battle/` (06b deletes it). Wreckers' Rock.

## Result   (the builder fills this in, then stops)
