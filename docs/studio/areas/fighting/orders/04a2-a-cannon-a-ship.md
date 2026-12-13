# 04a2 a Cannon a ship            (fix, small)
Model: Opus   Branch: studio/fighting/04a2-a-cannon-a-ship   From: lights/main with 04a merged
Starts: when a logic slot is free. May run beside 05a (no shared files but `tuning.ts`: touch only `DEFENCE`). Browser: no. About 40 turns.

## What the player gets
A Cannon that fires by itself at the pace a Cannon fires in her own hand, and a clear reason to build a
second: one Cannon answers one longship. Her hand on it is plainly better than leaving it be.

## Why (the director's ruling on 04a's Ask)
04a found no single firing pace makes one Cannon save about half at every raid size, and settled on a ball
every 2.0 s. Two things are wrong with that on screen: the gun fires nearly twice as fast alone as with her
hand on it (her reload is 3.6 s), and at one ship it saves 70 to 84%, leaving her hands little to do. The
size of the raid is the reason to build more, so the measure is **a Cannon for each longship**, not one
Cannon against any raid.

## Done when
- **One pace.** A Cannon by itself fires on the gun's own reload, 3.6 s (`DEFENCE.every` = the gun's
  `reload`; one number, not two). Its one ball in two still hits.
- **A hit breaks a party.** A ball that hits either man of a pair sends the pair back to their ship: the
  one hit is in the sea, the other drops his torch and runs (he is "driven back", counted with the parties
  a troop drives back). 04a's rule that a pair fires with one man left stays for a man *thrown* by her hand
  in the town (a tap), which is not a ball.
- **Sized by test, over 300 seeds:** with as many Cannons in reach as longships (1, 2, 3), the town loses 40
  to 60% of what no defence loses at every raid size from 2 raiders to 12; the first raid (three raiders, one
  building) is saved outright by one Cannon no more than half the time. One Cannon against three longships
  loses over 70%. If the two rules above cannot reach the band, the number to move is the chance a ball
  hits (`DEFENCE.tight` or its like), never the pace: say what it ended on.
- **Her hand is better.** The same raids with her hand on one Cannon firing tight shots every reload: the
  town loses under half of what that Cannon alone loses. A test.
