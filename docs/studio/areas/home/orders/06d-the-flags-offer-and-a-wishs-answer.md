# 06d the Flag's offer and a wish's answer, said by the rules            (fix, rules only)
Model: Opus   Branch: studio/home/06d-offer-and-answer   From: lights/main with 06b merged
Starts: now, beside 06b2 (which has the interface; you have the rules). Browser: no. About 50 turns: stop
at 60 whatever is left, with the Result written.

## What the player gets
Nothing she can see yet: two true answers the interface has been guessing at. The bar will show the Flag
exactly when the rules would let it be planted, and a tap on a home's wish will be able to point at the
thing that answers it.

## Done when
1. **The Flag's offer is public.** The Empire says whether the Flag may be planted now, and if not, what
   is missing as numbers the interface can put in a line (people short of twelve; goods short of three, and
   which are had). One call, on the public face the interface already reads (`src/ui/lights/api.ts` reads
   it: find what it reads and say it there). It is the rules' own offer in `src/empire/lights/home/offer.ts`,
   not a second copy of the sum. Tests: at 11 people and three goods, at 12 and two, at 12 and three, and
   that once offered it stays offered.
2. **What answers a wish.** For a home's wish the rules say what would answer it, as one of: a piece to
   build (which, and that none stands); a seller to set nearer (which piece sells it, the square range it
   must stand in for this home, the nearest one standing and how far it is); hands (which piece is short,
   by how many). The case seen in the game is "grain is made but sold too far" on seed 7 with no seller at
   all: that one must come back as something a player can do. Tests for each kind, and one on the world
   `ready=wish` makes (seed 7 and seed 12): every wish there has an answer.
3. **The loaf under fifteen.** A test that plays the rules only: a town of twelve with a wheat field, a
   Windmill, a bakery, an orchard and a Stall. Say in the Result, with numbers, whether a loaf is baked and
   sold, how long the first one takes, and what is unstaffed. Change nothing here: the numbers are for the
   director.
4. Old saves load: nothing new is kept, or if something is, an older save without it loads and plays (a
   test). Targeted tests only (`src/empire/lights/home`, and any scene test you add), typecheck and eslint
   on your files, the Free build line unchanged.

## Yours to touch
`src/empire/lights/home/**`, the Empire's public face where the interface reads it (the smallest addition),
new tests beside them. Nothing under `src/ui` and nothing under `src/life/lights/home/scenes` but a new
test file of your own: 06b2 is in both.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). The Result and the Director's notes of
`06b-a-chain-a-wish-the-flag.md` (Asks 1 and 2). `src/ui/lights/guide/offer.ts` (the estimate yours
replaces; do not edit it, 06b3 will point it at yours).

## Not in this order
Any change to when the Flag is offered, to what a home wishes for, or to prices. Anything drawn.

## Result   (the builder fills this in, then stops)

All four lines done, rules only, no browser (none was asked). Commits on `studio/home/06d-offer-and-answer`.

**Built**

- `src/empire/lights/home/offer.ts`: `flagOffer(facts, latched)`, the rules' own `offered('flag')` with what is
  missing. `OfferFacts` gains `bestHas` (the goods of the best-served home). `rules.ts` reads it through
  `offeredNow('flag')`, so the tray's specials and the public call say the same thing, and latches it: the first
  time it is offered, Home's bag gets `flagOffered: true` (beside `sold`), so once offered it stays offered,
  through a reload too.
