# 06a5 a Discovery pays Blocks only until the first sale                           (fix, rules)
Model: Opus   Branch: studio/home/06a5-blocks-until-the-sale   From: lights/main with 06a2 merged
Starts: now. Browser: no. About 40 turns.

## What the player gets
Gold arrives once, at the first sale, with its coin. Nothing before that moment puts gold on her bar.

## Why
06a2 found that a Discovery pays its gold as soon as a Stall stands, before the Stall has sold anything:
the count comes up without the first-sale coin (its Result, Asks). Derek: Blocks first, then gold.

## Done when
- Until `firstSale()` has happened (`src/empire/lights/home/gold.ts`), a Discovery gives its Blocks and
  no gold; the gold is not owed later. From the first sale on, nothing changes.
- What a Discovery will pay is asked in one place, and the card and the almanac's sheet show what it
  will truly pay now (no gold promised before the first sale). If that needs a line of screen code
  outside your files, write it under Asks with the exact call; do not edit `src/ui/**`.
- A save made before this change loads; a save with a Stall standing and no sale yet behaves by the new rule.
- Tests: a Discovery before a Stall, between the Stall and its first sale, and after, on seeds 7, 1 and
  12; the sim's first Flag still falls where 06a3 left it (4.4 to 5.0 minutes), or say what moved.
- Targeted tests, typecheck, eslint on your files; the Free build line.

## Yours to touch
`src/empire/lights/home/**` and its tests.

## Read
`docs/studio/HOW-TO-WORK.md`. 06a's Result on `firstSale()`. 06a3's Result.

## Not in this order
Any price. Any screen file (Home 06a4 is working in `src/ui/lights/guide/**`, `src/life/lights/shore/**`
and the scenes).

## Result   (the builder fills this in, then stops)

**Done**
- **Blocks until the first sale.** A Discovery made before the town's first sale pays its Blocks and no gold,
  and the gold is not owed later; from the sale on it pays as before. The sale is a Home fact beside the ideas
  (`ideas.ts` `sold()`): the town holds gold, has bought a Block, or is past the Stall's chapter; it is marked
  `sold: true` in Home's bag (`content['@home']`) the first time it is seen, so it stays sold when the gold is
  spent and the Block's price eases back. (The rules have no hook on the clock's coin, so "holds gold" is the
  sign: under this rule nothing but a sale puts gold in before it.) Test: `home/sale-pays.test.ts`, on seeds 7,
  1 and 12: a Discovery before a Stall (the green), between the Stall and its first sale (the chapel: gold 0,
  Blocks paid, the town's gold still 0), played to the Stall's first coin (the gold is the sale's alone), then
  after (the town hall: gold paid, and added to the bar).
- **One place.** `prizeNow(cost, { knowsGold, sold, made }, plot)` in `home/discover.ts` is the whole sum
  (the size, the pencil's half again, Home 02's first few 2 to 4 before gold, no gold before the sale); the
  rules' `discover()` pays exactly that. The screen asks it through `discoveryPays(e, cost, plot?)` in
  `home/rules.ts` (null for an Empire these rules did not make). Test: `sale-pays.test.ts` "one place".
  The card already shows coins only when the `discovered` event carries gold, and the almanac's sheet shows
  Blocks only, so neither promises gold today; the Ask below makes the sheet ask the one place.
- **Saves.** Nothing new is needed to load: a missing bag, a bag without `sold`, or a bag that is not an
  object never throws. A save made before this change that holds gold counts as sold; one with a Stall and no
  gold (no sale) pays Blocks only; a save made now with a Stall and no sale keeps the new rule when reloaded.
  Tests: `sale-pays.test.ts` "a save with a Stall standing…", "a save made before this change loads…".
- **The sim's first Flag did not move:** 4.43 / 4.95 / 4.95 min (20 seeds × 3 players), as 06a3 left it;
  `sim.test.ts` 16 of 16 pass.

**Traps**
- A save made before this change whose gold came only from Discoveries (a Stall standing, no sale) counts as
  sold: its count is already up, so nothing is lost or shown twice.
- The barrel (the first spar) still pays gold once gold is known, sale or not. It comes on the first night,
  before the Stall in every play seen, so it has not mattered; if it should wait for the sale too, it is one
  line in `rules.ts` `sparPays`/`feedSpar` (`goldKnown()` to `goldKnown() && ideas.sold()`).

**Asks**
- **Two tests outside my folder now fail, both because they expected a Discovery's gold before any sale:**
  `src/empire/lights/discover.test.ts` "the first shop pays its prize in blocks and gold, once" (the shop is a
  seller, so gold is known, but nothing was sold): line 23 to
  `expect(shop).toMatchObject({ blocks: prizeOf(entry('shop')).blocks, gold: 0 });`.
  `src/empire/lights/rounda.test.ts` "a thing made only of free ground pays the least prize (2 blocks, 8
  gold)" (`knowingGold()` knows gold but has not sold): in `src/empire/lights/testing.ts` `knowingGold` give
  the bag `{ '@home': { once: ['gold'], sold: true } }` ("a town that knows gold and has sold"), or in that
  test only use `createEmpire(1, { ...createEmpire(1, null, 0).snapshot() as object, content: { '@home': { once: ['gold'], sold: true } } }, 0)`.
- **The almanac's sheet (`src/ui/lights/almanac.ts` `paysOf`)** repeats the rules' Home 02 sum. To ask the one
  place, replace its last two lines with
  `return discoveryPays(e, recipeOf(found).blocks)?.blocks ?? prizeFor(recipeOf(found).blocks).blocks;`
  (import `discoveryPays` from `@/empire/lights/home/rules`; `AlmanacEmpire` must carry `knows`, it already
  does). If the sheet ever shows a Discovery's gold, it is `discoveryPays(e, cost).gold` (0 before the sale).

Tests run: `src/empire/lights/home/` (with the new `sale-pays.test.ts`, 6), `discover`, `rounda`, `sources`,
`chains`, `goods`, `empire`, `finds`, `chapters` (134 pass, the 2 above fail); `sim`, `towns`,
`life/lights/discovery`, `life/lights/home/scenes/` (first-sale, hands, over-the-water, plot, second-block),
`ui/lights/almanac`, `almanac.told` (137 pass). Typecheck clean; eslint clean on my four files. Free build:
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

### Follow-up (the Asks applied)
- `discover.test.ts`: the first shop pays its Blocks and gold 0 before the first sale; the test's name says so.
- `testing.ts` `knowingGold` now gives a town that knows gold and has sold (`sold: true`): every user of it meant a town where gold is paid as before, and `empire.test.ts` "keep the fire in" needs it for the barrel; `rounda.test.ts` passes unchanged.
- `almanac.ts` `paysOf` asks `discoveryPays`; for an Empire the rules did not make (the tests' stand-ins) it asks `prizeNow` with the town's `knows('gold')` and `made`, so the sum lives only in `home/discover.ts`.
- The barrel waits for the first sale too (`sparPays`/`feedSpar`: `goldKnown() && ideas.sold()`); test in `home/sale-pays.test.ts`.

## Director's notes (after the merge)
- Merged with its follow-up. The follow-up changed `knowingGold` in `src/empire/lights/testing.ts` to mean
  a town that has sold: right, every user of it meant that.
- Ruled and applied: the first spar's barrel waits for the first sale too.
- Not seen on screen by anyone: there is nothing new to see until a Discovery is made between the Stall
  and its first sale. 06a4's timed plays are where a wrong count would show; its builder is told.
