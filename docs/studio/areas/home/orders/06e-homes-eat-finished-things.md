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
