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

## Result
Seen in the built game at 1440x900 with `ready=hail` on seeds 7 and 12. The pictures are in `.context/neighbours-03b/`.

Looked at first, line 1. On seed 7 before E, the berth said "Hail Haverstock" and the name sat over the sea, off to one side of her roofs. After E it still said "Hail Haverstock". At Home's pier the take-on's crates were carried across open water to a boat lying nose-in, with no carriers walking: `homePier` walked the wrong way along the pier, so its path up was empty. At the give she stopped where the course left her. Seed 12 (Saltash) matched seed 7 on all four.

Done and seen:
- **Line 2.** Once hailed, her berth says "Ask Haverstock what she needs" (seed 12: "Ask Saltash what she needs"), and it still says that after the give. The new line is in nine languages. Picture: `hailed.png`.
- **Line 3.** The large name is placed on the line from her banner to the top of her pier, at the first point within 20 degrees of the bow. It stands over her roofs, whole on screen. Pictures: `name-7.png`, `name-12.png`.
- **Line 4 at Home's pier.** The take-on brings her in: first abreast of the pier, then sideways in to a hand's width (0.06) off its long side, parallel to it, clear of other hulls. Two carriers then bring the crates down Home's pier to her side, and the crates land on her deck. Picture: `take-on.png`.
- **Line 4 at the give.** The give tries the same thing at her pier.
- **Line 5.** The logbook keeps the town in sight's stop on the last line of the first fold when three or more story stops are open. This has a test; see the note on `logbook.png` below.
- **Line 6.** Tests pass in `src/life/lights/towns`, `src/life/lights/sea/acts` and `src/ui/lights/guide` (148). Typecheck, eslint on my files and the build are clean. Old saves are untouched: nothing new is saved. The Free digest line is unchanged (78d81893f0ac28b8e2fbbaa8dc179c134e945fb1).

What is still wrong:
- **The give does not end alongside.** On seed 7 she starts about 22 degrees off and stops part-way at heading 199. Bringing her in steps back whenever a step would lie deeper in what is solid. I added two fallbacks, holding her heading and turning where she stands, but the result did not change. Her pier's head or ground near Haverstock's crane is probably blocking the straight path in. A path that goes round the pier's corner is needed. Picture: `give.png` (crates still on deck while the line plays).
- **The camera swings** as she turns about 130 degrees coming in at Home.
- **No `logbook.png`.** At sea `logbook.open()` showed nothing, and the turn limit came before the second try (clicking Leave first) could run. The fold is shown by test only; `.context/neighbours-03b/logbook.mjs` is ready for that try.

Asks:
- At Home, one of her ships lies with its gangway across the first boat's berth, so the plank draws over the boat. This is outside my files.
- The towns' code writes the read-only boat's pose (cast to `Boat`, as `finds/heave.ts` does). A voyage method to bring her alongside a given column would be cleaner and would own the path round corners.
- Line 1 has no commit of its own because its pictures are gitignored.

## Director's notes (after the merge, 2026-12-14)
Merged (the Free build line, typecheck, eslint clean; towns, acts, guide and language tests pass). Seen by the director
on the preview: `name7.png`, `name12.png` (her name large over her roofs, whole; "Ask <name> what she needs" on her
berth after the hail): right. From the builder's pictures: `take-on.png` (alongside Home's pier, crates down the pier
to her deck: right, but one of her cogs' gangway lies across the boat) and `give.png` (she stops short, about 20
degrees off her pier, and the act's ring lies on the land). Those go to Sea 21: one way to bring her alongside any
pier, owned by the voyage, used by the salvage, the take-on and the give; the gangway kept off her berth; the ring on
water. `logbook.png` is still to see (Sea 21 takes it too: `logbook.mjs` is in `.context/neighbours-03b/`).
