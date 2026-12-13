# 05c the duel, a real fight            (fix, rules only)
Model: Opus   Branch: studio/fighting/05c-the-duel-a-real-fight   From: lights/main with 05b merged
Starts: now. Browser: no. About 70 turns: stop at 80 whatever is left, with the Result written.

## What the player gets
A fight with the wreckers' sloop lasts a minute or two and is won by reading it: the red ring closing on
her boat means a shot is coming, and a hard turn in time spoils it. The sloop comes alongside to board,
beam to beam, never through her. A sloop chasing her does not stall behind her stern for minutes.

## Done when
1. **Six hits, a slower gun.** The sloop strikes her flag at 6 hits (from 4); her own gun's `wait` is 8 s
   (from 6). Her boat is crippled at 4 hits, as now. If another number of the sloop's must move for the
   targets below, move it and say so; `lay: 3` and the player's own gun are not yours.
2. **A seeded hand in a unit test** fights the duel in the rules alone (no page), three ways, twenty seeded
   fights each:
   - one that never turns away: loses nearly always (crippled before the sloop strikes);
   - one that turns hard when the foe's ring is tight, about half the time it should: wins most, in 60 to
     120 s, taking 1 to 3 hits;
   - one that turns every time: wins nearly always, and still takes over 60 s.
   The Result gives the table: wins, seconds, hits given and taken, shots spoiled. If a hard turn begun
   while the ring is closing does not spoil the shot (05b's script spoiled 0 or 1 of 3), find out why and
   mend that first: the dodge is the game.
3. **A stern chase bears.** A foe that has chased for 4 s with no bearing bears away to bring its side
   round, fires when it bears, and takes up the chase again; its wait does not start over when the bearing
   is lost. Test: a boat running dead away at full sail is fired on within 15 s of the sloop reaching
   range, not after minutes.
4. **Alongside, not through.** Grapnels are thrown from beam to beam. Using each ship's drawn `long` (and
   a beam the claim says): at the instant the grapnels are thrown, and for the 6 s they hold, the two
   hulls' rectangles do not overlap, on twenty seeded approaches (a test). A foe's hull never passes
   through hers at any time in those fights.
5. **The scenes.** In `ready=duel` and `ready=duel-lost` nothing a hand can take (the hulk, a find) lies
   within reach of home's berth, so leaving the helm at home moors her (tests on the scenes as the shell
   opens them).
6. **A page handle for the foe's ring**: what the red ring is doing now (how tight, seconds to the shot),
   on the same debug handle the other show files use, so a script can read it. This one addition to
   `duel.show.ts` is yours; nothing else drawn is.
7. Old saves load (a fight is never in a save; say so by test if one is not there already). Targeted tests
   only (`src/life/lights/fighting/duel`, `src/life/lights/fighting/foes/sloop`), typecheck and eslint on
   your files, the Free build line unchanged.

## Yours to touch
`src/life/lights/fighting/duel/**` (of `duel.show.ts` only the handle), `src/life/lights/fighting/foes/sloop/**`
(not `sloop.show.ts`), `src/empire/lights/fighting/foes.ts`, the duel's two scenes.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` (top). The Result and the Director's notes of
`05b-the-duel-seen.md`; the Result of `05a-the-duel-rules.md`. The picture
`.context/director/after-duel.png` in the trunk's folder (the sloop lying through her boat).

## Not in this order
Anything drawn but the handle. Her torn and lowered sail (Sea 11). The raid (03b). Boarding's price in gold.

## Result   (the builder fills this in, then stops)

Commits: cf53f884 (six hits, the spoil fix, the seeded hand), c0775f56 (stern chase, alongside), 958e6c5f (page
handle), and this Result. Rules only; no browser.

**Why a dodge did not spoil.** The old foe fired when its held time reached `lay`, or at `wait` whatever the ring.
A hard turn took held time back one for one, so the ring closed again a second or two later and fired tight: a dodge
only delayed the shot. Now each shot has a due time (no sooner than `wait` after the last, `reload` after it, and
`lay` after the bearing was first had; counted from the start of the tick). The ring closes only in the last `lay`
seconds; a hard turn of hers then takes back 2.5 s of ring per second (DUEL.spoil), and the shot still goes at the
due time, wide. Losing the bearing does not start the wait over (the due time keeps it).

**What changed.**
- duel.rules.ts: the due-time gun above; a hunter that has been hit wears off; the stern chase; grapnels beam to beam;
  hulls as rectangles (`hullGap`, `boxOfShip`, `boxOfFoe`); a boarder closes only once a ball has hit her, coming in
  from a length astern of her beam so its hull never swings across hers; a foe never moves or turns its hull to
  within 0.35 columns of hers; a hit on the foe while it lays throws its aim (its lay starts over).
- foes.ts: a claim may say `beam` (columns).
- sloop.rules.ts: the numbers below; the claim says `long` 4.0 and `beam` 1.2.
- duel.show.ts: only `window.__lc.duelRings`: each foe's ring now, `{ foe, r, in, closing }` (r 3 wide to 0.5 tight,
  `in` seconds to the shot).
