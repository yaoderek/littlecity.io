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

## Director's notes (after the merge)
- Ruled: the band stands as it ended, 36 to 64% at each size and 49% over all sizes, with one ball in five
  from a Cannon left to itself. That is "a Cannon for each longship saves about half", and it leaves her
  hand plainly the better gunner. Longships are not re-crewed to square the ends.
- Her hand loses nearly nothing when every shot is tight every reload: that is a perfect player. How good
  a real hand is belongs to 04b's ring, which must be judged with a person at it, not by this test.
- `markFor` is kept for 04b: the Cannon's own mark, shown to her as the suggested target.
