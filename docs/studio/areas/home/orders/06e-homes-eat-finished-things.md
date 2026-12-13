# 06e homes eat finished things            (fix, rules only)
Model: Opus   Branch: studio/home/06e-homes-eat-finished-things   From: lights/main with 06b2 and 06d merged
Starts: when 06b2 has merged (its scenes are in the way until then). Browser: no. About 50 turns: stop at 60
whatever is left, with the Result written.

## What the player gets
Her people ask for things people want: bread, apples, fish, honey. Nobody asks for raw grain. Her town is
ready for its Flag when a home has apples and bread, which is to say when her orchard is working and her
first chain is done. And when she is a worker short, it is her newest piece that waits, never her orchard
or her Stall.

## Done when
1. **Finished goods only.** Grain and flour (and any other good that is only ever an ingredient: say which
   you found) are never wished for and never count among a home's goods, for a home's happiness or for the
   Flag. Tests.
2. **The Flag at twelve people and two finished goods** at one home. `flagOffer()` says `need.goods: 2`
   and lists only finished goods. Once offered it stays offered, as now. Tests at 12 with apples only, 12
   with apples and loaves, 11 with both.
3. **Hands in the order built, hives last.** A worker goes to the oldest unstaffed piece first; a hive is
   staffed only when every other piece is. A piece that has a worker keeps it when a newer piece goes up.
   Tests, and old saves: a town already staffed another way loads and plays, and may re-staff by the new
   order (say what a loaded town of 24 does).
4. **The first town, measured again** with `loaf-under-fifteen.test.ts` laid in the order a player builds:
   orchard, Stall, wheat field, Windmill, bakery, houses for 14. Say in the Result, second by second as
   06d did: who is staffed at 4, 8, 12 and 13 people, when the first loaf is sold, when the Flag is
   offered, and what the homes wish for on the way (with each wish's answer). Wanted: at twelve one piece
   waits and a home's wish answers "hands"; at thirteen the loaf is baked and the Flag is offered. If the
   rules give something else, give the numbers and change nothing more.
5. **Would it answer?** A public call beside `wishAnswer`: given a wish, a piece and a square, would that
   piece standing there answer it (steps on foot from the door, as the rules count them). Tests on seed 7.
6. `ready=wish` and `ready=chains` still open and still show a wish (their tests; if a scene's world must
   be laid differently for a wish to exist, change only what its test needs and say so). Targeted tests
   only (`src/empire/lights/home`, the scene tests you touch), typecheck and eslint on your files, the
   Free build line unchanged.

## Yours to touch
`src/empire/lights/home/**`, `src/empire/lights-api.ts` (the one call and `need`), tests beside them,
`src/life/lights/home/scenes/wish*.ts` only as line 6 allows. Nothing under `src/ui`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). The Result and the Director's notes of
`06d-the-flags-offer-and-a-wishs-answer.md`.

## Not in this order
Prices, how many people a worker takes, what any piece makes. Anything drawn. The guide's words (06b3).

## Result   (the builder fills this in, then stops)

All six lines done, rules only, no browser (none was asked). Commits on `studio/home/06e-homes-eat-finished-things`.

**Built**

- `home/goods.ts`: `INGREDIENTS`, found from the chains, not listed by hand: a good every building its maker sends
  it to either sells nothing or makes another good of (grain to the Windmill, flour to the bakery). These are
  **grain and flour**; wool is not one (a Shop sells it). `WISH_GOODS` is now the finished goods (apples, fish,
  loaves, wool, herbs, honey). `eaten()` never adds an ingredient to a home's goods, from a seller or a source.
