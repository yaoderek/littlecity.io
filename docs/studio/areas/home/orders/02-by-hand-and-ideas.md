# 02 jobs by one tap, first person deleted, and gold only after the first sale         (core)
Model: Opus   Branch: studio/home/02-by-hand-and-ideas   From: lights/main at b9073cb8 (platform 03 and 04 are merged)
Starts: now. First of Home's orders; no other Home order runs beside it. Browser: yes, short runs.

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
- **A tree.** Any tree in the light that is not part of a producer shows a hand while a free person can
  reach it. Tapped: that person walks over and fells it as the taught woodcutter already does
  (`src/life/lights/work/`), in three strokes; it falls away from houses; they carry the log to the fire.
  Pays 1 Block as the log is set down. A sapling stands in its place and is a tree again after two town
  days. This is how a player with no Blocks and no gold always gets a Block.
- **Spars.** The rules lay the wreck's spars within 12 steps by walk of the fire. Every spar shows its
  hand at once at night, and each is burning within 15 seconds of its tap on seeds 7, 11, 23 and 916267277
  (on seed 7 today a spar takes over a minute, and the hand hides while one carrier is out).
- **A tap that misses builds nothing.** A tap within 20 pixels of a hand or a bubble counts as that hand.
  Today a miss beside a bubble sets down a Block, and the "ripe" arrow's tip sits on a tree's hand.
- **First person deleted.** Gone with their tests, pictures, sounds, lines and CSS: the felling, fishing
  and harvest jobs in `src/empire/jobs/` (`felling`, `felled`, `axe`, `woods`, `fishing`, `angler`, `catch`,
  `rocks`, `mower`, `stalks`, the harvest walk), their hands in `hand.ts`, `jobPaid` for those three, and
  the guide steps `fish`, `fell` and `no-blocks`, replaced by one step that points at a tree's hand when
  Blocks are at 0. `JobId` keeps `helm`, `cannon` and `flagship` untouched. "Show them once" teaches by
  taps now: after three trees felled by tap, the settler who felled the third keeps the axe as woodcutter.
- **Ideas, read from the save.** `knows(idea)` for `roof, shape, almanac, fire, people, orchard, gold,
  buying, chain, wish, flag`, each a plain fact of the save (a home stands; one Discovery made; the almanac
  once opened; a spar once fed; more than two people; a load of apples once eaten; a load once sold; a
  Block once bought; a loaf once sold or eaten; a wish once answered; the Flag planted). Nothing new is
  saved except the two "once" marks that no number already shows. An old save knows whatever its numbers
  show, and every saved town loads as it was (test with the fixture saves).
- **Blocks before gold.** Before `gold` is known nothing pays gold and the rate is 0: a Discovery pays
  Blocks only (2 to 4 for the first three). The first Stall costs 4 Blocks; every later priced piece costs
  gold as now. Before `gold` is known, Blocks cannot be bought. A new Empire starts with 6 Blocks, at dawn, and
  its first dusk comes no sooner than 240 seconds of play later (today night falls at 90).
- **Seen.** `src/ui/lights/count.ts` draws the gold count only once `gold` is known, never a rate of
  "+0.0/s", and the face only once `wish` is known. Scene `ready=hands` (a `hands.scene.ts`): morning,
  three people, two houses, a tree with its hand, an orchard with a ripe crop, 0 Blocks, no gold yet.
  Pictures in `.context/home-02/`: `02-hands.png` (the scene: hands showing, a count of Blocks and nothing
  else on the bar), `02-felling.png` (a settler mid-stroke, in the town's view), `02-log.png` (the log
  carried, the Block paid), `02-night.png` (`ready=night`: every spar's hand showing, two carriers out).
- Tests for each rule above; `tools/turn.sh heavy` for the targeted ones only. Free build's digest
  unchanged. Glossary: "lend a hand" added; the three jobs' words removed.

## Yours to touch
`src/empire/lights/home/**`, `src/empire/lights-api.ts`, `src/empire/jobs/**` (the three jobs and their
hands only), `src/life/lights/work/**`, `src/life/lights/shore/**`, `src/life/lights/ripe.system.ts`,
`src/life/lights/taps.ts`, `src/ui/lights/{count,spar-hand}.ts`, `src/ui/lights/guide/steps.ts` (the three
steps only), `src/life/lights/home/scenes/hands.scene.ts` (new), `docs/empire/glossary.md`. The shared
language files only to remove the deleted jobs' lines.

## Read
`docs/studio/areas/home.md` (top). `docs/studio/HOW-TO-WORK.md`. `src/empire/lights/README.md`.

## Not in this order
The opening, the guide's other steps, the almanac (04 to 06). What goods are for, happiness, the till (03).
A net or a harvest by hand (07). If at turn 120 "Show them once" by taps is not begun, leave the old
teaching switched off, say so in the Result, and stop there.

## Result   (the builder fills this in, then stops)
