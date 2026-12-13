# 10c the rate counts the barns            (fix, rules and the count; no browser)
Model: Opus   Branch: studio/home/10c-the-rate-counts-the-barns   From: lights/main with Home 10b merged
Starts: now. Browser: no. About 30 turns: stop at 45 whatever is left, with the Result written.

## Why (Derek, 2026-12-13)
"It's also nice to see the coins per second." Home 10 put the rate back beside the gold ("+2.4/s"). Home
10b made what barns and taught gatherers bring in quiet (`why: 'auto'`, no coin), and its Result says why
its line 4 was left: the count reads `Empire.rate`, the steady rate, which leaves that gold out, and the
guide, two prepared scenes and the pacing sim read the same number.

## What the player gets
The gold a second beside her gold is what her town earns by itself: the steady rate and what her barns
and taught gatherers bring in. She builds a barn and sees the number go up.

## Done when
1. **A shown rate in the rules.** The Empire gives a second number beside `rate` (name it `shownRate` or
   better): the steady rate plus the `'auto'` gold of the last two minutes of play divided by those two
   minutes (less play than that since the load: over the play there has been, but never over under
   thirty seconds, so one early load does not read as a fortune). It is not saved: after a load it starts
   from the steady rate and fills in. Tests: no barn, it equals `rate`; a barn gathering one crop every
   so often, it settles within a tenth of the true mean and does not jump by more than a fifth at a load;
   the barn pulled down, it is back to `rate` within two minutes and ten seconds.
2. **The count reads it.** `src/ui/lights/count.ts` shows the shown rate, written as now (only when its
   tenth changes). Nothing else changes what it reads: the guide, the scenes, the pacing sim, prices in
   minutes of gold and the away pay keep the numbers they use today. A line in the Result for each reader
   you found.
3. The pacing sim's tests pass with their numbers unchanged. Old saves load (nothing new is kept).
   Targeted tests only, typecheck and eslint on your files, the Free build line unchanged.

Line 1 is the order.

## Yours to touch
`src/empire/lights/home/rules.ts` (the smallest addition beside `gather`), `src/empire/lights-api.ts`,
`src/empire/lights/empire.ts` and `src/life/lights/empire.ts` (only to carry the one number out),
`src/ui/lights/count.ts` (the one read), their tests. Not `src/ui/lights/guide/**`, not
`src/life/lights/sea/**`, not `src/ui/lights/index.ts`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). The Results of
`10b-the-tap-pays-at-the-tap.md` and `10-the-coin-the-rate-the-timber-mark.md` (line 2 only).

## Not in this order
What anything pays. The look of the count. Anything seen: the director looks after the merge.

## Result   (the builder fills this in, then stops)