- The end line still adds up (ships sunk, raiders in the sea, parties driven back).
- `src/empire/lights/README.md`'s contracts list gets the line 04a asked for: "`defend(plan, defences,
  seed)` (fighting/defence.ts) answers a raid plan with the town's own defence."
- Targeted tests (`src/empire/lights/fighting`, `src/life/lights/raid`), `src/empire/lights/sim.test.ts`
  once, typecheck and eslint on your files, the Free build line unchanged.

## Yours to touch
`src/empire/lights/fighting/defence.ts`, `defence.test.ts`, the `DEFENCE` block of `tuning.ts`, the one
README line. Nothing else.

## Read
`docs/studio/HOW-TO-WORK.md`. Order 04a's Result (`04a-the-towns-defence-rules.md`), its sizing table and Ask.

## Result   (the builder fills this in, then stops)

### The number moved: `DEFENCE.hits`, 0.5 to **0.2** (a ball by itself hits one time in five). The pace was not touched.

- **One pace.** `DEFENCE.every` is gone; a Cannon by itself fires every `DEFENCE.reload` (3.6 s), the same number as her hand. `OWN_RING` is now `FOE_HULL / √DEFENCE.hits`, so the chance a ball hits is one number in `DEFENCE` (new key `hits`).
- **A hit breaks a party.** A ball (by itself or in her hand) that hits a man ashore puts him in the sea and sends every other man of his party still about (ashore, or landing a moment later) back to the ship with a `'back'` stop: he drops his torch and runs, and `outcome.back` counts the party. 04a's rule that a pair fires with one man left now applies only to a man thrown by her hand in the town (a tap), which is not in `defend`.
- **Why the chance had to move.** With the party broken by one hit and the gun at 3.6 s, one in two was far too strong: a Cannon for each longship lost only 1% to 21% of what no defence loses.
- **Over 300 seeds a size at 0.2, a Cannon per longship loses** (share of what no defence loses): the first raid 61%; 2 raiders 60%; 3 raiders 60%; 4 raiders (one ship) 64%; 5 and 6 raiders (two ships) 43%; 7 raiders 52%; 8 raiders 59%; 9 raiders (three ships) 36%; 10 raiders 41%; 11 raiders 48%; 12 raiders 52%. **All sizes together: 49.4%** of 7,119 buildings.
- **One Cannon alone** loses 61%, 60%, 60%, 64% at one ship; 69%, 69%, 77%, 82% at two; **76%, 82%, 85%, 87% at three** (over 70% at every three-ship size).
- **Her hand on that one Cannon**, a tight shot every reload at what the gun would fire at: 0% at every one- and two-ship size up to 6 raiders, then 1%, 2% (7, 8 raiders), 1%, 4%, 6%, 10% (9 to 12 raiders). Far under half.
- **The first raid** (three raiders, one Cannon) is saved outright 118 times in 300 (39%).

### The band is not met at every size: 36% to 64%, not 40% to 60%

No single `hits` reaches it. The loss follows the raiders a Cannon faces, not the longships: a one-ship raid of 4 raiders is 4 men for one Cannon (loses most), 9 raiders in three ships is 3 men a Cannon (loses least). At 0.2 the two ends sit 4 points outside each side. To bring the 4-raider raid to 60% needs about 0.22, which puts 9 raiders at about 33%; to bring 9 raiders to 40% needs about 0.18, which puts 4 raiders at about 68%. 0.2 splits the miss evenly. The tests hold what is true: every size between 35% and 65%, all sizes together between 40% and 60%.

What I would change (not mine to touch): the crews. If every longship carried 4 raiders (`raidSize`, or the plan's split of raiders over ships), a Cannon per longship would face the same 4 men at every size, and the spread would close. Or measure the rule as "a Cannon for each four raiders" instead of each longship.

### Done, and the test that proves each (`src/empire/lights/fighting/defence.test.ts`, 27 tests)

- One pace, a ball every 3.6 s and no `every`: "one pace: by itself a Cannon fires on the gun's own reload…"; the incoming longship test now checks the reload.
- A ball hits `DEFENCE.hits` of the time: "a ball hits DEFENCE.hits of the time…".
- A hit breaks a party, over 200 seeds of 12 raiders, every hit checked (the party fires nothing after it, every other man turns at that moment): "a ball that hits either man of a pair breaks the party…".
- One hit on a pair: nothing burns, 1 in the sea, 1 party driven back, and the end line reads `{ sunk: 0, sea: 1, back: 1 }`: "one hit, the pair goes home…".
- Sizing over 300 seeds a size (one table, four tests): "as many Cannons as longships lose about half…", "the first raid is saved outright by one Cannon no more than half the time", "one Cannon against three longships loses over 70%", "her hand on one Cannon… loses under half of what that Cannon alone loses".
- `markFor(plan, defences, cannon, t)` (new export in defence.ts): what a Cannon would fire at by itself at a time. The hand test uses it; 04b may use it to offer her a mark.
- README contracts line added.

### Tests run

- `src/empire/lights/fighting`, `src/life/lights/raid` and `src/empire/lights/sim.test.ts`: 9 files, 83 tests, all passed (about 40 s; the defence file about 8 s, most of it the 300-seed table with the hand).
- Typecheck and eslint clean on my files.
- Free build line: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

### Not done

- The 40% to 60% band at each size (above).
- Nothing drawn, no browser (as ordered).

### Traps

- A perfect hand (tight every reload) nearly always sinks a longship before she lands: three hits in 7.2 s, and she is in reach about 15 s before the touch. Real hands miss; 04b's ring decides how good she is.
- With one in five, a Cannon by itself rarely sinks a longship coming in (three hits in about four balls). Most of what it saves is by breaking pairs ashore.
- At 3.6 s a Cannon fires about half as many balls as at 04a's 2.0 s; 04b has fewer to draw.

### Asks

- **Director / Derek: the band at each size.** Hold 36% to 64% as it is, or have raids carry an even crew per longship (raids area: `raidSize` or the plan's split), which should bring every size within 40% to 60% at about the same `hits`.

## Director's notes (after the merge)
- Ruled: the band stands as it ended, 36 to 64% at each size and 49% over all sizes, with one ball in five
  from a Cannon left to itself. That is "a Cannon for each longship saves about half", and it leaves her
  hand plainly the better gunner. Longships are not re-crewed to square the ends.
- Her hand loses nearly nothing when every shot is tight every reload: that is a perfect player. How good
  a real hand is belongs to 04b's ring, which must be judged with a person at it, not by this test.
- `markFor` is kept for 04b: the Cannon's own mark, shown to her as the suggested target.
