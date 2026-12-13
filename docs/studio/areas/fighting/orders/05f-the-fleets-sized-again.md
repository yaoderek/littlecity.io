# 05f the fleets sized again, and her hull by craft            (fix, rules only)
Model: Opus   Branch: studio/fighting/05f-the-fleets-sized-again   From: lights/main with 05e and Sea 13 merged
Starts: now. Browser: no. About 40 turns: stop at 50 whatever is left, with the Result written.

## What the player gets
A fleet sent against the longships wins and loses as it was sized to: three cogs beat three, lose to five,
and a galleon turns it. And a cog or a galleon in a duel is as long and as broad as she is drawn.

## Done when
In this order, a commit after each.
1. **The fleets sized again.** `src/life/lights/fighting/fleet/fleet.sizing.test.ts` fails at the head:
   three cogs lose to five longships in 63% of 300 seeds (wanted 80%); three v three is won cheaply in
   99%, a galleon and three v five won in 100%. It passed before the duel's orders 05c to 05e (the gun
   with a due time, the wait kept when the bearing is lost, hulls that never share water, the turn guard).
   First find which change moved it and say so with numbers (`FLEET_SEEDS=60` makes a run quick). Then
   bring all three fights back inside the test's bounds by the longship's own numbers or the fleet's
   command, never by the sloop's numbers, the DUEL settings or the test's bounds. The three hands' table
   (`hand.test.ts`) must not move at all: give it. The full 300 seeds pass at the end.
2. **Her hull by craft.** The duel takes her rectangle from `hullOf(kind)` (`src/empire/voyage/sailing.ts`,
   Sea 13) for the craft she is in, not the first boat's for every craft. A test: a galleon's rectangle is
   the galleon's; the first boat's is unchanged, and the three hands' table with it.
3. Targeted tests only (`src/life/lights/fighting/duel`, `src/life/lights/fighting/foes`,
   `src/life/lights/fighting/fleet`), typecheck and eslint on your files, the Free build line unchanged.

## Yours to touch
`src/life/lights/fighting/fleet/**`, `src/life/lights/fighting/foes/**` (no `*.show.ts`),
`src/life/lights/fighting/duel/**` (no `duel.show.ts`).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` (top). The Results and Director's notes of
`05c-the-duel-a-real-fight.md`, `05d-the-duels-loose-ends.md`, `05e-square-on.md`; the Result of the order
that sized the fleets (find it by `git log --oneline -- src/life/lights/fighting/fleet/fleet.sizing.test.ts`).

## Not in this order
Any number of the sloop or of DUEL. Anything drawn. The raid (03b).

## Result   (the builder fills this in, then stops)
