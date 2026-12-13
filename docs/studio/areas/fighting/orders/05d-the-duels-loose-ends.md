# 05d the duel's loose ends            (fix, rules only)
Model: Opus   Branch: studio/fighting/05d-the-duels-loose-ends   From: lights/main with 05c merged
Starts: now. Browser: no. About 40 turns: stop at 50 whatever is left, with the Result written.

## What the player gets
She can never sail her boat through the sloop, the sloop lies square beside her when its grapnels go, and
in the two prepared duels leaving the helm at home moors her as it does anywhere else.

## Done when
In this order, a commit after each.
1. **The scenes.** In `ready=duel` and `ready=duel-lost` nothing a hand can take (the hulk, a find) lies
   within reach of home's berth, so leaving the helm at home moors her. Tests on the scenes as the shell
   opens them.
2. **Never through, whoever turns.** When her own turn would carry her hull into a foe's, the foe is
   shouldered aside (or whatever is simplest inside your files: her boat's own motion is Sea's and is not
   yours). Test: on the every hand's twenty seeded fights the two rectangles never overlap at any tick.
   The three hands' table must not move by more than a fight or two: give it again.
3. **Square on.** At the instant the grapnels are thrown the foe lies within 15 degrees of parallel to
   her, on the twenty seeded approaches and in the test where she lies still.
4. **Her hull by craft.** The duel uses the first boat's rectangle for every craft of hers. If Sea's public
   face already says a craft's length and beam, read it; if it does not, write the Ask with the exact
   call you want and leave the rectangle as it is.
5. A test on the page handle (`window.__lc.duelRings`: its shape, and that `in` counts down to the shot).
6. Targeted tests only (`src/life/lights/fighting/duel`, `src/life/lights/fighting/foes/sloop`), typecheck
   and eslint on your files, the Free build line unchanged.

## Yours to touch
`src/life/lights/fighting/duel/**` (of `duel.show.ts` nothing but what line 5's test needs),
`src/life/lights/fighting/foes/sloop/**` (not `sloop.show.ts`), the duel's two scenes.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` (top). The Result and the Director's notes of
`05c-the-duel-a-real-fight.md`.

## Not in this order
Any number of the fight (hits, wait, reload, speed, lay, the spoil rate): none moves until Derek has
fought it by hand. Anything drawn. The raid (03b). Her sail (Sea 11).

## Result   (the builder fills this in, then stops)
