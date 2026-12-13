# 06a3 the first Blocks' price                                                  (fix, small)
Model: Opus   Branch: studio/home/06a3-the-first-blocks-price   From: lights/main with 06a merged
Starts: now. Browser: no. About 50 turns.

## What the player gets
About a minute after her first sale she can buy a Block, and the next few come quickly: gold is plainly
good for something on the first morning. Later Blocks cost what they cost today.

## Why (the director's ruling on 06a's Ask)
A Block costs 55 gold and 10% more each time (`BLOCK_PRICE` in `src/empire/lights/shared/tuning.ts`). That
was sized on "about a minute of a young town's gold", but her first Stall earns 0.14 to 0.24 gold a
second: four to six minutes after the first sale with nothing new to do. The first ten Blocks ease in.

## Done when
- **The price eases in over the first ten bought.** `BLOCK_PRICE = { first: 55, growth: 1.1, ease: { from:
  0.18, by: 0.082 } }`: the `i`-th Block bought (from 0) costs `first × growth^i × min(1, from + by × i)`,
  summed and rounded as `blockPrice(n)` does today (`shared/ledger.ts`). That is about 10, 16, 23, 31, 41,
  52, 65, 81, 99, 119, then today's curve from the eleventh (143). A test holds those numbers and that
  from the eleventh on the price is today's to the coin.
- **Sized by the sim.** With one Stall on seeds 7, 1 and 12 the first Block can be bought 40 to 80 s after
  the first sale. If not, move `ease.from` only (never `first` or `growth`) and say what it ended on.
- **What moved.** The sim's times before and after, in the Result: the flag (today 7.6 to 8.6 minutes),
  and every other time the sim's tests hold. A test whose band the new price breaks is brought to the new
  number only if the new number is the earlier one and within a fifth of the old; anything else is an Ask.
- **Old saves.** A save with Blocks already bought loads and pays the eased price for its next (the count
  bought is what is saved, the price is worked out): a test with a save of 3 bought and one of 30 bought.
- **A town's deals are unchanged** (`neighbours/rules.ts` prices its lots off `BLOCK_PRICE.first × n`):
  the test that holds them still passes untouched.
- **Two rulings carried from 05c**, both in `src/empire/lights/home/` (`discover.ts`, the first shapes'
  rules): the Lookout cottage is offered only when a height lies by her town; and "nothing is found
  before the third Block is spent" is held inside `discover()` itself, so the guide and the scenes stop
  carrying it (leave the guide's own files alone: say in the Result which lines of
  `src/ui/lights/guide/**` and `src/life/lights/home/scenes/**` can now go, for 06b).
- Targeted tests (`src/empire/lights/shared`, `src/empire/lights/home`, `src/empire/lights/sim.test.ts`
  once, `src/empire/lights/neighbours`, `src/empire/lights/empire.test.ts -t save`), typecheck and eslint
  clean on your files, the Free build line unchanged.

## Yours to touch
`src/empire/lights/shared/tuning.ts` (`BLOCK_PRICE` only), `shared/ledger.ts` (`blockPrice` only),
`src/empire/lights/home/discover.ts` and the first shapes' rules, their tests, the sim's tests' bands as
ruled above. Nothing under `src/ui`, `src/life` or `src/app`.

## Read
`docs/studio/HOW-TO-WORK.md`. 06a's Result (the Ask). 05c's Director's notes (the two rulings).

## Not in this order
The Stall's rate. The gold card. Anything drawn.

## Result   (the builder fills this in, then stops)

**Done** (commits `96ee86f5`, `16b7dd5b`, `0ae89c26`)
- The price eases in over the first ten bought. `BLOCK_PRICE = { first: 55, growth: 1.1, ease: { from: 0.24,
  by: 0.082 } }`; `blockPrice(n)` sums `first × growth^i × min(1, from + by × i)` from the count bought and
  rounds up as before. One at a time: 14, 20, 27, 36, 46, 58, 72, 88, 106, 127, then 143 (the old eleventh).
  Proved by `shared/ledger.test.ts` "the first ten ease in" and "from the eleventh on the price is the old one
  to the coin" (every count from 10 to 59, one and five at a time). (With `from: 0.18` the ruled list rounds
  up to 10, 16, 23, 32, 41, 53, 66, 81, 99, 120: `blockPrice` rounds up, the order's list was rounded.)
