# 02b jobs by one tap, seen: the hand, the felling, first person deleted                 (core)
Model: Opus   Branch: studio/home/02b-hands-seen   From: lights/main once 02 has merged
Starts: after 02 (the rules half). May run beside 03. Browser: yes, short runs.

The director split order 02 in two on 2026-12-13: 02 is the rules, this is everything seen. Read 02 first:
its "What the player gets" is yours too, and its Result says what the rules now answer.

## Done when
- **A tree, seen.** A tree offered by `hands()` shows a small hand. Tapped: `lend(key)`, that person walks
  over and fells it as the taught woodcutter already does (`src/life/lights/work/`), in three strokes; it
  falls away from houses; they carry the log to the fire; `lent(key)` as the log is set down, and the Block
  card flies to the count. A sapling is drawn in its place until the rules say it is a tree again.
- **Spars, seen.** Every spar shows its hand at once at night, several carriers may be out together, and
  each spar is burning within 15 seconds of its tap on seeds 7, 11, 23 and 916267277.
- **A tap that misses builds nothing.** A tap within 20 pixels of a hand or a bubble counts as that hand.
  Today a miss beside a bubble sets down a Block, and the "ripe" arrow's tip sits on a tree's hand.
- **First person deleted.** Gone with their tests, pictures, sounds, lines and CSS: the felling, fishing
  and harvest jobs in `src/empire/jobs/` (`felling`, `felled`, `axe`, `woods`, `fishing`, `angler`, `catch`,
  `rocks`, `mower`, `stalks`, the harvest walk), their hands in `hand.ts`, `jobPaid` for those three, and
  the guide steps `fish`, `fell` and `no-blocks`, replaced by one step that points at a tree's hand when
  Blocks are at 0. `JobId` keeps `helm`, `cannon` and `flagship` untouched. "Show them once" teaches by
  taps now: after three trees felled by tap, the settler who felled the third keeps the axe as woodcutter.
- **Seen.** `src/ui/lights/count.ts` draws the gold count only once `knows('gold')`, never a rate of
  "+0.0/s", and the face only once `knows('wish')`. Scene `ready=hands` (a `hands.scene.ts`): morning,
  three people, two houses, a tree with its hand, an orchard with a ripe crop, 0 Blocks, no gold yet.
  Pictures in `.context/home-02/`: `02-hands.png` (the scene: hands showing, a count of Blocks and nothing
  else on the bar), `02-felling.png` (a settler mid-stroke, in the town's view), `02-log.png` (the log
  carried, the Block paid), `02-night.png` (`ready=night`: every spar's hand showing, two carriers out).
- Every other prepared scene (`?empire=scenes`) still opens with no page error; `ready=town` and
  `ready=works` look as they did (gold count showing, since those towns have sold).
- Targeted tests through `tools/turn.sh heavy`. Free build's digest unchanged. Glossary: the three jobs'
  words removed. Any line the player reads is a `*.lines.ts` beside its code, in all nine languages.

## Yours to touch
`src/empire/jobs/**` (the three jobs and their hands only), `src/life/lights/work/**`,
`src/life/lights/shore/**`, `src/life/lights/ripe.system.ts`, `src/life/lights/taps.ts`,
`src/ui/lights/{count,spar-hand}.ts`, `src/ui/lights/guide/steps.ts` (the three steps only),
`src/life/lights/home/scenes/hands.scene.ts` (new), `docs/empire/glossary.md`. The shared language files
only to remove the deleted jobs' lines. `src/empire/lights/home/**` only to fix a fault in 02's rules that
the build shows, said in the Result.

## Read
`docs/studio/areas/home.md` (top). `docs/studio/HOW-TO-WORK.md`. Order 02 and its Result.

## Not in this order
The opening, the guide's other steps, the almanac (04 to 06). What goods are for, happiness, the till (03).
A net or a harvest by hand (07). If at turn 120 "Show them once" by taps is not begun, leave the old
teaching switched off, say so in the Result, and stop there.

## Result   (the builder fills this in, then stops)
