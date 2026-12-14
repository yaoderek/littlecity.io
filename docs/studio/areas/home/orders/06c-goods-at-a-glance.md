# 06c goods at a glance, and what one more building would change            (core, by eye)
Model: Opus   Branch: studio/home/06c-goods-at-a-glance   From: lights/main with 06b merged
Starts: after 06b has merged and the director has added notes here. Browser: yes. About 120 turns.

## What the player gets
She can tell what anyone is carrying and what a bubble is asking for without reading, and before she sets
a working building down she sees in pencil who it would feed.

## Done when
Seen in the built game at 1440 × 900, pictures in `.context/home-06c/`:
- **Goods are read at a glance.** A load carried shows what it is (a basket of apples, a sack, a tray of
  loaves). Bubbles are one shape and one colour with the good's picture inside; before the Flag no more
  than three kinds are on screen. The "ripe" arrow points at the bubble, never at a tree's hand.
- **What one more building would change.** While a productive piece is held over a square, pencil lines
  run from it to each taker and each home its good would reach, and stop when it is set down or put back.
  No cost to an edit beyond the 4 ms allowed (`npm run perf:edit`).
- **Mended on the way.** "While you were away" is written on a paper tag and names tills, not a bare
  sum; Esc on any card never moves the view.
- Pictures: `06c-loads.png`, `06c-bubbles.png`, `06c-held-piece.png`, `06c-away.png`.
- Lines in nine languages, targeted tests, typecheck, eslint, the Free build line.

## Yours to touch
`src/ui/lights/{goods,cards}.ts` and their CSS, `src/life/lights/ripe.system.ts`,
`src/life/lights/work/**` for the loads' drawings, a new folder for the pencil lines.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). 06b's Result.

## Not in this order
The guide's steps (06a, 06b). New buildings, jobs, visitors (07, 08). Any rule or number.

## Result   (the builder fills this in, then stops)

## Director's notes (2026-12-14, before the start)
- The game since this was written: no workers (Home 12, 12b): a building works the moment it stands; never bring
  back hands, a shut step or an idle row. Carriers walking a load from a producer to a taker are still there; they
  are what "a load carried" means. A coin on every paying click and "+N/s" beside the gold (10, 10b); nothing
  repeats on a loop for steady income. A logbook (09). `ready=town` and `ready=chains` now open with their past
  behind them and their wishes in view (06b4): use them for the pictures; `ready=goods` and `ready=works` too.
- Look before you build: the ripe arrow may already sit on its bubble (06b5's fix list). If a line already holds,
  say so and move on.
- "Names tills": the away tag says what earned (the Stall, the Bakery), not one bare sum. It is a paper tag of the
  shared kind, never a new card.
- The pencil lines are the game's own pencil (the marked squares' style from 06b5); thin, warm, few. If there are
  more than about five takers, draw the nearest five.
- The held piece's lines must cost nothing when nothing is held, and stay under the 4 ms edit budget when one is.
