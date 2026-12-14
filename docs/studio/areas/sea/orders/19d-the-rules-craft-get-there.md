# 19d the rules' craft get there            (fix, rules with a headless check; the director looks after the merge)
Model: Opus   Branch: studio/sea/19d-the-rules-craft-get-there   From: lights/main at f3199022 or later
Starts: now. Browser: no. About 90 turns: stop at 120 whatever is left, with the Result written.

## Why
Sea 19b made the craft moved by the rules (fleet command, the hulk adrift, the sloop in a duel) see everything
built as solid, and 19c made her ships' and the trader's lanes always arrive. But the rules' craft still stall:
in `solid-check.test.ts` a fleet order arrives in 73 of 200 runs within 90 s (171 before 19b, through piers),
the hulk moves in 13 of 37 (36 before), the sloop closes to 10 columns in 27 of 35 (35 before). A ship you send
that never gets there, or a foe that stops at a pier, is as broken as one through it.

## What the player gets
A fleet order goes round whatever is built and arrives; the sloop comes for her round piers; the hulk drifts on.

## Done when
A commit after each line.
1. **Look first.** Name why each kind stalls (which corner, which search, which rule), in the Result before code.
   19c's causes for the lanes (a turn refused at a corner, a hairpin, a search too small) are likely the same:
   see its Result.
2. **One way of going round.** The rules' craft use 19c's way (the turn before stopping, the whole-sea search
   with no hairpin) and not a second copy of it.
3. **The numbers.** Fleet orders arrive in at least 190 of 200 within the time a straight sail plus the way
   round takes (say the limit); the hulk moves in at least 34 of 37; the sloop closes in at least 33 of 35.
   Still 0 runs through anything. Where one cannot (walled off), it says why in the test.
4. **The check requires it.** `solid-check.test.ts` fails under those numbers. The duel's balance is not changed:
   rerun Fighting 05f's three-cogs-against-five number and 10a's hand-that-leads number, before and after.
5. Targeted tests, typecheck, eslint on your files, the Free build line unchanged, old saves load.

## Yours to touch
`src/life/lights/fighting/{fleet,duel,sloop,hulk}/**` (say which), `src/empire/voyage/**`,
`src/life/lights/sea/solid-check.test.ts`.

## Read
`docs/studio/HOW-TO-WORK.md`. The Results and Director's notes of `19b-every-mover-sees-the-pier.md` and
`19c-every-lane-gets-there.md`.

## Not in this order
How fast or how well anyone fights. Where the first boat lies (16b). The salvage (17).

## Result   (the builder fills this in, then stops)

