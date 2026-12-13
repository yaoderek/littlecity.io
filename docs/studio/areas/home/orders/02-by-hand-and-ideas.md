# 02 jobs by one tap and gold only after the first sale: the rules                      (core)
Model: Opus   Branch: studio/home/02-by-hand-and-ideas   From: lights/main at b0207492
Starts: now. First of Home's orders; no other Home order runs beside it. Browser: no.

The director split this order in two on 2026-12-13: this is the rules, with their tests, and no browser.
`02b-hands-seen.md` follows it and does everything seen (the hand, the felling walked, the first-person
jobs deleted, the count, the scene and the pictures). Leave those to 02b.

## What the player gets
Work is done by the people of the town, in the town's view: a small hand shows on a spar, a ripe crop or a
tree, one tap sends the nearest free person, and what they bring is paid when they have done it. The
first-person felling, fishing and mowing are gone. Gold does not exist until the town first sells something.

## Done when
- **Lend a hand, in the rules** (`src/empire/lights/home/`). `hands()` lists the work a tap may start now,
  each `{ key, kind: 'spar' | 'ripe' | 'fell', at, pays }`. `lend(key)` picks the nearest free person **by
  the walk**, not by straight line, holds that hand for them and returns who goes and their walk;
  `lent(key)` pays once when the life layer says the work is done. Several hands may be lent at the same
  time, one to each free person; a hand is offered only if somebody free can walk to it in 40 steps or
  fewer. `feedSpar` and `gather` stay as thin callers of this, so nothing else breaks.
- **A tree.** Any tree in the light that is not part of a producer is offered as a `fell` hand while a free
  person can reach it. `lent` pays 1 Block and leaves a sapling in its place, a tree again after two town
  days. This is how a player with no Blocks and no gold always gets a Block.
- **Spars.** The rules lay the wreck's spars within 12 steps by walk of the fire, on seeds 7, 11, 23 and
  916267277 (on seed 7 today a spar takes over a minute to reach the fire).
- **Ideas, read from the save.** `knows(idea)` for `roof, shape, almanac, fire, people, orchard, gold,
  buying, chain, wish, flag`, each a plain fact of the save (a home stands; one Discovery made; the almanac
  once opened; a spar once fed; more than two people; a load of apples once eaten; a load once sold; a
  Block once bought; a loaf once sold or eaten; a wish once answered; the Flag planted). Nothing new is
  saved except the "once" marks that no number already shows. An old save knows whatever its numbers
  show: a save or a prepared scene with gold above 0, or a seller standing, knows `gold`. Every saved town
  loads as it was (test with the fixture saves), and every prepared scene's rules open as before.
- **Blocks before gold.** Before `gold` is known nothing pays gold and the rate is 0: a Discovery pays
  Blocks only (2 to 4 for the first three). The first Stall costs 4 Blocks; every later priced piece costs
  gold as now. Before `gold` is known, Blocks cannot be bought. A new Empire starts with 6 Blocks, at dawn,
  and its first dusk comes no sooner than 240 seconds of play later (today night falls at 90).
- All of it reachable through `src/empire/lights-api.ts`, each answer named in the Result for 02b.
- Tests for each rule above; `tools/turn.sh heavy` for the targeted ones only. Free build's digest
  unchanged (`node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
  `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`). Glossary: "lend a hand" added.

## Yours to touch
`src/empire/lights/home/**`, `src/empire/lights-api.ts`, `docs/empire/glossary.md`. If a caller outside
these stops compiling, make the smallest change that keeps it working as it does today and name it in the
Result. Do not delete the first-person jobs (02b does).

## Read
`docs/studio/areas/home.md` (top). `docs/studio/HOW-TO-WORK.md`. `src/empire/lights/README.md`.

## Not in this order
Anything drawn, tapped or said (02b). The opening, the guide, the almanac (04 to 06). What goods are for,
happiness, the till (03). If at turn 120 the first dusk and the spars' laying are not begun, stop and name
them as the Ask.

## Result   (the builder fills this in, then stops)
