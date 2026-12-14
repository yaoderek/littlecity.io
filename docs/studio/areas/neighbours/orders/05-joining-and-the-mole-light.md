# 05 joining, and the Mole Light            (core, life and screen; by eye)
Model: Opus   Branch: studio/neighbours/05-joining-and-the-mole-light   From: lights/main with Neighbours 03 merged
Starts: after 03. May run beside 04 (05 keeps out of the trader). Browser: yes. About 140 turns: stop at
160 whatever is left, with the Result written.

## What the player gets
At a friendly town's pier E says "Ask Haverstock to join: 800 gold"; her banner comes down, yours goes up,
her people cheer on the pier and her light warms into yours, and you can build there. The farther town on
its harbour mole joins another way: carry her what she wants and pay the Mole Light's 1,500, and her
lighthouse is relit and she is yours (lighthouse 5).

## Done when
- **The join act**, `src/life/lights/sea/acts/join.act.ts`: at a friendly town's berth, word "Ask <name> to
  join: <price> gold" (02's price), offered only when she is friendly and not the Mole town; E pays and
  calls 02's `askToJoin`. Short of gold: a coin-less line "Not enough gold yet".
- **The moment, seen.** Her banner lowered and your Flag's colours raised on her pole; her people come out
  onto her pier and wave; her light's edge eases outward into yours over a few seconds (the mist's warm
  look, never grey); a line told once ("Haverstock is yours"). Then the build bar works inside her light,
  and her buildings' pay is in gold a second on the bar.
- **The Mole Light**, a lighthouse folder `src/life/lights/lighthouses/mole/` by that slot's README: claims
  number 5 (1,500 gold from `CHAIN`), placed on the mole the world already puts it on. Its carried part is
  the Mole town's want, brought with 03's take-on and give acts (her want entry: a second want, `loaves/`,
  in 02's want slot). Relit: the Mole town joins as in the moment above; gift as the lighthouses' brief
  says. Its line under "The ten" in `docs/studio/areas/lighthouses.md`.
- **Logbook**: the "Ask … to join" stop (03) is done by joining; the Mole town's stop reads "Carry Penmarsh
  her loaves, then relight the Mole Light".
- **Prepared scenes** `ready=join` (Haverstock friendly, 1,000 gold, at her pier) and `ready=mole` (by the
  README's `lieOff`, loaves aboard). Pictures in `.context/neighbours-05/`: `join-word.png`, `joined.png`
  (your colours on her pole, her people on the pier), `build-there.png` (a building placed in her light),
  and the lighthouse README's `contested.png` and `gift.png`.
- Tests: the act's word and refusal; the Mole claim and its town joining; an old save loads.

## Yours to touch
`src/life/lights/sea/acts/join.act.ts`, `src/life/lights/towns/**`, `src/life/lights/lighthouses/mole/**`,
`src/life/lights/towns/wants/loaves/**`, the line in `docs/studio/areas/lighthouses.md`.

## Read
`docs/studio/areas/neighbours.md` (top), `src/life/lights/lighthouses/README.md`, `src/empire/lights/shared/own.ts`.

## Not in this order
The trader (04). Building rules inside a joined light beyond what `own.ts` gives. Nations.

## Result (the builder fills this in, then stops)

## Director's notes (before the start, 2026-12-14)
From lights/main at 0a64036d or later. Since this order was written: 03 and 03b merged (hailing is the only meeting;
a hailed town's berth says "Ask <name> what she needs"; the give and take-on acts in `src/life/lights/sea/acts/`);
02b merged (the gift is gone; her guns lower standing). At a friendly town not joined her berth's E word is the join
("Ask <name> to join: <price> gold"), not "Ask what she needs"; her want is still said by the logbook. The boat
coming alongside a pier is Sea 21's, running beside you: do not change how she is brought in; call what is there.
Use `ready=` scenes of your own (a friendly town at her pier, gold in hand; the mole town with her want carried).
Browser port 5342.
