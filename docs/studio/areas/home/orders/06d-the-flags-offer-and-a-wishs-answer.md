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
