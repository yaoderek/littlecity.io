# 10b the tap pays at the tap            (fix, rules and the coin; no browser)
Model: Opus   Branch: studio/home/10b-the-tap-pays-at-the-tap   From: lights/main with Home 10 merged
Starts: now. Browser: no. About 45 turns: stop at 60 whatever is left, with the Result written.

## Why (Derek, 2026-12-13, playing the dev site)
"When you click on anything that should give you money, like an apple, it should literally just show the
coin going up." And on 2026-12-09: no coin for steady income, coins only for one-time things.

Home 10 made the coin rise at the tap. Its Result names two things left in the rules
(`src/empire/lights/home/rules.ts`, `gather`, `carried`, `ripen`):
- A tapped crop is paid when its load is carried in, so the coin reaches the count and the number does
  not move for some seconds.
- A barn's or a taught gatherer's own gathering pays with the same `why: 'gather'`, so every load raises
  a coin nobody clicked for.

## What the player gets
She taps an apple: the coin rises and her gold goes up as the coin lands. What the town gathers by
itself comes into the count quietly, with no coin, and is part of the gold a second she reads.

## Done when
1. **A tap pays at the tap.** `gather(key, 'tap')` pays its gold at once (the same gold as today, the
   hand's bonus and all), at the crop's cell, and the load carried in afterwards pays nothing more. The
   carrying still happens and is still shown (the walker, the basket, what the homes get when it
   arrives: goods and wishes are unchanged). A job's gathering (`'job'`) and a trader's deal are paid as
   today. A save taken with a load mid-carry under the old rules still pays that load once when it
   arrives or times out: never twice, never lost. Tests in the rules for each sentence.
2. **One coin, from the tap.** In the game the tap's coin (Home 10's `coinFrom` in
   `src/life/lights/gold.system.ts`, called from `ripe.system.ts`) is the only coin, and the count moves
   with it; the pay the rules now make at the tap raises no second coin (`coinTaken` or better: say which).
   `ripe.test.ts` and `gold.test.ts` hold it.
3. **What the town gathers by itself is quiet.** An `'auto'` gathering is paid with its own `why` (name
   it; add it where the `why`s are listed in `src/empire/lights-api.ts`) and raises no coin anywhere:
   find every listener of `earned` that draws or sounds for `'gather'` and decide each (a line each in
   the Result). The taught gatherer's walk and basket are unchanged.
4. **The rate says it.** The gold a second the count shows (`Empire`'s rate as `src/ui/lights/count.ts`
   reads it; do not edit `count.ts`) includes what barns and taught gatherers bring in, averaged so the
   number does not jump at each load (the mean over the last two minutes of play is enough). If the
   rate is read in more places (the away pay, the pacing sim, prices in minutes of gold), they keep
   the steady rate they use today: say which reads which. If this cannot be done without touching a
   file that is not yours, leave line 4, say why, and stop there.
5. The pacing sim and its tests pass with their numbers unchanged, or each changed number is listed
   with its before and after (a tap paid some seconds sooner should move little). Old saves load.
   Targeted tests only (`src/empire/lights/home`, `src/life/lights/ripe.test.ts`, `gold.test.ts`, the
   apprentice's and the sim's tests you touch), typecheck and eslint on your files, the Free build line
   unchanged.

Lines 1 to 3 are the order.

## Yours to touch
`src/empire/lights/home/rules.ts` (the gathering only) and its tests, `src/empire/lights-api.ts` (the
smallest addition), `src/life/lights/ripe.system.ts`, `src/life/lights/gold.system.ts` (the listener
only), `src/life/lights/work/apprentice.system.ts` if its comment or its listener must follow, their
tests. Not `src/ui/lights/**`, not `src/life/lights/sea/**`, not `src/empire/voyage/**`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). The Result of
`10-the-coin-the-rate-the-timber-mark.md` (all of it).

## Not in this order
What a crop pays. The hand's bonus. The look of the coin or the count. Anything seen: the director looks
after the merge.

## Result   (the builder fills this in, then stops)

