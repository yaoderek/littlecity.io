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
`src/life/lights/fighting/{fleet,duel,foes}/**` (say which), `src/empire/voyage/**`,
`src/life/lights/sea/solid-check.test.ts`.

## Read
`docs/studio/HOW-TO-WORK.md`. The Results and Director's notes of `19b-every-mover-sees-the-pier.md` and
`19c-every-lane-gets-there.md`.

## Not in this order
How fast or how well anyone fights. Where the first boat lies (16b). The salvage (17).

## Result   (the builder fills this in, then stops)


### Line 1: why each kind stalls (read from the check on 21072f75, before any code)
The check's rules' craft on 21072f75: fleet orders arrive 73 of 200, the hulk moves 13 of 37, the sloop closes 27
of 35; 0 through. Each stall below was traced with a probe in the rule (since removed).

- **Fleet order (127 stalls).** `fleet.rules.ts` `sail` steers by its own search, `aimFor` over `fieldTo`: a
  breadth-first field of whole columns (a column counts when its eight neighbours are water), blind to her hull.
  - *No aim* (goods, voyage, duel: every ship in the run to 66.3,93.2; seed 12 cog-3 at 88.0,66.0). She lies in a
    column the field does not reach (a pier's neighbour is not water), more than two cells from any it does reach.
    `aimFor` returns null and she waits for ever. This is the search too small, as in 19c.
  - *A turn refused at a corner* (seed 12: first at 90.1,58.9 heading 127 wanting 345; cog-1 at 88.8,58.2; goods
    first at 63.3,109.2 heading 27 wanting 152). The ten steps (her heading and the turn, 0/±45/±90 off) all lay
    her hull into a pier or nearer a ship of hers than 1.5. The turn in place is then refused too, as her long hull
    swings into the pier. Nothing else is tried, so she waits for ever. This is 19c's Keeper fault, in a second copy.
  - *Her own ships in her way* (boat-mend, goods, fleet: `near 1.5`). `room` refuses any step nearer another ship
    of hers than 1.5, middle to middle. Two cogs side by side at the moorings each wait on the other.
  - *Making no way* (goods cog-1 at 54.3,96.0 heading 270, every run). A step is found each tick, but the aim swings
    between field cells and she goes back and forth on the spot.
  - A stalled ship stays stalled: the check sends the same three cogs from where the last order left them, so one
    stall costs every later run on that place.
- **Hulk adrift (24 stalls).** `hulk.rules.ts` drifts on one straight line at her berth. A drift step is taken only
  when the column 1.5 ahead is water and her hull fits, so at the first pier she is held for good. Several hulks
  never move at all (seed 7 bearing 150, seed 12 bearings 210 and 270, fleet bearing 90): they are laid with a pier
  1.5 off their bow along the drift. No rule turns the drift along what stops it.
- **Sloop in a duel (8 stalls).** `duel.rules.ts` `toward` steers by `pathTo`, its own breadth-first field of whole
  water columns, also blind to her hull.
  - *A way her hull does not fit* (seed 7 bearing 150, seed 12 bearing 330, boat-mend and goods/voyage/duel bearing
    270). The field leads through a column gap by a pier. The sloop's 4.0 by 1.2 hull does not fit (`hullOk`
    false), the field gives the same heading every tick, and she is held on it for ever.
  - *A turn refused at a corner* (seed 12 bearings 90 and 210). The turn toward the field's heading is refused,
    since `open` at her place with the new heading touches, so she keeps a heading she cannot sail. The same fault
    as the fleet's.

So all three kinds stall for 19c's reasons. Two searches (`fieldTo`, `pathTo`) know nothing of the hull and stop
at piers. No turn is tried before stopping. The hulk has no way along at all.
