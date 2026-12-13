# 10 the coin on every paying click, gold a second, a timber mark            (card, by eye)
Model: Fable   Branch: studio/home/10-coin-rate-timber   From: lights/main at the head
Starts: when the browser is free. Browser: yes. About 50 turns: stop at 60 whatever is left, with the Result
written.

## Why (Derek, 2026-12-13, playing the dev site)
"When you click on anything that should give you money, like an apple, it should literally just show the
coin going up animation. I don't know why it doesn't play that for some, and it does for others." "It's
also nice to see the coins per second. I don't know why you removed that." "The wood icon shouldn't be a
hand, it should be literally a timber icon on the trees to cut them down."

## What the player gets
Every click that pays gold shows its coin rising to the count, always the same way. The count shows what
the town earns a second. A tree she can have felled wears a timber mark, not a hand.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/home-10/`. A commit after each line.

1. **The coin, every time.** Find every click that pays gold at once (a ripe thing picked, a load sold by
   hand, a find, a salvage, a deal, a Discovery's gold, anything else the rules pay with a `why` that is
   not the steady rate) and list them in the Result. Each one raises the one coin that exists, from where
   the click was to the count, the same size and motion; mend those that do not. Steady income still
   raises no coin (Derek, 2026-12-09). `coin-apple.png` and one picture of each click you mended.
2. **Gold a second.** Beside the gold count, small and quiet, what the town earns a second now (as
   "+1.3/s": one place of decimals, the count's own ink, smaller). It is there from the moment the gold
   count is, changes only when the rate does, and never animates by itself. Nothing else is added to the
   count; match its size (`src/ui/lights/count.ts`; Home 06a took the rate out, this puts it back).
   `rate.png`, and `rate-1024.png` at 1024 × 700 with nothing overlapping.
3. **A timber mark.** The bubble over a tree she can have felled holds a small drawn log (sawn end and
   bark, in the bubble's ink), not the open hand. The spars on the sand keep the hand. `timber.png`.
4. Every new line in nine languages. Targeted tests on the files you touch, typecheck and eslint on your
   files, the Free build line unchanged.

## Yours to touch
`src/ui/lights/count.ts`, `src/ui/lights/spar-hand.ts`, `src/life/lights/gold.system.ts`, their css and
tests, and the one place each unpaid click is mended. Not `src/ui/lights/guide/**` or `wanted.ts` (the
logbook's).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top).

## Not in this order
Prices, what pays what. The gold card. The logbook.

## Result   (the builder fills this in, then stops)
