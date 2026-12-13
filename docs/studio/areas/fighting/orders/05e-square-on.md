# 05e square on, and the last of the overlap            (fix, rules only)
Model: Opus   Branch: studio/fighting/05e-square-on   From: lights/main with 05d and Sea 12 merged
Starts: now. Browser: no. About 35 turns: stop at 45 whatever is left, with the Result written.

## What the player gets
The sloop lies square beside her when its grapnels go, and her hull and its hull never share water, not
by a hand's width.

## Done when
In this order, a commit after each.
1. **The last 0.13.** On the every hand's twenty seeded fights the two hulls' rectangles never overlap at
   any tick. 05d's guess was that the sloop's own tick moves it after the duel's tick has shouldered it
   aside: find out, and mend it where it is. The "three hands" test then asserts no overlap for all
   three hands. The table must not move by more than a fight or two: give it again.
2. **Square on.** At the instant the grapnels are thrown the foe lies within 15 degrees of parallel to
   her, on the twenty seeded approaches and in the test where she lies still.
3. A test on the page handle (`window.__lc.duelRings`: its shape, and that `in` counts down to the shot).
4. Targeted tests only (`src/life/lights/fighting/duel`, `src/life/lights/fighting/foes/sloop`), typecheck
   and eslint on your files, the Free build line unchanged.

## Yours to touch
`src/life/lights/fighting/duel/**` (of `duel.show.ts` nothing but what line 3's test needs),
`src/life/lights/fighting/foes/sloop/**` (not `sloop.show.ts`).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` (top). The Results and Director's notes of
`05c-the-duel-a-real-fight.md` and `05d-the-duels-loose-ends.md`.

## Not in this order
Any number of the fight (hits, wait, reload, speed, lay, the spoil rate): none moves until Derek has
fought it by hand. Her hull by craft (it waits for Sea). Anything drawn. The raid (03b).

## Result   (the builder fills this in, then stops)
