# 05 every price re-set against the new gold                                       (core)
Model: Opus   Branch: studio/platform/05-prices   From: lights/main at ad728ef0 or later
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-prices
Starts: now. May run beside every order (it edits numbers and the tests that hold them). Browser: no.

## Why
Home's order 03 cut every income to 0.35 of what it was, on purpose: a town at the Flag now makes about
one gold a second, and time away pays only what the tills hold. Home re-set its own prices. Every other
price was set against the old gold and is now about three times too dear. Seven tests fail on the trunk
because of it (six in `src/empire/lights/sim.test.ts`, one in `src/empire/lights/towns.test.ts`).

## What the player gets
The game keeps the pace it was tuned to before: the first lighthouse relit in her first sitting, and
nothing she is offered takes more than a quarter of an hour of her town's gold when it is first offered.

## Done when
- **Incomes are not touched**: no rate in `src/empire/lights/home/tuning.ts`, no route, quay or port rate,
  no till. Only prices, rewards paid in gold, and the bounds named below.
- **The pacing simulator's time bounds hold as they are written today** (`sim.test.ts`, all three kinds of
  player, 20 seeds, chapters 1 to 6): the flag in 4 to 10 minutes; boat, wreck and beacon by 14 to 24
  minutes; a Lighthouse piece affordable within 5 minutes of the beacon; chapter 4 done 12 to 20 minutes
  after; chapter 5 in 40 to 70 minutes; the Red Sails beaten 50 to 90 minutes after chapter 5 by 3 cogs
  and 2 squads; never stuck; no stretch over 30 seconds with nothing to do. First find out why the
  `sittings` player never reaches chapter 5 now, and say what it was in the Result.
- **The two bounds on time away move, because the till is the design**: eight hours away at chapter 5
  pays more than 1,750 (was 5,000) and does not finish the chapter; at chapter 6 more than 3,500 (was
  10,000). If the tills cannot reach those, set each bound to twelve minutes of that chapter's measured
  active income and say the numbers.
- **Each price, where it is first offered, costs between 30 seconds and 15 minutes of the income the
  model player has at that moment** (measure it the way Home's 03 Result did; its table is your starting
  point). Round numbers a player can read (150, 400, 1,200; never 417). Keep every order of dearness
  that holds today (skiff under cog under galleon; lightning under bomb under nuke; a cannon under a
  squad). Prices to re-read, all of them:
  - Sea (`sea/tuning.ts`): the mend, the kit, the ships (galleon included: late, but under 40 minutes of
    an 80-people town's gold), the bridge, what salvage pays in gold.
  - Lighthouses (`lighthouses/tuning.ts`): **number 1 only** (`CHAIN.gold[0]`, and the old single price
    beside it in `sea/tuning.ts` if it still exists: they must be one number). Numbers 2 to 10, the Great
    one and the cask's 50 gold stay: the simulator does not reach them and the director sets them.
  - Shared (`src/empire/lights/tuning.ts`, `shared/tuning.ts`): the Lighthouse piece, Cannon, Flag,
    Monument and any other piece bought with gold that Home's 03 did not re-set (its Result lists what it
    set: do not change those).
  - Fighting (`fighting/tuning.ts`): the powers, the barracks and a squad, what a raid or an assault
    takes or pays in gold.
  - Neighbours (`neighbours/tuning.ts`): gifts, a trader's lot and load (the floor of 30 gold a load is
    what fails `towns.test.ts`), tribute, anything a town asks or pays in gold.
- **Every test that holds a price by its number** is brought along (search the tests and the prepared
  scenes for each old number; a scene that gives the player gold to afford something still affords it).
  Comments beside each changed number say what it is in minutes of which town's gold.
- **A table in the Result**: every price, old and new, and its time at the income where it is first
  offered. Then the simulator's readings for seed 1, each kind of player, against each bound.
- Targeted tests pass: `src/empire`, `src/life/lights`, `src/app`. Typecheck and eslint clean on what you
  changed. The Free build line unchanged.

## Yours to touch
The `tuning.ts` files named above (prices only), `src/empire/lights/sim.ts` only if the model player
itself is wrong about the new rules (say what and why), `sim.test.ts` for the two away bounds only, and
any test or `*.scene.ts` that holds a changed number.

## Read
`docs/studio/HOW-TO-WORK.md`. The Result of `docs/studio/areas/home/orders/03-what-goods-are-for.md` (the
gold table and its Asks). `src/empire/lights/sim.ts` and `sim.test.ts`. The tuning files.

## Know
- The simulator's run through chapter 6 takes a minute or two: run it through `tools/turn.sh heavy`,
  one chapter group at a time (`-t 'chapter 3'`) while tuning, all of `sim.test.ts` once at the end.
- Other agents are at work on Sea's screen and on the first three lighthouses' rules; they read
  `CHAIN.gold` by index and do not edit a tuning file. Player-facing lines that print a price read it
  from the rules; if you find one with a number typed into it, list it under Asks, do not edit it.
- Nothing here is saved in a town: an old save opens the same, with the new prices.

## Not in this order
Any income. Any rule's behaviour. Lighthouses 2 to 10. New prices for things that do not exist yet.

## Result   (the builder fills this in, then stops)
