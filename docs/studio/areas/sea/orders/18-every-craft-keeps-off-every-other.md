# 18 every craft keeps off every other            (fix, rules and motion; no browser)
Model: Opus   Branch: studio/sea/18-every-craft-keeps-off   From: lights/main with Sea 14 merged
Starts: now. Browser: no. About 70 turns: stop at 85 whatever is left, with the Result written.

## Why (Derek, 2026-12-13, playing the dev site)
"Your ship glitches through other ships as well. It just passed through directly." Sea 14 stopped her
helm sailing through another hull. Its Result names what is left: the craft that sail by themselves
still pass through her and through each other, and some craft give no true size.

## What the player gets
No two hulls on her sea ever lie through one another, whoever steers them.

## Done when
1. **Every craft has a true rectangle.** Longships, hulks and prizes say their own length and beam (from
   what is drawn; a prize keeps its hull's), and the trader's cog says its heading. `voyage.hulls()`
   (Sea 14) then reads them as it reads the rest. One overlap test for all: the duel's rules use
   `sailing.ts`'s rectangle and overlap rather than a second copy, with every duel test passing unedited
   and `src/life/lights/fighting/fleet/fleet.sizing.test.ts` passing as it stands.
2. **Craft that sail by themselves give way.** Her ships on their routes and sent to a harbour, and the
   trader's cog, steer round any hull in their way (hers at a helm or lying still, each other's, a foe's,
   a wreck's) and never stop for good: a craft that cannot pass waits clear of the other and goes on
   when the water is free. Test in the rules alone: two of her ships on crossing routes, a ship whose
   route runs through her lying still, the trader's cog coming in to a pier with a hull lying across
   its road; on ten seeds none overlaps another at any tick and every one arrives, at most 20 s late.
3. **A berth is still a berth.** Ships berthed side by side at a pier or a quay are not "in each other's
   way": casting off from her pier with ships berthed beside her works (Sea 14 left this untested: test
   it), and Sea 12's mooring tests pass unedited.
4. Old saves load (nothing new is kept). Targeted tests only (`src/empire/voyage`, the ships' and the
   towns' tests you touch, `src/life/lights/fighting/duel`, `fleet.sizing`), typecheck and eslint on your
   files, the Free build line unchanged.

Lines 1 and 2 are the order.

## Yours to touch
`src/empire/voyage/**`; the files that move her ships on routes and the trader's cog (find them: Sea 14's
Result names the owners); in `src/life/lights/fighting/**` only the foes' and prizes' sizes and the
duel's use of the shared rectangle. Not `src/life/lights/sea/start.ts`, not `acts/**`, not
`src/life/lights/finds/**` (the salvage's rowing boat is Sea 17's), not `battle/fight.ts`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` (top). The Results of `14-hulls-are-solid.md`
(all of it: the list, what is approximate, the Asks) and `13-a-crafts-size.md`.

## Not in this order
The Battle flagship's steering. The castaways' raft and the idle dinghy (not drawn, so not walls). Anything
seen: a later browser order looks at it.

## Result   (the builder fills this in, then stops)

Branch `studio/sea/18-every-craft-keeps-off`, three commits: 200cf11a (line 1), 4e90b739 (line 2), 5423498f (line 3),
and this note.

**Done.**
1. Every craft has a true rectangle. Longships and hulks say their length and beam from what is drawn
   (`LONGSHIP_LONG/BEAM`, `HULK_LONG/BEAM` = the longship's spec × 0.72, the battle's size), sloops' prizes keep the
   sloop's, and `prizesOf` carries them through. `townsLife().boat` now gives the trader's heading as drawn. The
   duel's `HullBox`, corners and `hullGap` are gone: it imports sailing.ts's (one SAT test, `depthOf`, behind both
   `overlapOf` and `hullGap`). Shown by `fighting/duel/rectangle.test.ts` (sailing's gap is the duel's and equals
   −overlapOf on 400 random pairs; the sizes are the drawn ones). Every duel test passes unedited;
   `fleet.sizing.test.ts` passes as it stands (4/4).
2. Craft that sail by themselves give way: `src/empire/voyage/keepoff.ts` (the Keeper, pure). Her ships on the join
   leg, on their route and gliding to a mooring (fleet.system.ts), and the trader's cog (towns.system.ts) look along
   their way for any hull in `Voyage.afloat()` (new: `hulls()` plus her own craft and the tow), ease off to the side
   (starboard first, up to 6 columns) or go only as far as the water is free and wait; their model is held back to
   what they made. Never deeper into a hull, never more of her on land. Shown by `ships/keepoff.test.ts`: crossing
   routes, a route through her lying still, the trader coming in to a pier with a cog or galleon lying across her
   road; ten seeds each, no overlap at any tick, every one arrives (worst 5.6 s late); each case also checks that
   sailing blind they would have met.
3. A berth is still a berth. At each end of a way the keeper narrows the water it leaves to HULL_GAP, so ships
   berthed side by side are no hindrance. Shown by `voyage/hulls.test.ts` "a berth is still a berth" (at the
   voyage's helm she casts off from her pier between two cogs and a galleon berthed alongside, ten seeds) and
   `ships/keepoff.test.ts` "a berth is still a berth" (a ship of hers leaves the quay between berthed ships and
   comes in beside one). Sea 12's mooring tests in voyage.test.ts pass unedited.
4. Nothing new is kept. The Free build line is unchanged.

**Not done / traps.**
- Casting off at the helm between neighbours that are toed in toward her bow (a few degrees, closer than HULL_GAP
  plus a hair) wedges her with the throttle alone: every step ahead lies deeper in the gap, and the slide finds no
  side. A player gets out by backing or steering. The test lays berths parallel, as piers and quays lay them. I tried
  letting her move inside the gap strip without touching, but it let her drift closer and made the wedge worse, so I
  put it back.
- The trader's rectangle in the keeper is the full cog (`hullOf('cog')`), as start.ts's list has it; she is drawn at
  0.8.
- Out of my list: `src/empire/lights/fighting/foes.ts` (the Prize type gains optional long/beam, and `prizesOf` passes
  them), and the expectations in `foes/sloop/sloop.test.ts` and `foes/hulk/hulk.test.ts` that compare whole
  claims/prizes now include long/beam.
- The cast-off test generates the world once for the describe block (it was slow on a loaded machine).

**Asks.**
- start.ts (not mine) should read `townsLife().boat.heading` instead of guessing the trader's heading from motion,
  and should size prizes from `duel.prizes()`'s long/beam instead of falling back to FOE_HULL.
- The skiff's own voyage in `ships/start.ts` passes no hulls.
- The Battle flagship's steering (fight.ts) does not use the keeper.

## Director's notes (after the merge, 2026-12-13)
Merged at d1e66132. Typecheck, eslint and the Free build line clean; the duel's, the fleet sizing's, the
voyage's, the keeper's and the towns' tests pass on the trunk (13 files, 97 tests). Nothing of it is seen yet.
- The edits to `foes.ts` and the two foes' tests stand: a prize must carry its hull's size.
- The wedge at full ahead between ships angled in toward her bow stands for now: piers lay them parallel.
  If Derek meets it, it is a fix card.
- The two asks in `src/life/lights/sea/start.ts` (the trader's heading from `townsLife().boat.heading`, a
  prize's size from `duel.prizes()`) are the director's, on the trunk, once Sea 16 is out of that file.
- The skiff's own voyage with no hulls, and the Battle flagship: fix cards on the board.
