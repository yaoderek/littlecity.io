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
Rules only, no browser. Commits on `studio/fighting/10a-aimed-by-hand`: 238947c8 (lines 1 and 2), 3eb834d5 (line 3),
and this Result.

**What changed.**
- `sea/acts/gun.rules.ts`: two new calls on `Gun`. `aim(p)` returns `{ x, z, r, gun, loaded }` or null when she is
  not at a helm: the point held inside her craft's longest reach from her middle, all round her (no bearing); the
  weapon that fires there (of the loaded weapons that reach it, the longest reach; none loaded, the longest that
  reaches); its circle; seconds till it is loaded. `fireAt(p)` fires one ball per gun of that weapon (a galleon's six:
  the first lands on the point, the others spread inside the circle by `landing`), each in the air
  `flightOf(d) = GUN.aimFlight + GUN.aimFlightPer × d`; a ball that lands hits every afloat foe whose hull touches the
  circle (its rectangle by `long`, `beam` and heading, else its `r`): no dice. Such a ball carries
  `circle: { x, z, r }` and `foe: ''`; its fall names the first foe hit, or ''. It shares the reload keys with
  `fire(id)` (a galleon's sides by which side the point lies). `fire`, `ring`, `state`, `aimed` untouched.
- `guns/define.ts`: `circle` (required, columns) and `handReload` (optional, seconds; left out: `reload`) on `GunDef`.
  `reload` stays the number for guns nobody aims (fleet.test pins `GUN.reload` to the fleet's 3.6, and the Cannon's
  DEFENCE.reload says it is the gun's own), so her hand's slower load needed its own number.
- The weapons: long gun circle 1.0, hand reload 7; bow chaser circle 0.8, hand reload 9; swivel circle 1.4, hand
  reload 4. Reach and what a hit does as before. The README names `circle`.
- `duel/hand.ts`: the hands fire by `fireAt` whenever loaded and the sloop is in reach, at where it is (`aim: 'now'`)
  or led (`'lead'`: its way over the last tick carried for the ball's flight, solved four times). Sailing and dodge
  unchanged. `duel.rules.ts` not touched; nothing of the sloop's moved.

**Numbers (start, end).** Circle 1.0, 1.0. Flight 0.4 + 0.08 s a column, 0.5 + 0.12 (1.46 s at 8 columns, 1.94 s
at 12). Long gun's reload under her hand 3.6, 7. At the start the hands won everything in 20 to 47 s (never 20 of 20).
Tried on the way: circle 0.6 to 1.2, flight up to 0.6 + 0.3, hand reload 6 to 7.5 (at 6 the half hand won 20 of 20
but only 10 fights went past 60 s; at 7.5 it won 17).

**The hands** (20 seeded fights each, her first boat with the long gun; given = hits on the sloop, fired = her shots):
| hand | wins | seconds | given / fired | taken | sloop shots / spoiled |
|---|---|---|---|---|---|
| where it is, never turns | 1 | 49 to 68 | 65 / 162 (40%) | 79 | 84 / 10 |
| leads, dodges about half | 18 | 48 to 84, 8 over 60 | 116 / 183 (63%) | 45 | 86 / 48 |
| leads, dodges every shot | 20 | 50 to 85, middle about 60 | 120 / 188 (64%) | 15 | 92 / 87 |

**Done when.**
1. Done. gun.test.ts, "her hand (order 10a)": "holds the point inside her longest reach from her middle, all round
   her", "fires at the point: in the air longer the farther it goes; what the circle touches is hit, no dice; then
   loading", "a hull with a length and a beam is hit by its rectangle", "a galleon's six land spread inside the one
   circle", "no gun aboard". The old gun tests (ring, fire, reload, the act) all pass unchanged.
2. Done. gun.test.ts "of the loaded weapons that reach the point, the longest reach fires; each says its circle";
   long-gun, bow-chaser and swivel tests unchanged and green.
3. Done, with one soft spot: the half hand's fights run 48 to 84 s, 12 of its 20 under 60 s (its middle winning
   fight 58 to 60 s). Leaning further (reload 7.5) costs it wins. hand.test.ts "three hands" (never ≤ 4 wins and under
   half its balls hit; half ≥ 15 wins, winners 45 to 120 s, the middle one ≥ 57; every ≥ 18 wins, none under 45 s,
   middle 55 to 75 s). The plain test: gun.test.ts "a sloop crossing at full speed 8 columns off is hit by a shot led
   right, and missed by one aimed where it is".
4. Done. duel.rules.ts not touched; fleet.sizing.test.ts run anyway and passes (with fleet.test.ts and
   weapons-old-save.test.ts: 3 files, 20 tests; that run took 263 s, over the four-minute line).
5. Done. The bag gains nothing; gun.test.ts "an old bag (of before 10a) loads, aims and fires; the bag gains nothing".

**Asks.**
- 10b (gun.show.ts): it animates every ball over `GUN.flight` (0.9 s); her hand's balls fly `lands - fired` (up to
  1.94 s), so draw by those. `st.at = b.foe` is '' for her hand's balls. The circle to draw is `aim(p).r` at
  `aim(p).x, z`; `loaded` is the seconds to show as "loading".
- Director: a galleon's six balls each hit what the one circle touches, so one broadside of six that lands on the
  sloop is six hits (the sloop has 6). That is the order's words; if a broadside should count less, say how.
- The every hand's least water between hulls came down to 0.01 columns (still not through); worth a look if Sea 14's
  solid hulls change her turning.

**Checks.** Tests: gun.test.ts 21, guns/ 17 (5 files with gun.test: 38), duel/ 21 (8 files with gun and guns: 59),
fleet.test + fleet.sizing + weapons-old-save 20: all passed. Typecheck clean. eslint clean on gun.rules.ts,
gun.test.ts, guns/, hand.ts, hand.test.ts. Free build: 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.

## Director's notes (after the merge, 2026-12-13)
Merged at 96e7e300. Typecheck, eslint and the Free build line clean. `handReload` (the long gun 7 s under her
hand) and the slower ball stand: they are what makes the lead matter.
- The half hand's fights end at 48 to 84 s, under the 60 to 120 asked. It stands until Derek has fought it by
  hand through 10b; a number moves then, not before.
- A galleon's broadside landing six hits in one circle stands for now: the sloop is met in the first boat with
  one gun. It is decided when a foe sized for a galleon is fought (the Red Fort, the Anchorage).
- For 10b: draw a hand-fired ball from its own fired and landing times, not the fixed 0.9 s; these balls name
  no foe.
