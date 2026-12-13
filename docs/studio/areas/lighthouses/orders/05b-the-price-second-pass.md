# 05b the price, second pass            (fix)
Model: Fable   Branch: studio/lighthouses/05b-the-price-second-pass   From: lights/main with 05 merged
Starts: when a browser slot is free and no Sea order is running. Browser: yes.

## What the player gets
The half of the price nobody has seen is seen, and the four things wrong in 05's pictures are right: the
blocks stand on the pier, on her deck and as courses at a lighthouse's foot; the smoke over a contested
lighthouse is soft and warm; the tower's far shape is not painted over what stands at its foot; the rower
carries a cask up and sets it on the stage; a lighthouse has one name everywhere.

## Done when
- **A scene that wants blocks**: `ready=price-blocks`, built with `lieOff` like `ready=price`: the next dead
  lighthouse pointed out and wanting blocks, some carried up already, gold and blocks enough, nothing aboard.
  Its test beside it.
- **The block half, seen** in that scene: `blocks-pier.png` ("Load 10 blocks", the pile on the pier's end),
  `blocks-deck.png` (the pile before her mast from the helm), `blocks-foot.png` (the courses at the foot,
  countable from 20 columns), `blocks-carry.png` ("Carry up 10 blocks").
- **The plain gift line seen once** ("From its store: 12 blocks") in whichever scene can reach it:
  `gift-plain.png`. If no lighthouse of the first three lacks its own line, say so and leave it.
- **Soft smoke**: one warm soft column that shows from the helm at 20 columns by day and by night, no
  dotted line of puffs: `smoke-day.png`, `smoke-night.png`. Use the game's own soft things; if the mist's
  soft meshes cannot show at that distance, say what you used.
- **The far shape steps aside**: between 13 and 22 columns the far tower is not painted over a contested
  lighthouse's stage, casks and lanterns: `foot-15.png`, `foot-20.png`.
- **The rower carries**: on a carry he takes a cask (or a block) ashore and sets it on the stage; no
  lantern, no door: `carry-cask.png`.
- **One name**: the helm's label and the pill name a lighthouse by the chain's name (number 1 is
  "Firstlight", not "The Mole Light"), in nine languages: `name.png`.
- **Reload**: in the built game, take a gift, reload the page, see no second gift. Say you did it.
- Sea's tidying only if it is cheap: `SeaShow.pier` a height, `offersCarry` and `carryUp` named on
  `ActWorld['voyage']`, `carry.act.ts` in `sea/acts/` in place of the prepend in `start.ts`.
- Targeted tests pass (`src/life/lights/lighthouses`, `src/life/lights/sea/acts`, `src/empire/voyage/voyage.test.ts`,
  `src/i18n/content.test.ts`), typecheck and eslint clean on your files, the Free build line unchanged.

## Yours to touch
`src/life/lights/lighthouses/**`, `src/life/lights/sea/start.ts`, `src/life/lights/sea/acts/**` (the carry
only), the far shape's drawing where a lighthouse is drawn from afar, `src/parts/lights/finds.ts`,
`src/life/lights/finds/finds.system.ts`, the lines' files for the name.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/lighthouses.md`. Order 05's Result and its pictures in
`wt-studio-price/.context/lighthouses-05/` (`contested.png`, `carry.png`, `pier-loading.png`).

## Not in this order
A lighthouse's own tower or guard (06 on). The rules of the price (03). The sea's look (03b, 03e).

## Result   (the builder fills this in, then stops)

## Director's notes (2026-12-13, before the start)

- Your port is 5322. Fighting 05b has merged since this was written: the Gun tag already stands off her
  boat in `ready=price` (leave it), `gun.show.ts` and the hulk say their words through Sea's `sayAtSea`,
  and the `SeaWord` class is gone. Use `sayAtSea` for any line said on the water.
- Running beside you: Home 06b2 (`src/ui/lights/guide`, the Flag; port 5321), Home 06d (`src/empire/lights/home`),
  Fighting 05c (`src/life/lights/fighting/duel`, the sloop's rules). None of those files is yours.
- About 80 turns; stop at 90 whatever is left, with the Result written. The block half seen and the smoke
  come first; Sea's tidying last and only if turns are left.
