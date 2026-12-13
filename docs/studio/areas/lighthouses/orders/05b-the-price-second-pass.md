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

Pictures are in `.context/lighthouses-05b/` of the worktree `wt-studio-price2` (not committed), all from the built
game at 1440 × 900 on port 5322, each opened and looked at. The scripts that made them are beside them
(`shoot.mjs`, `reload.mjs`).

### What was built

- **A scene that wants blocks.** `ready=price-blocks` (`lighthouses/price-blocks.scene.ts`, its test beside it): made
  with `lieOff` like `ready=price`. Firstlight and the Dry Lamp are lit, the Fallen Tower is pointed out and wants
  40 blocks, 20 are carried up already, 2,000 gold and 30 blocks at home, nothing aboard.
- **Soft smoke.** The watch fire's smoke is now twelve soft balls of the mist's own wash (the MIST pattern, warm
  `#ffd6a0`), rising slowly and running together into one column. The mist's soft meshes could not show at 20
  columns because in Empire everything drawn over the page is multiplied by how clear the mist is there; the
  survivor towns' smoke already had a word to be let through (param c < -0.5, a fixed grey-violet). I added a second
  word beside it (param c < -1.5): let through in its own warm colour, half graded so it shows at night, and
  thinning from each puff's middle to its rim so no puff has an edge. That is six lines in the Empire-only part of
  `src/render/shaders/surface.ts` (see "Touched outside the list").
- **The far shape steps aside.** A contested lighthouse's far shape now thins 9 columns farther off: whole from 31
  columns, thinning from 31 to 22, nothing of it at 22 and nearer (other lighthouses as before, 22 to 13).
  `sea/horizon.ts` (`Standing.near`, `shows(d, sight, aside)`) and `standing()` in `sea/start.ts`; a test in
  `horizon.test.ts`.
- **The rower carries.** On a carry the settler rows over with the casks or the block pile before him in the
  dinghy, takes a barrel (oil) or a hod (blocks) on his shoulder, walks up to dry ground beside the working stage,
  and what he carried appears on the stage as he turns back. No lantern, and he never goes in at the door. These
  are the game's own walker loads (`barrel`, `hod`). `setDownAt` in `plain.show.ts` picks the spot; the walk is in
  `sea/boat.system.ts` (outside the list).
- **Sea's tidying, two of three.** The act is now `sea/acts/carry-up.act.ts`, found by its file name (the file is
  named as the act is, `carry-up`, because the acts refuse a file whose act has another name); the prepend in
  `start.ts` is gone; `ActWorld['voyage']` names `offersCarry` and `carryUp` (optional, so a test's world without
  carrying still stands). `lighthouses/carry.ts` keeps only the pill's word. `SeaShow.pier` as a height was not done.

### What was seen, picture by picture

- `blocks-pier.png`: the pier's end wears "Load 10 blocks" and a pile of pale blocks stands on it. Good.
- `blocks-deck.png`: from the helm the pile is before her mast. It is small and the "E Pick it up" word of a bottle
  floating by sits right over it in this picture, so it reads, but only just.
- `blocks-foot.png`: from 20 columns the stage and a row of pale blocks on it read clearly at the Fallen Tower's
  foot. **The courses cannot be counted**: 20 blocks are two courses a third of a block high each, and at that
  distance they are one pale band about 40 pixels wide. You can see "there are blocks", not "half the blocks".
- `blocks-carry.png`: lying off it, the pill reads "Carry up 10 blocks". `blocks-carry-hod.png`: he stands by the
  stage beside the tower with the hod on his shoulder. `blocks-carry-down.png` and `blocks-carried.png`: a third
  course is on the stage and the pill is gone.
- `smoke-day.png`, `smoke-night.png`: from the helm at 20 columns the Dry Lamp wears one warm column, about as tall
  as the tower, soft-edged, leaning a little; by night it is a pale warm column against the violet. No dots.
  From 20 columns by day the lowest third still shows a faint ribbing where the young puffs overlap. **By night
  the ribbing is plain along the whole column** (`smoke-night.png`, opened again after the last build): the
  overlapping puffs read as a stack of pale rings, a soft column but not a smooth one. Close by at the helm
  (`helm-carry-up.png`) the column shows faint stepped bands inside it where the balls' flat faces meet; I rounded
  the balls finer (28 by 16) and it is fainter but still there.
