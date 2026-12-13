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
Built on `studio/home/10-coin-rate-timber`, five commits from `715fbf95` to `83cf6942`, then this note.
Everything was looked at in the built game on the prepared scene `?empire=new&ready=goods` (gold known,
an orchard, a wheat field and hives ripe, three trees offered). No new prepared scene was needed.

**Why the coin played for some and not others.** A tapped crop's coin did not rise at the tap. The rules
pay a tapped crop when the load is carried in, and the coin rose then, from the building the load was
carried to, one a second, merged with any other pay at that cell. Only when the walk to the crop would
take over ten seconds did a "first coin" rise, at the moment work began. So a near crop showed a coin
late and somewhere else, a far one showed it early, and two taps close together showed one coin.

**1. The coin, every time: done.** `gold.system.ts` has `coinFrom(stage, x, y, z, at?)`: the one coin, up
now from where the click was, outside the queue; and `coinTaken(stage, at)`: the pay the rules later make
at cell `at` raises no second coin. Every click that pays gold at once, and what was done:

- A ripe thing tapped (apple, wheat, honey, any crop bubble; the rules pay `gather` when it is carried
  in). Mended in `ripe.system.ts`: one coin at the tap, from the bubble, near or far. The "first coin" at
  the work's start is gone.
- A trader's load going aboard (`deal`). It raised up to six coins from the shore and one more from the
  pay. Mended in `towns/towns.system.ts`: one coin.
- Sea salvage rowed in, and the timber stand's salvage (`salvage`). The coin rose from the find's own
  cell, which can be off the screen. Mended in `finds/finds.system.ts`: one coin where the crates land.
- A Discovery's gold (paid straight into the count, no `earned`). It raised two to six coins, higher
  than the others. Mended in `discovery.system.ts`: one coin, the usual rise. Its cards are as before.
- The spar's barrel (`spar`). It raised three coins at the barrel even when the rules paid a Block and
  gold was not yet known, and a fourth from the first house when gold was paid. Mended in
  `landfall.system.ts`: one coin if gold was paid, one Block card if a Block was.
- Already one coin from the rules' cell, left alone: the net (`salvage`), a lighthouse's gift
  (`salvage`), a fishing job's pay and its fish sold (`job`, `deal`).
- Not clicks, left alone: the steady rate (no coin, as before), the first sale's one coin (Home 06a),
  the shower on coming back (`away`).

Pictures: `coin-apple.png`, `coin-apple-close.png`, `coin-apple-flying.png`, and the same three for
`coin-wheat-field`. Tests: `gold.test.ts` (coinFrom and coinTaken: one coin, no second), `ripe.test.ts`
(the coin at the tap, far or near; the pay raises no second), `discovery.test.ts` (six cards, one coin).

**2. Gold a second: done.** `count.ts` and one rule in `lights.css`. The rate sits inside the gold's own
button, so it comes and goes with the gold; 12 px, the count's ink and weight; written only when the
rate's tenth changes; nothing moves it. The scene reads "3,127 +2.4/s" and people 60. Two seconds on,
with gold at 3,139, it still read "+2.4/s". At 1024 × 700 the count's box is 814 to 1014 across and 60 to
96 down, the goal line under it 102 to 134: nothing overlaps. Pictures: `rate.png`, `rate-close.png`,
`rate-1024.png`, `rate-1024-close.png`. It uses the shared `rateText` (words.ts, not changed): one place
of decimals under 10, whole numbers from 10 ("+18/s"). A town earning nothing reads "+0.0/s".

**3. A timber mark: done.** `spar-hand.ts`: `TIMBER_SVG`, a small log lying a little uphill in the same
bubble: the sawn end in paper with one ring, the bark shaded in the bubble's ink, a lopped branch's
stub. A tree wears it; a spar keeps `HAND_SVG`. The note `hands.tree` said "Tap the hand over a tree"; it
now says "Tap the log over a tree: someone will fell it and bring the wood." in nine languages
(`hands.lines.ts`). Pictures: `timber.png`, `timber-close.png` (three trees marked). Test:
`spar-hand.test.ts` (new).

**4. Checks.** The ten test files beside what was touched (gold, ripe, discovery, landfall, finds, the
towns' landing, loading and trader, spar-hand, words): 76 passed, none failed. `tsc --noEmit`: clean.
eslint with no warnings allowed on the thirteen files touched: clean. Free build line after the last
code commit: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`. No page errors in any look.

**Not done.**
- No picture of the trader's, salvage's, Discovery's or barrel's coin: no prepared scene sets those
  clicks up. They are covered by the tests above and by the finds, towns and landfall suites passing.
- The spar's hand was not looked at in the built game after the change (the test only).
- `count.ts` has no unit test: the tests run without a page. The rate was read off the page in the look.
- `npm run perf:edit` was not run.

**Traps and asks.**
- The number follows the coin. The rules pay a tapped crop when the load is carried in, so the coin
  rises at the click and the count goes up some seconds later. Paying at the tap is a rules change
  (what pays what), outside this order. Ask: should a tapped crop pay at the tap?
- A barn's or a taught gatherer's own gathering pays with `why: 'gather'` too, so each load raises a
  coin from the building with no click. It reads as steady income with a coin. Ask: should the rules
  tell a tapped gather from an automatic one, so only the tap raises a coin?
- The guide's step at `src/ui/lights/guide/steps.ts:403` shows `hands.tree`; I did not touch the
  guide, only the line it reads. Anything else in the guide or the logbook that says "hand" for a tree
  is theirs to change.
- I once ran the whole folder `src/life/lights/home/scenes`, which holds `landing.sweep.test.ts` (300
  seeds, a 180 s limit). That run took 286 s, over the four-minute rule, and reported 145 passed, 1
  failed: the sweep, marked at its own first line, as a time-out is. It imports nothing I changed. I
  did not find the cause and did not run it again. The gate should run it once on a quiet machine.
- In `coin-wheat-field-close.png` the rising coin passes over a tree's mark beside the field for a
  moment.
- The mark is as small as every other bubble at the usual zoom; it reads as a log, not as fine detail.

## Director's notes (after the merge, 2026-12-13)
Merged at a8cc400c; seen on the trunk's preview in `ready=goods`: "3,124 +2.4/s", a log over three trees,
the apple's coin up from the tap. Typecheck, eslint and the Free build line clean.
- Both asks are yes, and are order 10b (rules, Opus): a tap pays at the tap; what the town gathers by
  itself pays with its own `why` and no coin, and is in the gold a second.
- The guide's and the logbook's words for a tree follow `hands.tree` (Home 09 checks).
- The sweep's time-out in your folder run is the known one (it passes alone; the gate runs it alone).
- Seen and left: with a piece in hand and no Blocks, the red can't-build box shows on the square under a
  tapped bubble (06b5's list).
- Unseen: the trader's, the salvage's, the Discovery's and the barrel's one coin (tests only).