- `src/empire/lights/home/answer.ts`: `answerTo` (pure), `walkSteps` (steps on foot from a home's door to each
  producer, over the town's walking graph, up to CARRY.reach), `sellersOf`, `workersOf`.
- `src/empire/lights-api.ts`: two calls on `Empire` and their types, `FlagOffer` and `WishAnswer`. `homeApi`
  in `rules.ts` gives them.

**The two calls**

`flagOffer(): FlagOffer` where
`FlagOffer = { offered: boolean; people: number; peopleShort: number; goods: readonly Good[]; goodsShort: number; need: { people: 12; goods: 3 } }`.
For example, at 12 people with apples and loaves at the best home:
`{ offered: false, people: 12, peopleShort: 0, goods: ['apples','loaves'], goodsShort: 1, need: { people: 12, goods: 3 } }`.

`wishAnswer(w: Pick<Wish,'home'|'good'>): WishAnswer | null` (null: that home lacks nothing now), where `WishAnswer` is one of
- `{ kind: 'build', good, piece: ProducerKind, entry: string | null, offered: boolean }`: nothing makes it.
- `{ kind: 'nearer', good, piece, within: { at: door, steps }, nearest: { key, at, steps, onFoot } | null, from: { key, kind, at, steps } | null }`:
  it is made, but no `piece` stands near enough. `within.steps` is 16 for a seller (the Stall first) and 10 for
  the maker itself when no seller holds the good (grain, flour). `nearest` is counted on foot where the walk
  is known (`onFoot: true`), else along the grid. `from` (sellers only) is the staffed maker nearest the door; a
  seller takes loads from at most `from.steps` (60) steps.
- `{ kind: 'hands', good, piece: { key, kind, at }, short: number, people: number }`: the maker is shut (or a
  seller of the good within 16 steps is shut). `short` is how many workers the town lacks in all; `people` is how
  many more people bring the next worker (0: there are workers enough, but none lives within reach).

Seed 7, `ready=wish`, home 531 wishes for grain, made but sold too far:
`{ kind: 'nearer', good: 'grain', piece: 'wheat-field', within: { at: <door>, steps: 10 }, nearest: { key: 'wheat-field@1320393', steps: 30, onFoot: true }, from: null }`.
So: a wheat field within ten steps on foot of that door. The one standing is 5 squares away along the grid
but 30 on foot. All three wishes on seed 7 and on seed 12 are grain with this answer (on seed 12 the nearest
is 12 to 28 steps; for one home no walk reaches the field within 60, so it is 12 along the grid,
`onFoot: false`).

**Line 3, the loaf under fifteen** (`loaf-under-fifteen.test.ts`, rules only, seed 1 flat land). The test
lays a wheat field with the Windmill at its end, a bakery (a two-storey house on a small plaza), a Stall on the
plaza, an orchard of 3 x 2 trees, and cottages for 14. Gold is known and the town has sold. People come by the
boats:
- second 16: 4 people, staffed bakery and wheat field.
- second 60: 8 people, plus the Stall.
- second 105: 12 people, plus the Windmill. Flour is carried to the bakery and loaves to the Stall that same
  second: **a loaf is baked and sold with twelve people.** Each link has share 1.00: grain field to mill 0
  steps, flour mill to bakery 5 steps, loaves bakery to Stall 3 steps by cart.
- **Unstaffed at twelve: the orchard and two hives** (the orchard's trees also make two `hives` producers).
  Twelve people give four workers (the first person, then every third), and there are seven producers.
- second 145: 14 people, and the orchard is staffed. The two hives are still shut (all seven want 19 people).
  Since the Stall sells a load every 30 s, the shares drop to 0.67.
- How long the first loaf takes: the rules carry it the moment the fourth worker takes the Windmill (second
  105 here, waiting on the boats). By the rules' cadence (a load every 40 s at each step, carried at 0.8 steps
  a second) the first loaf reaches the Stall about **130 s** after that. The rules do not time single loads,
  so this is the cadence's sum, not a watched loaf.
- At twelve the Flag is offered here: the best home has loaves, grain and flour (field and mill within 10
  steps of it).

**Not done**

- Nothing was drawn and nothing in `src/ui` was touched. `guide/offer.ts` and `wanted.ts` still use their own
  estimates; 06b3 points them at these calls.
- The interface's estimate also counts "a town past chapter 2" as offered. The rules' offer does not (it
  counts a planted Flag, the idea `flag`, or the new mark). An old save in chapter 3 or later with no Flag
  standing, no `flag` idea and no mark would see no Flag on the bar once 06b3 switches over. That is rare (the
  idea is marked once a Flag is seen), but it is a difference.
- In a `nearer` answer, `within` is steps on foot from the door. The interface can only mark squares by grid
  steps, which may promise squares that are close along the grid but far on foot (seed 7: 5 squares, 30
  steps). A rules call "would a piece here answer it?" would settle that if 06b3 needs it.

**Asks**

1. Director: on seeds 7 and 12, every wish in `ready=wish` is grain, and grain can only reach a home from a
   staffed wheat field within 10 steps, because no seller holds grain (it goes to the Windmill only). So a
   wish for grain always means "another field by this home". That is a lot to ask for a first wish. Whether
   grain (and flour) should be wishable at all is a rules change this order did not allow.
2. Director: the orchard brings two hives producers with it, and they sit shut and take workers' places in
   the count. A town of twelve with the first chain staffs the chain and leaves the orchard shut. If the
   Flag's three goods should include apples, the orchard needs a 13th person or higher priority than the
   chain.
3. 06b3: read `flagOffer().peopleShort` and `goodsShort`/`goods` for the card's line, and `wishAnswer` for the
   tap (`build`: the almanac entry or the bar's piece; `nearer`: ring the squares within `within.steps` of the
   door and point at `nearest`; `hands`: point at `piece`).

**Checks**

- Tests (named files): `home/flag-offer.test.ts` 7, `home/answer.test.ts` 5, `home/loaf-under-fifteen.test.ts`
  1, `life/lights/home/scenes/wish-answer.test.ts` 2 (seeds 7 and 12), plus the existing
  `home/{first-block,hands,ideas,sale-pays,spars}.test.ts`, `goods.test.ts` and `scenes/wish.test.ts`: 11
  files, 66 tests, all pass.
- `npx tsc --noEmit`: clean. `npx eslint` on the eight changed files: clean.
- Old saves: nothing is kept but the `flagOffered` mark. Saves with no Home bag, an older bag, or a broken
  bag load, play, and are not offered the Flag with nobody (`flag-offer.test.ts`).
- Free build: `node tools/digest.mjs | grep -v '^empire\.' | shasum` printed
  `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

## Director's notes (after the merge, 2026-12-13)

Merged as `0646bccd`. Free build line held, typecheck and eslint clean. A clean run: 55 tool calls, every
line done, the numbers asked for given exactly. The one new mark in a save (`flagOffered`) is accepted:
older saves without it are tested.

**What the numbers say, and my rulings.** The measurement found that the Flag's "three goods" are loaves,
grain and flour: a town is called ready because a home sits beside a field and a mill. And every first
wish is a home asking for raw grain. Neither is what the player should be told. So, order 06e (rules):
- A home eats finished things. Grain and flour are never wished for and never count among a home's goods.
- The Flag is offered at twelve people and **two** finished goods at one home (apples and loaves, in the
  ordinary first town): the orchard working and the first chain done.
- Hands go to pieces in the order they were built, hives last. So her orchard and her Stall keep their
  workers and the newest piece is the one that waits; with five pieces a town of twelve is one worker
  short, a wish says so ("hands"), and one more house answers it. That is the "more hands" lesson, taught
  by a home and not by the guide.
- A rules call "would this piece on this square answer this wish?", so the interface never marks a square
  that is near on the grid and far on foot.

**For 06b3.** Read `flagOffer()` for the bar and the card, `wishAnswer` for the tap. Keep the interface's
"a town past chapter 2 is offered the Flag" as a fallback beside the rules' answer, so no old save ever
loses the Flag from its bar.
