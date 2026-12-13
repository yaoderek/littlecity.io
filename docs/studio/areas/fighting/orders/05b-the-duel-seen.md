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

## Director's notes (2026-12-13, before the start)
- Much has merged since this was written. Read the Results of Sea 10 (`areas/sea/orders/10-the-helm-in-a-fight.md`),
  02c, 08a and 09a as well as 02b's and 05a's.
- **Sea 10 did part of this.** Her own ring is now a thin pencil ring round the foe's hull, and the helm's
  view already eases to hold her ship and the foe (and a second foe within 16 columns, else an arrow at
  the edge; scene `duel-two`). Leave `fight-view.ts` alone. The ring is sized by `FOE_LONG` in
  `gun.act.ts` because no foe says a length: **let a foe say its drawn `long` (in columns)**, the sloop
  first, and look at the ring on the drawn sloop (Sea 10's `10-ring-sloop.png`, kept in
  `wt-lights/.context/director/sea-10/`, shows it round empty water). `gun.act.ts` passes `long` on already.
- **The limp is wired and unseen.** A crippled ship's pace reaches the sea through `boat.pace` from the
  duel's `craftPace` (`limp.test.ts`): the line in Sea's sailing is done, do not add one. Scene
  `duel-lost` must show her limping home under oars; say in the Result that you watched it.
- **A show can speak**: `show.say` / `sayAtSea`, `show.hidden()`, `show.pier` (the acts' README). Use them
  for the paper lines, and move `hulk.show.ts` off its own `SeaWord` so the class can go.
- **Trap:** `host.hidden()` is true at a helm. Nothing shown in a fight may be gated on it.
- Guns are found by name since 08a (`src/life/lights/fighting/guns/`): the rings and smoke must hold for
  the bow chaser and the swivel too (scenes `gun-chase`, `gun-swivel`).
- Also yours now: `src/life/lights/fighting/foes/**` for `long`, and `hulk.show.ts`. Not yours:
  `src/life/lights/sea/**` outside `acts/`.
- (later the same day) Lighthouses 05 has merged: `src/life/lights/sea/start.ts` now also offers "Carry up"
  beside the relight; leave that alone. One small thing of Fighting's from its pictures: in `ready=price`
  the "Gun · 250 gold" tag sits over the boat at her berth. Move the tag so the boat shows (`gun-tag.png`).
- Never run a test command without naming files. Pictures go in `.context/fighting-05b/`.
