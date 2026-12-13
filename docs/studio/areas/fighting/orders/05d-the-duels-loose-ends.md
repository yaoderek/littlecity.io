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

Commits: 34896775 (the scenes), fa2ccef0 (shouldered aside), and this Result. Rules only; no browser. Stopped at the
turn budget with lines 3 to 5 not reached.

**What was built.**
- duel.scene.ts (both scenes): the hulk is laid on open water 30 columns or more from home's berth, from her and
  from the sloop (`awayFrom`, `DUEL_SCENE.hulkOff`). A hulk comes only when none is afloat, so none is laid
  beside her on her first tick at the helm (before, it came 10 to 20 columns from her, which could be at home).
- duel.rules.ts: `shoulder(f)` at the start of each tick: a foe whose hull her own motion has carried into is moved
  out across her beam on its own side (else along her keel, else across to her other side) onto water, 0.05 clear
  of every ship of hers, bow kept. New DUEL keys `shoved` 0.05 and `shove` 4 (not fight numbers). No number of the
  fight moved.

**Done when.**
1. Partly. The hulk: done (sloop.test.ts "in both scenes the hulk lies afloat 30 columns or more…"). A find: not
   in my files. With seed 7 the bottle (`fragment`, 57,108) lies 6.1 columns from home's berth (57.4,102.4), and
   Voyage's `takeHelm(false)` does not moor her while any find of the plan is within FIND_REACH (6) of her bow,
   middle or stern (`reachedNow()` reads `plan.finds` whole, taken or not). So leaving the helm right at the berth
   can still leave her lying where she is, in these scenes and in every seed-7 game. See Asks.
2. Partly. Overlap on the every hand's 20 fights is down from 0.67 to 0.13 of a column at worst; never and half
   stay at 0 (least gap 0.08). The test still holds only never's hulls apart (hand.test.ts "three hands"); I did not
   find where the last 0.13 comes from (perhaps the sloop's own tick moving it after the duel's, or a turn of hers
   on the tick the grapnels part).
3. Not done (square on when the grapnels go).
4. Not done (her hull by craft; the Ask from 05c stands).
5. Not done (the test on `window.__lc.duelRings`).
6. Done: targeted tests, typecheck and eslint below; Free build line unchanged.

**The three hands** (20 seeded fights each; unchanged from 05c except least gap):
- Never: won 1; given 52, taken 79; 98 shots, 20 spoiled; least gap 0.08.
- Half: won 17; given 111, taken 48; 108 shots, 61 spoiled; least gap 0.08.
- Every: won 20; given 120, taken 16; 86 shots, 76 spoiled (05c: 90, 80); least gap -0.13 (05c: -0.67).

**Asks.**
- Voyage (`src/empire/voyage/voyage.ts`, `takeHelm(false)`): moor her unless a find still offers its action, e.g.
  `const l = offeredHere() ? null : landing();` where `offeredHere()` is `reachedNow()` filtered to finds not yet
  taken or relit (the bottle once read, a wreck once salvaged). Or: her own berth wins over a find within reach.
- Sea: a craft's length and beam on the public face (`hullOf(kind): [long, beam]` beside `HULL`) for line 4.
- Lines 3, 4, 5 and the last 0.13 of line 2 want a fresh agent.

**Checks.** Tests: sloop.test.ts 5, duel.test.ts 13, hand.test.ts 2: 20 passed (duel.show.test.ts not rerun).
Typecheck clean. eslint clean on the duel and sloop folders. Free build: 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.

## Director's notes (after the merge, 2026-12-13)

Merged as `0ae7e1c0`. Free build line held, typecheck and eslint clean, the duel's and the sloop's 24
tests pass on the trunk. 49 tool calls: stopped on budget with lines 1 and 2 (the order) mostly done.

**The find that mattered.** Leaving the helm never moors her while any find of the world's plan lies
within 6 columns, taken or not, and on seed 7 a bottle lies 6.1 columns from home's berth. That is every
default game, not only the duel's scenes: order Sea 12, started at once.

**Went where.** The mooring and a craft's length and beam on Sea's public face: Sea 12. Square on, the
handle's test, the last 0.13 of a column, her hull by craft: Fighting 05e, written when Sea 12 is in.