- duel.scene.ts: its description says six hits beat the sloop.
- New: hand.ts (the seeded hand, test only) and hand.test.ts.

**Numbers moved (before, after).**
- Sloop hits: 4, 6. Sloop wait: 6, 8. Sloop reload: 5, 11 (moved for the targets: its shots come at most every
  11 s; with 8 the "half" hand won 6 to 8 of 20). Sloop speed: 0.8, 1.2 times the first boat's top. Sloop hull
  radius for a ball: 0.9 (default), 1.2. Sloop beam: none, 1.2. `lay` 3 and reach 10 unchanged.
- DUEL: `clear` 1.8 removed; new `grapple` 1.2 (water between hulls to throw grapnels; was 2.6 between middles),
  `part` 2.0, `alongside` 0.6, `gap` 0.35, `chase` 4, `bearOff` 40, `bend` 30, `spoil` 2.5, `wear` 2, `wearTo` 13.
  `board` stays 2.6 (taking a prize only). `tight` 0.5 and `wide` 3 unchanged.
- Her boat is crippled at 4 hits, unchanged.

**The seeded hand** (20 seeded fights each; hits given = on the sloop, taken = on her; spoiled = the sloop's shot
fired with its ring wider than 1.0):
- Never turns away: won 1 of 20; 46 to 78 s (crippled); given 52, taken 79; the sloop shot 98 times, 20 spoiled
  (by its own stern-chase turns, not hers).
- Turns hard at about half its shots: won 17 of 20; 41 to 98 s, 14 of 20 fights over 60 s; given 111, taken 48 (the
  winners took 0 to 3 hits, four of them none); 108 shots, 61 spoiled.
- Turns at every shot: won 20 of 20; 38 to 103 s, 10 of 20 over 60 s; given 120, taken 16; 90 shots, 80 spoiled.

**Done when.**
1. Done (sloop.test.ts "placed by name", "six hits and it strikes").
2. Partly: the dodge now spoils (hand.test.ts "a hard turn while its ring closes spoils the shot"); never and half
   meet the target; every wins always but only half its fights take over 60 s, and 6 of half's fights are under
   60 s (hand.test.ts "three hands").
3. Done (duel.test.ts "a stern chase bears").
4. Partly: grapnels are thrown only abeam with 1.2 columns of water or less, and on the never hand's 20 seeded fights
   the hulls never overlap, thrown or held (hand.test.ts "three hands"). When her own hard turns run her into it
   (the "every" hand) her hull can overlap its by up to 0.67; the foe never moves into hers, but she is not stopped.
   In the stationary test the boarder can still lie at an angle to her when the grapnels go.
5. Not done: I did not get to the hulk and finds near home's berth in the two scenes.
6. Done, without a test of its own (duel.show.ts, drawRings).
7. Done: a fight is never in a save (duel.test.ts reads junk bags and mid-fight saves; sloop.test.ts reads junk).

**Asks.**
- sloop.show.ts draws at most 3 holes and sails at SLOOP.speed: with 6 hits, hits 4 and 5 show nothing.
- Her rectangle is the first boat's hull for every craft of hers (cog and galleon sizes are not known to the duel).
- The red ring now stays wide between shots and closes only in the last 3 s before each one: worth a look on a page.
- The sloop's reload (11) now sets its pace, not its wait (8); if 8 must be the shot-to-shot time, the hand's
  half fights drop to about 7 wins in 20.
- Line 5 (the scenes) wants its own small order.

**Checks.** Tests: duel.test.ts 13, hand.test.ts 2, duel.show.test.ts 4, sloop.test.ts 4: 23 passed. Typecheck
clean. eslint clean on the duel and sloop folders and foes.ts. Free build:
78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.

## Director's notes (after the merge, 2026-12-13)

Merged as `134853cd`. Free build line held, typecheck and eslint clean. Seen by me at the helm on the
preview (`.context/director/after-duel2.png`): the sloop lies alongside, a boat's width of water between,
three grapnel lines across, the red ring round her boat. Not through her any more. Published to the dev
site at once, because Derek was about to fight it.

**Accepted.** The reload of 11 s setting the sloop's pace (a slower beat reads better than a busier one).
The sloop at 1.2 times the first boat's top speed: she cannot run from a wrecker in her first boat, and
that is wanted, the fight is the thing. The due-time gun and the ring closing only in the last 3 s.

**Left alone on purpose.** The lengths (the every hand's ten fights under 60 s). A seeded hand has said
what it can; Derek's own hand says the rest, and no number moves again until he has fought it.

**Went where.** The scenes, her hull never through the sloop's when she is the one who turns in, the sloop
square on when the grapnels go, her hull's size by craft, a test on the handle: order 05d. The sloop's
fourth and fifth holes and its drawn speed: 03b, which has a browser.

**The lesson.** 103 tool calls for an order written at 70 turns, and line 5 never reached: seven lines was
two orders. The finding that mattered (why a dodge never spoiled a shot) was worth the whole run.
