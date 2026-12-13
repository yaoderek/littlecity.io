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

Commits: e5a123f0 (the fleets sized again), aedf5727 and c5b5bdd9 (her hull by craft; the second types the test),
and this Result. Rules only; no browser. About 30 tool calls.

**Which change moved the sizing.** Order 05c's commit cf53f884, and in it the hunter that wears off after each shot
(DUEL.wear 2 s, out to DUEL.wearTo 13 columns). Measured by putting each past `duel.rules.ts` in place, 60 seeds,
three cogs v five lost: before cf53f884 1.0 (3 v 3 cheap 0.88); at cf53f884, c0775f56, fa2ccef0, 223bfb85 and the
head 0.65. Then one behaviour off at a time at the head: no wear-off 0.90 (3 v 3 cheap 0.93); no aim thrown by a
hit 0.70; no easy sail on station 0.05. A longship's gun reaches 8, so wearing to 13 puts it out of its own reach
after every shot while her cogs (reach 12) keep firing; the shot's pace is then set by coming back and laying, not
by its reload (reload 4 changed nothing: 0.63).

**What moved.** One number, the longship's own: `LONGSHIP.armed.lay` 3 to 2 (the core's "draws tight in two
seconds"). Sweep at 60 seeds, 3 v 5 lost / 3 v 3 cheap: lay 1.5 0.98 / 0.63; lay 2 0.87 / 0.90; lay 2.5 0.60 /
1.0; reach 10 0.10; speed 1.0 and 1.2 of the first boat's top 0.55 and 0.35. Reload stays 6, wait 6, reach 8,
hits 3, speed 0.8. No sloop number, no DUEL setting and no test bound moved.

**The three sizing fights at 300 seeds** (after both lines): three cogs v three won 0.963, cheaply 0.923 (wanted
0.8); three cogs v five lost 0.843 (wanted 0.8), won 0.157; a galleon and three cogs v five won 1.0. After line 1
alone: 0.923, 0.847, 1.0.

**Her hull by craft.** `boxOfShip` and the spot alongside take her length and beam from Sea's `hullOf(kind)` for
the craft she is in (`hullBoxOf` in duel.rules.ts); the first boat, no craft told, or a kind Sea does not know is
`HULL` as before.

**Done when.**
1. Done. fleet.sizing.test.ts, all four at 300 seeds; its first test now also says lay 2. longship.test.ts "it
   hunts the nearest…" measured where the longship lay at the 15th second (10.2 columns, wearing off after a shot);
   it now measures its nearest in those 15 s, bound unchanged (under 10).
2. Done. duel.test.ts "her hull by craft": a galleon's and a cog's rectangle are theirs, the first boat's and an
   untold craft's are HULL, a foe's gap to a galleon is less by the half beams' difference.
3. Done: below.

**The three hands** (hand.test.ts, unchanged after each line, byte for byte with DUEL_HAND):
- Never: won 0, given 51, taken 80, 96 shots, 28 spoiled, least gap 0.13.
- Half: won 16, given 113, taken 46, 101 shots, 61 spoiled, least gap 0.01.
- Every: won 20, given 120, taken 15, 90 shots, 82 spoiled, least gap 0.01.

**Not done.** Nothing.

**Asks.**
- 3 v 5 at 0.843 has a 4-point margin over 0.8. If a later duel change touches the hunter's wear-off, this test
  moves first; lay 1.75 would add margin but takes 3 v 3 cheap toward 0.8.
- A player at a helm against a longship now sees its ring close in 2 s, not 3: worth Derek's hand.

**Checks.** Tests (targeted: duel, foes, fleet folders): 9 files, 58 passed (duel.test.ts 14 after line 2).
Typecheck clean. eslint clean on duel.rules.ts, duel.test.ts, longship.rules.ts, longship.test.ts,
fleet.sizing.test.ts. Free build: 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.

## Director's notes (after the merge, 2026-12-13)

Merged as `906a4480`. Free build line held, typecheck and eslint clean. The sizing run by me at the head,
300 seeds: three v three won cheaply 0.923, three v five lost 0.843, a galleon and three v five won 1.0.
About 30 tool calls, all three lines. The cause was 05c's hunter wearing off to 13 columns, past the
longship's own reach of 8. The one number moved, the longship's lay from 3 to 2, is accepted; the test on
where a longship is at the fifteenth second now reads its nearest point, accepted.

**Kept in mind.** Three v five clears its bound by four points. Derek's notes of this day change her gun
to one aimed with the cursor (order 10a): the sizing is run again there, and the lay is for his hand then.