- Sized by the play. `ease.from` 0.18 gave the first Block 36.25 to 37 s after the first sale with one Stall
  (seeds 7, 1, 12; Stall 0.19 gold/s), under 40, so it moved to **0.24** (only `from`): **52.75 s on seed 7,
  52 s on seed 1, 52 s on seed 12**. Proved by `home/first-block.test.ts` (opens `ready=first-sale` as the shell
  does, plays to the first sale, then to the first Block's price, and buys it). The pacing sim's model player
  does not play the first-sale morning, so the scene is what sizes it.
- Old saves. `shared/ledger.test.ts`: a save with 3 bought pays 36 then 46; one with 30 bought pays the old
  curve. The count bought is all that is saved; nothing new is saved.
- A town's deals unchanged: `neighbours` and `towns.test.ts` pass untouched (they price off `first × n`).
- The Lookout cottage is offered only when a height lies by her town: `discover.ts` `heightBy(shape)` (her
  island's ground rises two levels or more, R-H14's own test for a lookout) and `suggest(…, height)`; the
  rules read it from the town last seen. `discover.test.ts` "suggest leaves it out without a height", "a flat
  island has no height; a hill of two levels is one".
- Two tests that held the first price at `BLOCK_PRICE.first` now hold the eased first price
  (`sources.test.ts`, `rounda.test.ts` mend 5: easing back ends on the eased first price, 14).

**The sim before and after** (20 seeds × 3 players, min / median / max): flag 4.43 / 4.95 / 4.95 min both
(not 7.6 to 8.6: the old comment in `tuning.ts` was stale, removed); longest idle 10 / 30 / 30 s both; beacon
relit 13.53 / 18.30 / 18.30 both; Lighthouse after the beacon 3.25 / 3.60 / 6.48 both; chapter 4 after the
beacon 13.92 / 14.93 / 17.40 both; active minutes 15 both; chapter 5 47.70 / 48.45 / 49.67 both; 8 h away at
chapter 5 2,157 both; Red Sails after chapter 5 52.02 / 52.48 / 54.30 before, 52.20 / 52.48 / 54.30 after;
8 h away at chapter 6 4,456 / 4,538 / 4,578 both; never stuck, nothing unmakeable, fleet 3 cogs 2 squads.
No band moved; `sim.test.ts` 16 of 16 pass.

**Not done**
- "Nothing is found before the third Block is spent" is not yet held inside `discover()`. Built and taken out
  for the budget: put in `rules.ts` `discover()` (`(ctx.spent?.blocks ?? 0) >= 3`), it breaks four tests that
  see small things with the bare rules (no `first-shape` content): `discover.test.ts` "the first shop pays…"
  and "the empire's suggestions follow…", `home/ideas.test.ts` "a Discovery pays Blocks only…" (the green and
  the orchard spend no Blocks), `rounda.test.ts` "built inside the pencil…". Each needs three House Blocks set
  down first in its town. The game itself already holds the rule (the `first-shape` wrapper), so nothing
  played changes either way. When it lands, these can go: `src/life/lights/home/first-shape/first-shape.rules.ts`
  lines 61 to 65 (the `ctx.discover` wrapper) and `FIRST_FINDS` with its comment (lines 12 to 17, 28 to 29).
  I found no copy of the hold in `src/ui/lights/guide/**` or `src/life/lights/home/scenes/**` to list.

**Traps**
- `ctx.spent.blocks` counts structural Blocks only: a shop's stall, fences and greenery do not count, so a
  "three Blocks" hold reads differently from "three things set down".
- The Lookout flag lives in a `WeakMap` by ctx in `home/rules.ts` (install and api are separate closures);
  before the first `see()` it is not offered.
- vitest swallows `console.log` here; write measurements to a file.

**Asks**
- 06b or a later Home order: finish the hold in `discover()` as above (and the four tests), then drop the
  `first-shape` wrapper.
- The `ready=first-sale` scene's own test could hold the first Block's wait too; it is in `src/life`, not mine.

Tests run: `shared` + `home` + `discover` + `neighbours` + `towns` + `sources` + `rounda` + `almanac.told`
(155 pass), `empire.test.ts -t save` (3 pass), `sim.test.ts` once at the end (16 pass). Typecheck and eslint
clean on my files. Free build: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

## Director's notes (after the merge)
- Merged as it stands. Rules only, nothing to see until 06a2's `ready=first-block`: the first Block costs
  14 gold (`ease.from` 0.24), about 52 s after the first sale on seeds 7, 1 and 12; from the eleventh the
  price is the old one. The sim's flag is at 4.4 to 5 minutes and did not move.
- Ruled: the hold "nothing is found before the third Block is spent" stays in the first-shape wrapper.
  Play is the same either way and moving it costs four tests their set-up: my 05c ruling is withdrawn,
  nobody is to pick it up.
- The Lookout cottage is offered only where her island rises two levels: to be looked at on the almanac's
  sheet on a flat seed and on seed 23 when 06b is seen.
