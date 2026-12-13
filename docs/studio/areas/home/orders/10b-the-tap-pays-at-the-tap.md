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

Built on `studio/home/10b-the-tap-pays-at-the-tap`, three code commits from `a555a5ca` (`13c9c36d`,
`7df6b848`, `286908ae`), then this note. No browser, as ordered: nothing was looked at.

**1. A tap pays at the tap: done.** `gather(key, 'tap')` now calls `ctx.pay(gold, p.at, 'gather')` at
once, at the crop's cell, with the same gold as before (the hand's bonus and all), and no longer puts the
load in `carrying`: `carried` and the time-out find nothing to pay. The `Gathering` it returns is
unchanged (`gold`, `stops`, `crew`), so the walkers, the basket and the stops all go as before; what the
homes get comes from the links, not from `carrying`, so goods and wishes are unchanged. A job (`'job'`)
still goes into `carrying` and is paid when carried in or at the time-out; a trader's deal is untouched
(`neighbours/rules.ts`). Old saves: a load from before 10b is still in `carrying` with its gold and is
paid once, on arrival or at its time-out, never twice. Tests in `src/empire/lights/chains.test.ts`
("ripe bonuses"): a tap pays the whole of it at once at `stops[0]` with why 'gather', carrying every stop
and passing both time-outs pays nothing more, and a job is still paid only on its last stop, once;
"a tap pays at once; a job the town never finishes is paid anyway"; two old-save tests (a forged
pre-10b `carrying` entry, loaded from a snapshot): paid once on arrival and not again at the time-out,
and paid once at the time-out when nobody brings it in.

**2. One coin, from the tap: done.** `ripe.system.ts` now hands `coinFrom` the crop's cell
(`g.stops[0]`, where the rules just paid) instead of the last stop. The rules' `earned` comes first,
inside `gather`, and queues a coin at that cell; `coinFrom` → `coinTaken` takes it out of the queue
before it sets off. So the click's coin is the only one, and the count moves as the pay is counted, at
the tap. (`coinTaken`, as it was; no change to it.) Tests: `ripe.test.ts` first test (the rules' pay at
the crop raises no second coin, the walk's end raises nothing; a deal or an old save's load there has
its own coin; 'auto' none); `gold.test.ts` "(Home 10b) a tap paid at the tap: one coin…". The ripe test
fails with the old `stops[last]` hand-over (two coins).

**3. What the town gathers by itself is quiet: done.** Its why is `'auto'` (added to `EarnedWhy` in
`lights-api.ts`, with the `earned`, `gather`, `carried` and `Gathering` docs following). The barn's or
taught gatherer's pay is unchanged in amount and place (the barn's cell, else the crop's). Every listener
of `earned`, decided:
- `src/life/lights/gold.system.ts` (the coin): returns at once for 'auto': no coin, nothing queued, and
  no click's coin is used up by it. Test in `gold.test.ts`.
- `src/life/lights/landfall.system.ts` (the spar's barrel): reads 'spar' only. Nothing to do.
- `src/ui/lights/index.ts:334` (the count's bump, `count.bump(true)` for every why but 'rate'): it
  bumps for 'auto' too. Not mine (`src/ui/lights/**`): Ask below.
- `src/ui/lights/guide/index.ts:149` (the guide's "gathered" step, on 'gather'): a barn's or the
  gatherer's pay no longer marks it; only a tap (or a job, or an old save's load) does. That is right
  for a step about tapping; it is Sea 16's file and is not touched.
- `src/empire/lights/shared/clock.ts` and `ledger.ts` emit, they do not listen. No sound listens to
  `earned`.
- `apprentice.system.ts` does not listen to `earned`; its header comment now says the gatherer's pick is
  paid quietly, why 'auto'. Her walk and basket are unchanged.
Test: `chains.test.ts` "a barn beside the growers gathers by itself": its pays are 'auto', never
'gather'.

**4. The rate says it: not done, left as the order says.** `Empire.rate` is the very field the rules
compute in `restaff` (`ctx.rate`, the Empire object itself), and it is read by `count.ts`, the guide
(`guide/index.ts:272`), two scenes (`first-block.scene.ts`, `first-mill.scene.ts`: gold within N
seconds) and the pacing sim (`sim.ts:764`, can the beacon be paid within the sail; and its rate column).
Folding the gathered average into it would move the sim and the scenes; keeping them on the steady rate
needs a second number that `count.ts` reads, so `count.ts` (or `empire.ts`) must change. Neither is mine.
The away pay does not read `Empire.rate` (it sums each producer's `p.rate`, `shared/away.ts`).

**5. Checks.** Targeted tests: `src/empire/lights/home` (all), `chains`, `rounda`, `away`, `empire`,
`towns`, `goods`, `happiness`, `src/life/lights/work`, `ripe`, `gold`: 27 files, 209 passed, none
failed. The pacing sim `sim.test.ts`: 16 passed; its numbers cannot move, as the sim carries a tapped
load in on the same tick it taps it (`sim.ts:657`, `:874`), so paying at the tap pays at the same moment.
`tsc --noEmit`: clean. eslint, no warnings allowed, on the eight files touched: clean. Free build line
after the last code commit: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

**Traps.**
- A save made under Home 10 mid-carry: the tap's coin rose before the save; after loading, its pay
  raises one more coin when it lands (the `owed` list is not saved). One payment, one coin after the
  reload; it was so under Home 10 too.
- If a barn's 'auto' pay were the town's very first gold, the first sale's coin (Home 06a) would not
  rise for it, and the next steady pay is no longer "first". Unlikely (gold is known only with a seller),
  and quiet is what the order asks.
- `coinTaken` removes the coin queued at the crop's cell; if another one-time pay had queued a coin at
  that same cell in the same instant, they were merged and one coin goes. Rare; gold is counted either way.

**Asks.**
- `src/ui/lights/index.ts:334`: add `&& p.why !== 'auto'`, so the count does not bump for what the town
  gathers by itself (the bump is a pulse on the gold, a "pop" for steady income).
- Line 4: add a shown rate to the Empire (say `Empire.earning`: `rate` plus the 'auto' gold of the last
  two minutes of play over 120 s, kept in the rules), and have `count.ts` read it; everything else keeps
  reading `rate`. Rules part is small and mine to do in a follow-up once `count.ts` can be touched.

## Director's notes (after the merge, 2026-12-13)
Merged at 07b3e72a; seen on the trunk's preview in `ready=goods`: the apple tapped, the count at 3,166 from
3,124 while its coin was still rising. Typecheck, eslint and the Free build line clean.
- The first Ask is done on the trunk (`src/ui/lights/index.ts`: the count does not pulse for `'auto'`).
- Line 4 is a fix card on the board: a shown rate on the Empire (the steady rate plus the last two minutes'
  `'auto'` gold) that `count.ts` reads; everything else keeps the steady rate.
