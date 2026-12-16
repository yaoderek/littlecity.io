# Platform 20 The red tests: fix or retire every test that fails on trunk      (core)
Branch: `studio/platform/20-red-tests`   Worktree: `prague/.context/wt-studio-platform20`   From: lights/main (latest)   Port 5397.
Model: Opus 5.5. About 150 turns, stop at 180. Beside you: World 10 (`wt-studio-world10`, the outer sea's geography) and
Platform 19b (`wt-studio-platform19b`, the dig). Never touch their worktrees.

## Why
Every agent of the last two days spent turns proving "this fails on trunk too". Known red on lights/main today (find the
rest: run the Empire's unit tests folder by folder through `tools/turn.sh heavy`, never the whole suite at once, a few
minutes each, and list every failure first):
`src/empire/voyage/founder.test.ts` "no oil aboard" (oil is cut: Slice 04 put it in with the mend); `src/app/lights.test.ts`
"the fire built up"; `src/app/lights-ready.test.ts` night, trader, raid-cannon; `src/app/ready/ships.test.ts` "shipyard:
chapter 5"; `src/life/lights/sea/scenes.test.ts` fitout, boat-pier, boat-oil; `berth/*`; `her-pier.test.ts` timing;
`pieces5.test.ts` "span of nine"; 13 rules tests in `away`, `empire`, `finds`, `kit`; `happiness`, `rounda`.

## The work
For each failing test decide, and say which in the Result:
- **The game is right, the test is stale** (it checks a step, price or scene the guided start of Slices 04–04d, Sea 23–25,
  Look 01 changed on purpose, or a mechanic `docs/studio/FIRST-PRINCIPLES.md` cut): update it to today's behaviour, or
  delete the test case if what it checks no longer exists. Deleting a test is allowed; deleting game code is not (Derek:
  "don't make cuts yet").
- **The game is wrong** (a real regression a player would meet): fix the game with the smallest change, with a test.
- `solid-check.test.ts` (fleet orders arriving 91 of 200, floor 176; over four minutes: run it alone) depends on the
  outer sea's geography, which World 10 is changing: do not fix it; measure it and leave a note in the Result.
- A scene that no longer opens (night, trader, raid-cannon, fitout, boat-pier, boat-oil): make it open on today's start,
  or remove it from the scene list if it shows a cut mechanic.
End state: every Empire test file you ran is green; list them and their times.

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes, no gameplay change except a regression fixed (say
it). Typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the Result:
each test, its verdict (stale updated / deleted / game fixed), what is left, Asks.
