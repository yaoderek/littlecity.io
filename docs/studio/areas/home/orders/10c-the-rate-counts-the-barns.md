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


Built on `studio/home/10c-the-rate-counts-the-barns` from `cb6ae0e9`: `3356b839` (line 1), `52b75511`
(line 2), then this note. No browser, as ordered: nothing was looked at.

**1. A shown rate in the rules: done.** `Empire.shownRate` (`lights-api.ts`, documented there). It lives in
`home/rules.ts` beside `gather`: each `'auto'` pay (a barn, the taught gatherer) is noted with its play
second in a list kept only in memory; `shownRate` is `rate` plus that gold over the last 120 s of play,
divided by the play since the load clamped to 30..120 s. Nothing is saved; a new `createEmpire` (a load)
starts with an empty list, so it reads `rate` and fills in. It reaches the Empire through `homeApi`
(a getter beside `rate`), so `src/empire/lights/empire.ts` and `src/life/lights/empire.ts` needed no edit at
all. Tests, `src/empire/lights/home/shown-rate.test.ts` (3): no barn, equal to `rate` every second for ten
minutes; a barn by six orchard trees, over twenty minutes its mean is within a tenth of the true mean
(steady rate plus the 'auto' gold a second; in fact it sat exactly on it, 0.32/s, half from the barn) and at
every gathered load it moves by less than a fifth of that mean; the barn pulled down (the town seen
without it), after 2:10 it equals `rate` and nothing 'auto' is paid; a snapshot holds nothing of it, a
loaded Empire reads `rate` at once and in its first 130 s never shows more than the gold gathered since the
load over at least 30 s.

**2. The count reads it: done.** `src/ui/lights/count.ts` writes `e.shownRate`, still only when its tenth
changes. No unit test: the unit project has no DOM, and `createCount` has no test of its own; typecheck
holds the read. Every other reader of `Empire.rate`, unchanged:
- `src/ui/lights/guide/index.ts:272` (the guide's facts): `rate`.
- `src/life/lights/home/scenes/first-block.scene.ts:22` and `first-mill.scene.ts:23`: `rate`.
- `src/empire/lights/sim.ts:364` (its log), `:764` (the beacon within the sail), `:880` (its rate column):
  `rate`.
- The away pay (`shared/away.ts`) sums each producer's `p.rate`, never `Empire.rate`; untouched.
- Prices: no rule reads `ctx.rate` but the rate getter and the new shown rate (grep), so no price moves.
- The gold card (`cards.ts`, `words.ts`) lists each producer kind's own rate, not `Empire.rate`; untouched.

**3. Checks: done.** Targeted: `shown-rate`, `sim` (the pacing sim, numbers unchanged: it never reads the
new field), `chains`, `empire`, `away`, `goods`, `rounda`: 7 files, 98 passed. `tsc --noEmit`: clean.
eslint, no warnings allowed, on the four files touched: clean. Old saves: nothing new is kept, so a save
from before loads as before. Free build line after the last code commit (`52b75511`): `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

**Traps.**
- The 30 s floor makes the first pay after a load read as that pay over 30 s (here 7 gold: +0.23/s) until
  the window fills; with several barns the first minute can read a little high, as the order allows.
- An 'auto' pay while gold is not yet known pays nothing and is not counted (gold 0 is skipped).
- The away catch-up does not add to `s.played` per pay, so nothing gathered by a barn while away enters
  the window; the shower on coming back is the away pay's.

**Asks.** None.

## Director's notes (after the merge, 2026-12-13)
Merged at 8403ad74. Typecheck, eslint and the Free build line clean. Read on the trunk's preview: `ready=goods`
"+2.4/s" with the gold up 44 in 20 real seconds (2.2 a second, 60 frames a second); `ready=works` "+2.3/s".
No prepared scene has a barn at work, so the barn's share of the number is unseen (tests only).
