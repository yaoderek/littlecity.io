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

## Director's notes at the start (2026-12-13, trunk 040a92d9 or later)
- 02 has merged. Its Result names everything the rules answer: `hands()`, `lend(key)`, `lent(key)`,
  `unlend(key)`, `sparsAt()`, `knows(idea)`, `teach()`, `priceInBlocks('stall')`, `firstDusk` (315),
  `skyFromDawn(t)`. `hands()` searches the walking graph on every call: call it on a change, never every frame.
- From 02's asks, yours: `landfall.system.ts` lays its spars from `sparsAt()`, and a tap goes through
  `lend` / `lent` (not the straight-line `tapSpar`). A new Empire opens at dawn and its first dusk falls at
  315 s: the sky's start for a fresh game in `src/app/lights.ts` (that one place; the prepared scenes keep
  their own sky). Check `ready=night` and `ready=town` still open at their own hour.
- A fresh start today shows no gold count at all until gold is known; keep that, and show the Blocks count.

## Yours to touch
`src/empire/jobs/**` (the three jobs and their hands only), `src/life/lights/work/**`,
`src/life/lights/shore/**`, `src/life/lights/ripe.system.ts`, `src/life/lights/taps.ts`,
`src/ui/lights/{count,spar-hand}.ts`, `src/ui/lights/guide/steps.ts` (the three steps only),
`src/life/lights/home/scenes/hands.scene.ts` (new), `src/life/lights/landfall.system.ts` (the spars),
`src/app/lights.ts` (the fresh game's sky start only), `docs/empire/glossary.md`. The shared language files
only to remove the deleted jobs' lines. `src/empire/lights/home/**` only to fix a fault in 02's rules that
the build shows, said in the Result.

## Read
`docs/studio/areas/home.md` (top). `docs/studio/HOW-TO-WORK.md`. Order 02 and its Result.

## Not in this order
The opening, the guide's other steps, the almanac (04 to 06). What goods are for, happiness, the till (03).
A net or a harvest by hand (07). If at turn 120 "Show them once" by taps is not begun, leave the old
teaching switched off, say so in the Result, and stop there.

## Result   (the builder fills this in, then stops)

**Done (2026-12-13, branch `studio/home/02b-hands-seen`, ten commits from 34fd70d7 to the Result's).**
- **A tree, seen.** `src/life/lights/work/lend.system.ts` (new): a tap on a tree's hand calls `lend(key)`;
  the person walks out of their door (or up from the fire) with the axe on the shoulder, stands on the
  camera's side of the trunk (the crown hid them behind it), three strokes with chips, the tree tips over
  away from the houses (`fallWay`), the log is shouldered and carried to the pile by the fire, `lent(key)`
  as it is set down and the Blocks card flies to the count. A bare stump while the log is carried, then a
  sapling growing as the rules' `stumps()` count it back. The hands: `src/ui/lights/spar-hand.ts`, now
  the town's hands layer (up to 3 trees, nearest the fire, asked every 1.2 s and never every frame, none
  while spars lie on the sand, none right beside a crop's bubble, drawn 28 by 31 px in full ink).
- **Spars, seen.** Every spar shows its hand at once; several carriers go out together. Time from tap to
  burning on the built game: seed 7 9.0 to 10.3 s, seed 11 8.1 to 10.6 s, seed 23 3.9 to 11.0 s, seed
  916267277 5.0 to 11.0 s (all five spars each).
- **A tap that misses builds nothing.** `src/life/lights/taps.ts`: a click that hits nothing but falls within
  `NEAR_PX` (20) on the screen of a hand or a bubble counts as the nearest one (`near` on a tap target).
  Seen: a click 14 px right of a tree's hand lent that tree.
- **First person deleted.** 21 files gone (4435 lines): `angler`, `art`, `axe`, `catch`, `felled`,
  `felling`, `fishing`, `hand`, `mower`, `stalks`, `sound`, `standin`, `tuning`, `dev/play.*` and their tests
  in `src/empire/jobs/`, and `src/life/lights/shore/fisher.ts` (the rock fisher's first-person "aside").
  `rocks.ts` moved to `src/life/lights/shore/rock.ts` and `woods.ts` to `src/life/lights/work/trees.ts`
  (the landing and the woodcutter still use them). 47 dead keys out of each of the eight language files
  (376 lines). The guide's `fish`, `fell` and `no-blocks` became one step `tree` (out of Blocks, it points
  at a tree's hand; its line in `src/ui/lights/hands.lines.ts`, nine languages). `JobId` is helm, cannon,
  flagship. Glossary: the Fish, Reel in / cast / float and Mow / scythe / stook rows out of all eight
  languages. Free build's digest is `78d81893…` before and after.
- **Seen.** `count.ts`: gold only once `knows('gold')`, no rate under 0.05/s, the face once `knows('wish')`
  or from chapter 5 (see Asks). A fresh empire opens at dawn, its first dusk at 315 s (`skyStart`).
  Scene `ready=hands` (`src/life/lights/home/scenes/hands.scene.ts`, with a test): morning, three people,
  two houses, a ripe orchard, trees with hands, 0 Blocks, no gold.
- Every scene of `?empire=scenes` (24) opens with no page error; `ready=town` and `ready=works` show
  their gold count and rate as before.

**Not done.** Nothing of the order is left undone. The settler at the hands scene's near tree stands in the
small bush that grows beside it while she chops (legs hidden by leaves, nothing cut off).

**Pictures** (`.context/home-02/`, built game, 1440 by 900 at 1x): `02-hands.png` (the scene),
`02-felling.png` (zoomed in with the wheel: the settler mid-stroke, axe and chips), `02-carry.png` (the
log on her shoulder, the stump behind), `02-log.png` (the log set down, the Blocks card rising, the
sapling), `02-night-before.png` (all five spars' hands), `02-night.png` (two carriers out, three hands
left), `02-town.png`, `02-works.png`. Script: `.context/home-02/shots.mjs`.

**Tests run** (through `tools/turn.sh heavy`): `src/life/lights` (all, with the new `work/lend.test.ts`
and `home/scenes/hands.test.ts`), `src/ui/lights`, `src/empire/jobs`, `src/i18n`, `src/app/lights.test.ts`,
`src/app/lights-ready.test.ts`, `src/app/ready/{scene,work}.test.ts`, `src/empire/lights/home`: all pass.
`tsc --noEmit` clean; eslint clean on every changed file.

**Fixed along the way.** A felled tree stood up again for the whole carry (the rules learn of the stump
only at `lent`); a feller home again was stepped after its walker was let go (a crash in the test); the
woodcutter taught by taps was the home nearest the tree, not the one who felled it
(`src/empire/lights/home/lend.ts`, 02's rules: `learn('woodcutter', from)`); the sky test added past the
end of the loop without wrapping.

**Shared files touched** (Free build untouched): `src/app/main.ts` (imports; `__lc.lending()` for tests and
pictures), `src/app/lights-ready.ts` (imports; the night scene's description), `src/app/lights.ts` (the jobs'
frame without fishing and felling; the fresh sky), `src/ui/lights/guide/index.ts` (the tree step's fact),
`src/ui/lights/lights.css`, `src/life/lights/empire.ts` (a comment), `src/gen/tree/tree.gen.ts` (a comment),
`src/empire/lights/home/lend.ts` (the learner, above).

**Traps.** `hands()` searches the walk on every call: ask it on a timer. The life side cannot know a stump
before `lent`, so a fall is kept while its feller is out. `ready=hands` feeds only one spar and gives the
second house one home: a second spar or a second home brings a fourth person by boat. Vitest swallows
`console.log`: throw to see a value. The build bar's Blocks number updates when the card lands, not at
`lent`.

**Asks.**
1. Nothing teaches `'wish'` yet, so the face would never show, not even in chapter 5, whose goal asks for a
   happy town. I show it from chapter 5 too; the rules or order 03 may teach `'wish'` and drop that.
2. `ready=town` still pays its fishing and felling through `jobPaid`; the rules may drop `jobPaid` for
   those two once the scenes no longer need it.
3. `ready=night` on seed 23 has no house (0 people, 0 homes, its Blocks unspent): the scene's house does
   not fit that landing. Not this order's, seen while timing the spars.
4. The build bar shows the gold prices (stall 60, fountain 60, windmill 90) before gold is known; the
   count hides gold, the bar does not. Not in this order's files.