- `foot-15.png`, `foot-20.png`: no far shape over the Dry Lamp; the stage, two casks and three lanterns read at both.
  `foot-26.png` (not asked): at 26 columns the far shape is half thinned behind the real tower, a pale obelisk
  showing round the dark tower like a ghost of it. It was so before between 13 and 22; it has only moved out.
- `carry-cask.png`: seen from the landing's side (camera turned 150 degrees), he climbs the ladder to the stage with
  a barrel on his shoulder. **From the camera's usual side (`carry-cask-front.png`) he is nearly hidden**: at the
  Dry Lamp the only dry ground level with the stage is its seaward side, and the corner lantern on its tall post
  stands between him and the camera. `carry-cask-down.png`: four casks on the stage where there were two.
  `helm-carry-up.png`: from the helm he is plain on the ladder with his load.
- `name.png`: lying 5 columns off number 1 at the helm, the ring's word reads "Relight Firstlight · 400 gold" on
  the tower, and a label "The Mole Light" stands on a far obelisk just left of it. **Nothing was wrong with the
  names**: that label is number 5's far tower (at 149, 112), which from this approach stands directly behind
  number 1 (at 117, 131). The helm's label was already written by the chain's name (`lighthouseName` in
  `start.ts`), in nine languages (`chain.lines.ts`). I changed nothing. Number 1 gets no label of its own in the
  prepared scenes because it is already found when they open; that is what made number 5's label look like its name.
- `gift-plain.png`: **not taken.** Each of the first three lighthouses has its own gift line (`firstlight.gift`,
  the Dry Lamp's, the Fallen Tower's), so the plain line "From its store: 12 blocks" cannot be reached in them.
  Left as the order says.
- **Reload after a gift: done**, in the built game with a kept empire (`reload.mjs`). A kept empire was begun at
  `?empire=1&seed=7`; its saved record was given the standing of `?empire=new&chapter=4` less the relight (2,000
  gold, 60 blocks, the boat mended), written from a page that is not the Empire so nothing wrote over it; opened
  again at `?empire=1`; she was laid off number 1; the pill "Relight Firstlight · 400 gold" clicked. The gift came
  (`reload-gift.png`: "The keeper's store: 24 blocks", blocks 60 to 84, gold 1,600). The save held the relight.
  Page reloaded: gold 1,600, blocks 84, number 1 lit, no gift pill, no second gift (`reload-after.png`). The first
  step is a set-up by hand, not a played game: prepared scenes are never saved, so this was the only way to a kept
  empire with a gift to take in a few minutes.

### What is wrong or not done

- The courses at the foot are not countable from 20 columns (above). It wants bigger or taller courses, or a
  different sign of "how many of how many" at the foot; that is a decision about the look, so I left it.
- From the usual camera side the rower with his cask is hidden behind the corner lantern at the Dry Lamp.
- By night the smoke's puffs show as rings along the column (above). The smoke also shows faint bands close by, and close by from above (`blocks-carry-hod.png`) it is a big soft warm
  cloud over the stage, perhaps bigger than wanted at zoom 5.
- "The Mole Light" standing behind number 1 will confuse a player as it confused us. Not mended.
- After the reload the boat was back at the home pier, not off number 1 where she lay. I do not know whether that
  is meant.
- A pill for a bottle or a fragment floating by ("E Pick it up") often sits over the thing one is looking at in the
  prepared scenes (`blocks-deck.png`).
- `SeaShow.pier` as a height: not done. `npm run perf:edit` was not run; the smoke now moves 12 instances every
  frame at each contested lighthouse in sight (it was 4 moved twice a second).

### Asks

- Director: how should "half the blocks" read from 20 columns? Courses as they are cannot be counted there.
- Director or Sea: a far lighthouse's label that stands behind a nearer one reads as the nearer one's name. Hold a
  far label back while another lighthouse stands in front of it, or label the near one too.
- Platform: is `param c < -1.5` on the mist wash acceptable as the way a warm smoke is told of over the mist, or
  should "let through over the mist" be a word of its own?
- Sea: the rower's walk on a carry is in `boat.system.ts` (`stepErrand`); please read the change.

### Checks

