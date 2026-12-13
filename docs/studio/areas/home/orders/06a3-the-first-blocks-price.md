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
