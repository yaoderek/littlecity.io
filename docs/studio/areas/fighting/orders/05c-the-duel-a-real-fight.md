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