- Targeted tests, 18 files, 177 passed, 0 failed: `i18n/content` 50, `empire/voyage/voyage` 32,
  `lights/finds/finds` 14, `lighthouses/price` 12, `sea/acts/gun` 13, `sea/acts/acts` 6, `sea/horizon` 6,
  `dry-lamp` 6, `fallen-tower` 6, `firstlight` 6, `chain.scene` 5, `chart` 5, `sea/scenes` 5, `slot` 4, `far` 3,
  `gift` 2, `price.scene` 1, `price-blocks.scene` 1.
- `tsc --noEmit`: clean. `eslint` on every changed file: clean.
- Free build line: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged.
- No page errors in any scripted play. The preview server on 5322 is stopped.

### Touched outside the list

- `src/render/shaders/surface.ts`: inside `#ifdef LIGHT_MIST` only (Empire's build of the shader), the new branch
  for a mist wash with param c < -1.5 described above. The Free build line is unchanged.
- `src/life/lights/sea/boat.system.ts`: `stepErrand` only. On a carry the rower wears a barrel or a hod in place of
  the lantern, walks to `setDownAt` in place of the door, never goes inside, and turns back to the shore when he
  has set it down. A relight is as it was.
- `src/life/lights/sea/horizon.ts` and its test: taken as "the far shape's drawing".
- `src/life/lights/sea/acts/act.ts` (one type line) and `acts.test.ts` (the list of act names): for Sea's tidying.

## Director's notes (2026-12-13, before the start)

- Your port is 5322. Fighting 05b has merged since this was written: the Gun tag already stands off her
  boat in `ready=price` (leave it), `gun.show.ts` and the hulk say their words through Sea's `sayAtSea`,
  and the `SeaWord` class is gone. Use `sayAtSea` for any line said on the water.
- Running beside you: Home 06b2 (`src/ui/lights/guide`, the Flag; port 5321), Home 06d (`src/empire/lights/home`),
  Fighting 05c (`src/life/lights/fighting/duel`, the sloop's rules). None of those files is yours.
- About 80 turns; stop at 90 whatever is left, with the Result written. The block half seen and the smoke
  come first; Sea's tidying last and only if turns are left.

## Director's notes (after the merge, 2026-12-13)

Merged as `7abb4311`. Free build line held, typecheck and eslint clean. Seen by me on the preview:
`ready=price-blocks` ("Load 10 blocks" and the pile on her pier, `.context/director/after-price-blocks.png`)
and `ready=dry-lamp` from above (`after-dry-lamp2.png`), and the builder's `smoke-night.png` and
`blocks-foot.png` opened.

**Seen wrong.** The watch smoke is now too much: from above it is a glowing cream cloud wider than the
tower and as tall, and at night a stack of pale rings. It should be a thin wisp. The Fallen Tower's stage
from the helm is a heap of grey slabs with the blocks a pale band on it. And in `blocks-foot.png` the
mist's edge lies on the sea as a dark plum band: not this order's, a card for Platform.

**Rulings on the Asks.**
- Half the blocks from 20 columns: nobody counts courses from a boat. The ring says the number ("10 of 20
  blocks carried up") and the pile is three or four big pale blocks, one for each quarter. For 06.
- A far lighthouse's label behind a nearer tower: a far label is held back while it stands within a
  thumb's width of a nearer lighthouse on the screen. A Sea card (the labels are `horizon.ts`'s).
- The mist wash's `c < -1.5`: accepted as it is. No per-puff shader: the smoke gets smaller, not cleverer.
- `stepErrand` in `boat.system.ts`, `horizon.ts`, `acts/act.ts` and `surface.ts` inside `LIGHT_MIST`:
  accepted; no Sea order was running beside it.
- Her boat home at the pier after a reload: as meant for now (her place at sea is not in a save).
- `perf:edit` not run: 06 says the helm's frame cost off a contested lighthouse before and after.

**Went where.** The thin wisp, the blocks' count in the ring, the rower in front of the corner lantern at
the Dry Lamp, the Fallen Tower's stage: the opening lines of 06 (notes there). "From its store" can no
longer be reached in the first three: left, it is for the later ones.

**The lesson.** 119 tool calls on an order written at 80. Ten lines again. Second passes get five.
