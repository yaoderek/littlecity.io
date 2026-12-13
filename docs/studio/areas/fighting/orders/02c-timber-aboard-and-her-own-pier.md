# 02c her timber is taken aboard; fitted and mended at her own pier            (fix, small)
Model: Opus   Branch: studio/fighting/02c-timber-aboard   From: lights/main with 02b and 06a merged
Starts: when a logic slot is free, after 06a (the same folder). Browser: no. About 40 turns.

## What the player gets
Sinking a hulk leaves her timber on the water, and the Blocks are hers when she sails up and takes it. A gun
is fitted, and a hull mended, only where the shipwrights are: at her own pier.

## Why (the director's rulings on 02b's and 05a's Asks)
Today the Blocks are paid the moment the hulk sinks and the floating timber is only a drawing, so there is
nothing to sail to. And `fit()` and `mendHull` answer anywhere on the sea; only 02b's tag keeps the gun to
the pier.

## Done when
- **Paid aboard.** A sunk hulk pays nothing at the sinking. Her timber floats where she sank; when her ship
  lies within a column and a half of it the Blocks are paid once (the same 4 as today) and the timber is
  gone. Left alone it sinks after 120 s and pays nothing. Saved and loaded mid-way, it is still there.
- **The lines.** At the sinking: "Sunk. Her timber floats." At the taking: "Her timber aboard: 4 Blocks."
  (the number from the rules). Nine languages; the old "Sunk: 4 blocks of her timber" line is cut in all nine.
- **The show still draws it.** `hulk.show.ts` reads the rules' timber (there, taken, sunk) in place of its
  own timer; nothing else in the drawing changes. `ready=gun` still opens and plays (its scene test).
- **Her own pier.** `fit()` refuses unless she lies at her home pier (the rule the kit's crates use for
  "at the pier"); `mendHull` the same, as well as refusing at the helm. Each refusal has its reason for
  05b's and 02b's tags to say. Tests for both, at the pier and a column off it.
- An old save with a hulk already sunk and paid loads and pays nothing twice.
- `src/empire/lights/README.md`'s contracts list names 06a's five (`claimShips`, `shipsSeen`, `atHelmOf`,
  `landed`, `placeLongships`), a line each in the list's own style, from 06a's Result.
- Targeted tests (`src/life/lights/fighting`, `src/life/lights/sea/acts`, `src/empire/lights/fighting`),
  `src/empire/lights/sim.test.ts` once, typecheck and eslint on your files, the Free build line unchanged.

## Yours to touch
`src/life/lights/fighting/foes/hulk/**`, `src/life/lights/sea/acts/gun.rules.ts` and its lines and test,
the duel's `mendHull` and its test, the README's lines. Nothing in `src/life/lights/sea/` beyond `acts/gun.*`.

## Read
`docs/studio/HOW-TO-WORK.md`. Orders 02a's, 02b's, 05a's and 06a's Results (02b's and 06a's with the director's notes).

## Result   (the builder fills this in, then stops)
