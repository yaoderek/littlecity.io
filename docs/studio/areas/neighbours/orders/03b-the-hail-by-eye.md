# 03b the hail by eye            (fix card, by eye)
Model: Opus   Branch: studio/neighbours/03b-the-hail-by-eye   From: lights/main at 17afa9b4 or later
Starts: when a browser is free. Browser: yes (one; Derek plays on this Mac). About 60 turns: stop at 80 with the
Result written.

## Why
Neighbours 03 made a town hailed with E, her want carried from Home and given at her pier. Seen by the director
and in 03's Result, four things still read wrong.

## What the player gets
Every word over her pier is true, the crates cross by the pier and never jump water, and the logbook names the
town's stop where it is read.

## Done when
Seen in the built game at 1440 x 900, each picture opened, in `.context/neighbours-03b/`. A commit after each line.
1. **Look first.** `ready=hail` seeds 7 and 12: before E, after E, at Home's pier, at the give. A line each.
2. **After the hail, the word moves on.** Hailed, her berth says what a second E does ("Ask <name> what she needs"
   or her want's own words), never "Hail <name>" again. `hailed.png`.
3. **Her name over her roofs.** The large name stands over her town's middle in the view, whole on the screen at
   any heading the scene gives. `name-7.png`, `name-12.png`.
4. **Alongside for the give and the take-on.** The boat lies alongside the pier (the 17b davit's way: she is
   brought in, side to the pier, a hand's width off) before the crates move, at Home's pier and at hers; the
   crates go over the pier, never across open water. `take-on.png`, `give.png`.
5. **The logbook's town stop is seen.** With three or more story stops open, the town's stop still shows (the
   first fold, not behind them). `logbook.png`.
6. New lines in nine languages. Old saves load. Targeted tests (`src/life/lights/towns`, `src/life/lights/sea/acts`,
   the logbook's own tests), typecheck and eslint on your files, the Free build line unchanged.

## Yours to touch
`src/life/lights/towns/**`, `src/life/lights/sea/acts/{hail,take-on,give}.act.ts`, the logbook's `townStops()` in
`todo.ts` and its view's fold. Nothing in `src/empire/voyage` beyond calling what is there (the 17b alongside).

## Read
`docs/studio/HOW-TO-WORK.md`. `03-a-town-hailed.md` (Result and every Director's note). `sea/orders/17b-*.md`
(how she is brought alongside).
