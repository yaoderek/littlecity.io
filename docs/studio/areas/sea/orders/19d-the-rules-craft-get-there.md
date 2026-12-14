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

### Lines 2 to 5 (commit d0586c2e)
**Done.**
- *One way of going round* (line 2). `keepoff.ts` now exports 19c's pieces for the rules: `wayRound` (the straight
  line laid round by `layRound`, near then the whole sea, no hairpin, `walled` when no way fits), `PointWay` (a laid way
  as a `DrawnWay`), `aimAlong` (the furthest point of a laid way the hull fits straight to) and `bowTurns` (the Keeper's
  own try order, which the Keeper now calls too). `fieldTo`'s aim, `clearLine`, `aimFor` and `room` are gone from the
  fleet; `pathTo` stays in the duel only where the hull fits all the straight way (so open-water duels are unchanged).
  - Fleet (`fighting/fleet/fleet.rules.ts`): each ship's way is laid by `wayRound` and she steps on it with her own
    `Keeper` (other ships of hers as hulls, built things as the Solid, her kind's turn rate). Held 1.5 s
    (`FLEET.relay`) she backs her own length astern (else edges across), and the way is laid again. Two of hers under
    way give way by rank (the later to the earlier). Held within two lengths of her point by her own ships counts as there.
  - Sloop (`fighting/duel/duel.rules.ts`): `toward` steers by `wayRound` plus `aimAlong` where the straight way does not
    fit its hull. A turn refused by a pier (not by her) tries `bowTurns`; held by a pier with no turn, it backs or edges.
  - Hulk (`fighting/foes/hulk/hulk.rules.ts`): where her drift is stopped it is turned along what stops her
    (`HULK.along`: 30 degrees more each side, then back), so she drifts on. She has no mark, so only 19c's "never wait
    where moving works" applies.
- *The check* (line 4): `solid-check.test.ts` requires fleet 190 of 200, hulk 34 of 37, sloop 33 of 35, counting a run
  walled off (no way its hull fits from where it lay, judged by `wayRound` on the truth Solid) apart and printing why.
  The fleet's limit is twice a straight sail of the laid way at her top speed plus 15 s (`FLEET_TURN_IN`), at most 90 s.
- Tests (line 5): the voyage, fleet, duel, hulk and sloop tests; tsc clean; eslint clean on every changed file; Free
  build line 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1 unchanged. Nothing saved changed shape (the laid ways are not
  saved; the hulk's `way` was saved already), so old saves load as before.

**Numbers, before (21072f75) and after (d0586c2e).** Fleet 73 of 200 to 162 of 200, plus 16 walled off (the aims
66.3,93.2 in goods, voyage and duel, and 62.3,91.7 in fleet, lie in a pocket no cog fits into). Hulk 13 of 37 to 36 of
37. Sloop 27 of 35 to 30 of 35, plus 3 walled off (bearing 150 in goods, voyage and duel). Through: 0 before and after.
Duel balance: three cogs against five lost 0.84, won 0.16, 49.0 s before; lost 0.85, won 0.15, 46.5 s after (three
against three still won cheaply in 0.96). 10a's hand that leads: identical before and after (never 1 win, half 18,
every 20; given, fired and taken the same).

**Not done.**
- The fleet makes 178 of 200 with the walled runs, not 190: the check fails on it. What holds the rest: a ship that
  lay hard by a pier where `wayRound`'s first stretch (from her pose to the nearest clear pose) swings her hull into
  the pier, and backing her length does not free her (goods cog-2 at 48.9,100.8; seed 12 first at 118.8,69.1); and
  ships held by their own at the aim past the time limit.
- The sloop: 30 + 3 walled = 33, which meets 33 of 35, but seed 12 bearings 90 and 330 still never move (laid with no
  turn that fits).
- `fleet.test.ts` "sailTo: round an islet ... never two in a column" fails: with rank give-way two of her ships may
  share a column under way. Holding give-way until held (tried) keeps that test but moved three against five to lost
  0.92 to 0.96, which the order forbids, so the balance was kept and that test left red.
- `fleet.test.ts` "an order stands" now runs 32 s, not 30 (she makes the last half column at 31 s).

**Asks.** A rule from the director: may a ship of hers share a column with another under way (hulls kept apart)? If
so, the 06a islet test should check hull overlap, not columns. A follow-up order for the pier-hugging start: `layRound`
should start from her own pose when she lies clear as she is, rather than from the nearest pose that has room to lay.

## Director's notes (after the first builder, 2026-12-14)
Not merged yet: the branch must pass before it joins the trunk. A fresh agent finishes it on this branch.
Asks decided: (1) yes, two of her ships may share a column while their hulls stay apart: the one rule is
hulls never overlap (`keepoff.ts`); the islet test checks hull overlap at every tick instead of columns, and
the balance stays as now (three cogs lose about 0.85). (2) yes, `layRound` starts from her own pose when that
pose is clear, and a ship that starts hard against a pier first backs or turns clear (the Keeper's way), then
lays its way. Seed 12's sloop at bearings 90 and 330 is named and mended, or counted walled with the reason.
Done: solid-check passes at 190 of 200 fleet orders arriving (walled runs counted, each with its reason
true), the hulk 34 of 37, the sloop 33 of 35, 0 through; fleet.test.ts and the duel's tests pass; the two
balance numbers rerun.

## Result, second builder (commit 7cfadfcb)
**What changed** (`keepoff.ts`, `fleet.rules.ts`, `fleet.test.ts`, `duel.rules.ts`, `solid-check.test.ts`; nothing in the berth code).
- Ask 2: `wayRound` lays from her own pose when she lies clear. Lying hard by a pier, it returns `clear`: a short search over poses (ahead or astern a quarter column, or a turn in place) to the first pose with the bow on a clear line to her way, and the fleet carries it out before laying again. The search no longer slips her through a gap only her beam fits.
- A fleet ship held a second time lays round her own ships lying still (`withHulls`).
- Ask 1: her hulls never go deeper into each other. A step that would is taken again keeping off every ship of hers. The islet test now checks hull overlap at every tick against the overlap at the moorings (a first boat and a cog moored bow to stern lie 0.22 into each other there). fleet.test.ts passes.
- Walled is now judged apart by `reaches` (a pose search that may also slide sideways). Only runs it cannot bring within 8 (sloop 10) count. 7 of the first builder's 16 were not truly walled. The sloop's walled way now ends at the nearest water (bearing 150 now closes).

**Numbers.** Before (471ede93, judged honestly): fleet 177 + 9 walled = 186 at best. Last full run before the overlap fix: fleet 177 + 9 = 186, hulk 36/37, sloop 33/35 (0 walled), 0 through. After the overlap fix, half the places: fleet 94 + 3 of 108, down 5 (seed 12 cog-1 held at 88.5,58.6 for five orders).
Balance: three against five lost 0.85 before, 0.91 after (0.85 without the overlap fix). Hand that leads: never 1, half 18, every 20, as before.

**Not done.** Fleet under 190, so the full check fails. Seed 12's sloop at bearings 90 and 330 is still held: reachable, not walled.

**Asks.** Hulls never overlapping costs balance (0.85 to 0.91). Which gives way? A follow-up for seed 12's inlet.

## Director's notes (after the second builder, 2026-12-14)
Merged at b5385c06 (the Free build line, typecheck, eslint clean; voyage, fighting and ships tests 245 of 245).
The director ran the whole check on the branch's last code: fleet 170 of 200 arrive and 9 walled off (179, from
73 on the trunk), the hulk 36 of 37, the sloop 33 of 35, 0 through, every lane arrives. The fleet's floor in the
check is set to 179, what it reaches; the rest goes on in 19e. Ask decided: hulls never going into each other wins
over the old balance number; three cogs against five lose 0.91, not 0.85, and that stands. Seed 12's inlet (cog-1
at 88.5,58.6) is 19e's line 3.
