# 06a5 a Discovery pays Blocks only until the first sale                           (fix, rules)
Model: Opus   Branch: studio/home/06a5-blocks-until-the-sale   From: lights/main with 06a2 merged
Starts: now. Browser: no. About 40 turns.

## What the player gets
Gold arrives once, at the first sale, with its coin. Nothing before that moment puts gold on her bar.

## Why
06a2 found that a Discovery pays its gold as soon as a Stall stands, before the Stall has sold anything:
the count comes up without the first-sale coin (its Result, Asks). Derek: Blocks first, then gold.

## Done when
- Until `firstSale()` has happened (`src/empire/lights/home/gold.ts`), a Discovery gives its Blocks and
  no gold; the gold is not owed later. From the first sale on, nothing changes.
- What a Discovery will pay is asked in one place, and the card and the almanac's sheet show what it
  will truly pay now (no gold promised before the first sale). If that needs a line of screen code
  outside your files, write it under Asks with the exact call; do not edit `src/ui/**`.
- A save made before this change loads; a save with a Stall standing and no sale yet behaves by the new rule.
- Tests: a Discovery before a Stall, between the Stall and its first sale, and after, on seeds 7, 1 and
  12; the sim's first Flag still falls where 06a3 left it (4.4 to 5.0 minutes), or say what moved.
- Targeted tests, typecheck, eslint on your files; the Free build line.

## Yours to touch
`src/empire/lights/home/**` and its tests.

## Read
`docs/studio/HOW-TO-WORK.md`. 06a's Result on `firstSale()`. 06a3's Result.

## Not in this order
Any price. Any screen file (Home 06a4 is working in `src/ui/lights/guide/**`, `src/life/lights/shore/**`
and the scenes).

## Result   (the builder fills this in, then stops)
