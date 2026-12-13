# 10a her gun, aimed by her hand            (core, rules only)
Model: Opus   Branch: studio/fighting/10a-aimed-by-hand   From: lights/main at 34203f00
Starts: now. Browser: no. About 100 turns: stop at 120 whatever is left, with the Result written.

## Why (Derek, 2026-12-13, after fighting the sloop)
"I enjoyed the combat, but I'd rather have it be click-based combat. You have a circular crosshair of the
cannon impact radius, and you can look around the ship. The crosshair would be limited in how far it could
go on your screen, but you could turn your cursor all around to shoot."

## What the player gets
At a helm her gun fires where she points. A circle on the water follows her cursor, never farther than the
gun reaches; a click sends the ball there, and what lies inside the circle when it lands is hit. Leading a
moving foe is the skill. No ring to wait on, no side to turn.

## Done when
1. **A point, not a foe.** Two new calls on the gun's public face (`Gun` in `gun.rules.ts`), beside what is
   there. `aim(p)`: the point she may fire at now (`p` held inside her craft's longest reach, measured from
   her middle, all round her: no bearing under her hand), the circle's radius there, the weapon that would
   fire, and the seconds until it is loaded (0: loaded). `fireAt(p)`: fires it: one ball for each gun of
   that weapon aboard (a galleon's six land spread inside the one circle), each in the air a time that
   grows with the distance, landing at the held point. When a ball lands, every foe whose hull touches the
   circle is hit (its rectangle where its claim says `long` and `beam`, else its `r`): no dice under her
   hand. `fire(id)`, `ring`, `state` and `aimed` stay exactly as they are: the fleet's guns and a town's
   Cannon read them, and the helm reads them until 10b moves it over.
2. **The weapons under her hand.** Each weapon says its circle (a new number on `GunDef`); the long gun,
   the bow chaser and the swivel differ by reach, circle, reload and what a hit does, as now. Of the loaded
   weapons that reach the held point, the longest reach fires. `bears` is read only by guns nobody aims.
3. **The hands aim.** The seeded hands (`duel/hand.ts`) fight the sloop with `fireAt`, twenty seeded fights
   each: one that aims where the sloop is now and never turns away; one that leads it and dodges about half
   its shots; one that leads it and dodges every shot. Wanted: the first loses most; the second wins most,
   in 60 to 120 s; the third wins nearly always and still takes about a minute. Size the circle, the flight
   and the reload to get there (start from a circle of 1.0 column and say what you ended on); a number of
   the sloop's moves only if none of hers can, and you say so. One plain test: a sloop crossing at full
   speed 8 columns off is hit by a shot led right and missed by one aimed where it is.
4. **The fleets hold.** `fleet/fleet.sizing.test.ts` passes as it stands (it reads guns nobody aims). Run
   it if you touch `duel.rules.ts` at all.
5. Old saves load: the gun's bag gains nothing, or an older bag without the new thing loads and fires (a
   test). Targeted tests only (`src/life/lights/sea/acts/gun.test.ts`, `src/life/lights/fighting/guns`,
   `src/life/lights/fighting/duel`), typecheck and eslint on your files, the Free build line unchanged.

Lines 1 to 3 are the order. If the turns run short, 4 and 5 are still owed: stop line 3's tuning first.

## Yours to touch
`src/life/lights/sea/acts/gun.rules.ts`, `gun.test.ts`, `src/life/lights/fighting/guns/**`,
`src/life/lights/fighting/duel/hand.ts`, `hand.test.ts`. `duel.rules.ts` only if line 3 cannot be met
without it. Not `gun.act.ts`, `gun.show.ts`, `duel.show.ts`, nothing drawn.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` (top). The Results of `05c-the-duel-a-real-fight.md`
(the seeded hand, the foe's due-time gun and the dodge: all of that stays) and `08a-guns-and-powers-rules.md`
(the three weapons).

## Not in this order
The circle drawn, the cursor's look, the click (10b, a browser). A town's Cannon aimed the same way (04b).
Taking the old ring out of the helm (10b). Fleet command.

## Result   (the builder fills this in, then stops)
