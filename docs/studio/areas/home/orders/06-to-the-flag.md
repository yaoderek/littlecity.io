# 06 the day's work, to the Flag: people, apples, the first sale, a chain, a wish         (core)

> **Split by the director, 2026-12-13: not an order any more.** It was three agents' work in one. Its
> text is kept because 06a, 06b and 06c quote it by step. Where they differ from it, they win: the face
> never joins an Empire's bar (Derek, 2026-11-30: population only), and the bar's clipped price is
> Platform 08's.
Model: Fable   Branch: studio/home/06-to-the-flag   From: lights/main once 03 and 05 have merged
Starts: after 03 and 05. May run beside 08, beside no other Home order. Browser: yes; judged by eye.

## What the player gets
From the first morning to the Flag the town teaches one thing at a time, and each new thing arrives on
screen only when it is its turn: people and their homes, apples picked and eaten, the first sale and with
it gold, gold buying Blocks, a chain from field to loaf, a wish over a door, and the Flag.

## Done when
- **The guide, steps five to eleven**, each one thing to do, each with its square or its thing marked,
  each passed by the player's own tap or by the town within 20 seconds of it, never by a clock:
  1. *People.* The boat lands; the settlers stand on the sand with bundles. "They need a roof each."
     Squares are marked; each walks to a finished home and its window lights.
  2. *The Orchard.* Its piece appears on the bar, priced in Blocks. Built, a picker picks and carries a
     basket to the nearest home. One note when the first apples are eaten.
  3. *The Stall.* It appears (4 Blocks). At the first load sold, one coin rises from the Stall, once, and
     the gold count appears on the bar for the first time. It never shows a rate.
  4. *Gold buys Blocks.* The Blocks count grows its price tag now, not before. Buy one.
  5. *A chain.* Wheat field, then Windmill, then Bakery, the note naming only the next; grain, flour and
     loaves are each seen carried, by handcart where the walk is paved.
  6. *A wish.* A home that lacks a good shows it as one small drawn picture over its door. A tap on it
     opens the almanac at the building that would answer it. Answered, the picture turns once into a
     heart and is gone; the face joins the bar now, not before.
  7. *The Flag.* Offered at 12 people with three goods reaching a home; a square on open ground is
     marked. Planted: no red box over it; the town gathers, the banner goes up, the name is written, and
     nothing else is said for six seconds. Then one note points at the beached boat, and the guide is
     quiet: wishes and the almanac carry on from there.
- **Each thing arrives with its idea** (`knows`, from 02): bar pieces, the price tag, the gold count, the
  face. A morning never brings more than one new thing to the bar (today's first morning brings eleven).
- **Goods are read at a glance.** A load carried shows what it is (a basket of apples, a sack, a tray of
  loaves). Bubbles are one shape and one colour with the good's picture inside; before the Flag no more
  than three kinds are on screen. The "ripe" arrow points at the bubble, never at a tree's hand.
- **Why the town is unhappy is on the town.** At any size the three worst wishes show over their doors
  (03). A tap on the face opens the almanac at "three to try next". Check it in `ready=chains`: 52
  people, happiness 35, and today nothing says why.
- **What one more building would change.** While a productive piece is held over a square, pencil lines
  run from it to each taker and each home its good would reach, and stop when it is set down or put back.
- **Mended on the way.** "While you were away" is written on a paper tag and names tills, not a bare
  sum; the bar's last price is not clipped at 1440 wide; Esc on any card never moves the view.
- **Played through.** The builder plays a new Empire from the opening to the Flag by the notes alone, on
  seed 7 and one other, in runs of under three minutes carried by a saved profile, and writes in the
  Result: the minutes at each of the eleven ideas, and every stretch over 30 seconds with nothing new to
  do or see. Scenes: `ready=settlers` (the boat landing on the first morning), `ready=first-sale`,
  `ready=wish`, `ready=town` (ready for the Flag). Pictures in `.context/home-06/`: `06-settlers.png`,
  `06-apples.png` (a basket on its way to a door), `06-first-sale.png` (the coin, the count just arrived),
  `06-chain.png` (a handcart of flour on a paved walk), `06-wish.png`, `06-flag.png` (the gathering, no
  box, no note), `06-chains-why.png` (`ready=chains` with its wishes), `06-held-piece.png` (the pencil lines).
- New lines in nine languages in `*.lines.ts` files found by name. Free build's digest unchanged.

## Yours to touch
`src/ui/lights/guide/**`, `src/ui/lights/{count,tray,cards,goods,wanted,flag-moment,almanac,index}.ts` and
their CSS, `src/life/lights/{settlers,flag,mood,ripe,gold}.system.ts`, `src/life/lights/work/**`,
`src/life/lights/shore/flagview.ts`, scene files under `src/life/lights/home/scenes/`.

## Read
`docs/studio/areas/home.md` (top). `docs/studio/HOW-TO-WORK.md`. Order 03's Result (the names of the
rules' new calls).

## Not in this order
New buildings, jobs, visitors or moments (07, 08). The boat's mending and its pill (Sea's order 04; the
pill cut off by the top of the screen in `ready=works` goes with it). Any rule or number.
Order of work: the seven steps, then things arriving with their idea, then goods read at a glance. If at
turn 120 "What one more building would change" is not begun, it becomes a fix order: say so in the Result.

## Director's notes (2026-12-13, after 03 merged)
- 03's Result has the calls: `wishes()` (three at most, worst home first, `far` or `unmade`), the event
  `wishAnswered`, `stock(good)`. A wish counts a maker as standing even when nobody works it: show "far".
- The happiness number comes off the Empire's bar in this order (gold and people stay): Derek called a
  happiness score on the bar clutter in Free build. Why a home is unhappy is the wish over its door.
- The tray's prices in the scenes read 94, 75, 117 because several have been bought (10% dearer each).

## Result   (the builder fills this in, then stops)