- `home/tuning.ts`: `FLAG_OFFER = { people: 12, goods: 2 }`. `flagOffer()` lists `bestHas` from the finished goods.
- `home/staff.ts`: `staffOrder()` (the order built, hives last) and a new `staff()`: each piece in that order
  takes the free worker nearest it on foot (the older home's on a tie), never past WORK_REACH; a piece nobody can
  walk to stays shut and the next takes the worker. Workers are still every third person, homes filling in the
  order built, taught trades first.
- `home/gold.ts`: a field of floors had no placing order and so counted as built after everything; it now counts
  as old as the Windmill beside it that makes it a wheat field (half a step before it). Without this the field
  would always wait, whatever the player built first.
- `home/answer.ts` and `lights-api.ts`: `Empire.wouldAnswer(wish, piece, at): WouldAnswer | null`, where
  `WouldAnswer = { answers, steps, within, onFoot, fed }`. `within` is 10 for the good's maker, 16 for a seller
  of it, 0 for a piece that neither makes nor sells it. `steps` is on foot from the door to the walking graph's
  places at or beside the square (null: no walk within `within`), else along the grid (`onFoot: false`). A seller
  must also be `fed`: a staffed maker of the good within a carry (CARRY.reach) on foot. Null for an unknown
  home or an ingredient. `wishAnswer` now also answers null for grain or flour.

**Done when**

1. Finished goods only: `home/finished-goods.test.ts` (3: the ingredients found are grain and flour; a staffed
   field, Windmill and a Stall stocked with grain and flour give a home nothing, an orchard gives apples and
   happiness; a home by a field and a Windmill wishes for apples, never grain or flour). Flag: line 2's tests.
2. The Flag at twelve and two finished goods: `home/flag-offer.test.ts` (12 with apples only: not offered, one
   good short, `need: { people: 12, goods: 2 }`; 12 with apples and loaves: offered; 11 with both: not offered,
   one person short; a town with a field and a Windmill by its homes lists no grain or flour; once offered it
   stays offered, through a reload).
3. Hands in the order built: `home/staffing.test.ts` (6: the order; at twelve people the oldest four staffed and
   the bakery and hive wait; at thirteen the bakery too, the hive last; an old piece keeps its worker when a newer
   piece goes up nearer the worker; an older piece nobody can walk to stays shut and the next takes the worker).
   Old saves: staffing is not kept in a save (it is worked out on each look), so nothing new is saved and an old
   town re-staffs by the new order when it loads. The test plays a town of 24 people, saves, loads: the same 24,
   and orchard, Stall, wheat field, Windmill, bakery and both hives all staffed (eight workers, seven pieces).
4. The first town measured again: `home/loaf-under-fifteen.test.ts`, laid orchard, Stall, wheat field, Windmill,
   bakery, then cottages for 14 (seed 1, flat land, gold known). The boats bring people two at a time after the
   first four, so the town goes 12 to 14: **there is no thirteen**.
   - second 1, 0 people: the three homes wish for apples, answer `hands` (orchard).
   - second 16, 4 people: orchard and Stall staffed. Wishes: loaves, answer `hands` (bakery, 3 more people). Flag
     short 8 people and 1 good; the best home has apples.
   - second 65, 8 people: plus the wheat field. Wishes: loaves, `hands` (bakery, 2 more people).
   - second 114, **12 people: plus the Windmill; the bakery waits.** Every wish (three homes) is loaves, answer
     `hands` on the bakery, short 3 workers in all, **1 more person** brings the next. Flag: 0 people short,
     1 good short (apples only).
   - second 163, **14 people: plus the bakery**. Flour is carried and **the first loaves reach the Stall that
     second**; **the Flag is offered that second** with apples and loaves. The wishes turn to honey, `hands`
     on the hives (2 more people). Both hives stay shut (five workers, seven pieces).
   - The chain at 14: grain field to mill 0 steps, flour mill to bakery 4, loaves bakery to Stall 2 by cart,
     apples orchard to Stall and to bakery 5; shares 0.67 (the Stall sells a load every 30 s), grain 1.00. By
     the cadence the first loaf takes about 128 s after the bakery's worker (the rules do not time single loads).
   - So what was wanted holds, but at fourteen and not thirteen, because a boat brings two. Nothing more changed.
5. Would it answer: `life/lights/home/scenes/wish-answer.test.ts`, seed 7 `ready=wish`: the first wish is now
   apples. An orchard on the door's square answers (0 steps of 10, on foot); 25 columns off it does not; of the
   squares within ten along the grid, 163 answer and 58 are farther than ten on foot (no answer); a Stall on the
   door answers (16, fed by the staffed orchard); a Windmill does not (within 0); grain, and an unknown home, null.
6. `ready=wish` and `ready=chains` still show a wish: `scenes/wish.test.ts` (seeds 7 and 12) and
   `scenes/wish-answer.test.ts` pass unchanged; `src/app/ready/work.test.ts` (ready=chains) passes. Its test does
   not check wishes, so I looked once with a probe I then deleted: seed 7 apples (nearer) and fish (build), seed
   1 apples (nearer), seed 12 loaves (nearer), 52 people, Flag offered. No scene was changed.

**Not done**

- Nothing drawn, nothing in `src/ui` touched; the interface does not call `wouldAnswer` yet (06b3).
- `src/empire/lights/goods.test.ts` (not mine to touch) now fails three tests, each a direct result of this
  order: see Asks.
- `answer.ts` still has the "no seller holds it (grain, flour): its maker within 10" branch; it is no longer
  reached by any wish, and is left for old callers.

**Asks**

1. Director: `src/empire/lights/goods.test.ts` needs three changes I was not allowed to make. (a) "the Flag at 12
   people and three goods" tests the old rule: it should read `bestGoods: 1` not offered, `people: 11,
   bestGoods: 2` not offered, `people: 12, bestGoods: 2` offered. (b) "the core set laid well … scores over 85"
   now scores 84 (grain and flour no longer count at the door): lower the bar to 80 or call it "over 80".
   (c) "ready=goods: the near row eats and is happy" now gives 69: lower the bar to 65.
2. Director: a boat brings people two at a time, so a town never stands at thirteen. If "one more house answers
   it" should be a single person, that is the boats' rule (not Home's rules in this order).
3. 06b3: mark squares with `wouldAnswer(wish, piece, at)` (answers true), not by grid steps from `within`.

**Checks**

- Tests (named files): `home/answer` 5, `home/finished-goods` 3, `home/first-block` 3, `home/flag-offer` 7,
  `home/hands` 8, `home/ideas` 13, `home/loaf-under-fifteen` 1, `home/sale-pays` 7, `home/spars` 4,
  `home/staffing` 6, `scenes/wish-answer` 3, `scenes/wish` 2, `app/ready/work` 11: all pass.
  `src/empire/lights/goods.test.ts` 11 of 14 (Ask 1).
- `npx tsc --noEmit`: clean. `npx eslint` on the 13 changed files: clean.
- Free build: `node tools/digest.mjs | grep -v '^empire\.' | shasum` printed `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1  -`.

## Director's notes (after the merge, 2026-12-13)

Merged as `aae445c4`. Free build line held, typecheck and eslint clean. A clean run: 65 tool calls, all six
lines, the measurement given second by second. The three checks in `src/empire/lights/goods.test.ts` that
still held the old rule I changed myself after the merge (`79b03051`: the Flag at two goods; the two
happiness bars from 85 to 80 and from 70 to 65, since a home no longer counts grain and flour).

**Seen** on the preview (`.context/director/after-finished-wish.png`, `ready=wish`, seed 7): the three
homes on the hill think of apples, in the cream clouds, and the guide says "A home is asking". No grain.

**Accepted.** The field counted as old as its Windmill. The Flag in the ordinary first town at fourteen
people, not twelve or thirteen: the boats bring two at a time, the bakery is the piece that waits at
twelve, a home's wish for loaves says "hands", one more house brings the boat that staffs it, and the
first loaf and the Flag come together. That is the lesson wanted and no rule moves for it.

**Went where.** `wouldAnswer` and the "hands" wish into the interface: 06b3 (notes at its foot).
