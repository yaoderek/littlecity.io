# 06c goods at a glance, and what one more building would change            (core, by eye)
Model: Fable   Branch: studio/home/06c-goods-at-a-glance   From: lights/main with 06b merged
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
