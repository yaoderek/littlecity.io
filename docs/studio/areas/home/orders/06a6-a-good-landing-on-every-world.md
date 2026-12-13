# 06a6 a good landing on every world            (fix, rules)
Model: Opus   Branch: studio/home/06a6-a-good-landing   From: lights/main with 06a4 merged
Starts: now. Browser: no (the director sees it after the merge).

## What the player gets
Whatever world the clock gives her, the first ten minutes can be played: her first house stands on grass,
the Orchard's six marked squares can each take their tree, and the Stall has ground to stand on. No fresh
game dead-ends.

## Why
A player's fresh game takes its seed from the clock. 06a4's timed plays pass on seeds 7 and 12, but one
chance world put the first house on bare stone and the Orchard's plot on a narrow grass ledge; five trees
went in and the sixth marked square never took its tree, and nothing was said again (picture
`wt-studio-day/.context/home-06a4/s7-run2.png`: look at it first). Finds' hand bubbles stood over the plot.

## Done when
- **A seed in the address**: `?empire=1&seed=N` and `?empire=new&seed=N` start a kept new Empire on seed
  N (a dev address; without `seed` nothing changes; an Empire already kept ignores it). With its test.
- **A sweep, as a test that stays** (`src/life/lights/home/scenes/landing.sweep.test.ts` or beside the
  beach's test): for seeds 1 to 300, played by the rules alone with no browser (as `plot.test.ts` plays seeds
  7, 1 and 12): the guide's first roof square is grass; the Orchard's plot is found; each of its six marked
  squares takes a tree by the same call a tap makes; the Orchard is told; a Stall can be set down within
  the guide's reach. Say in the Result how many of 300 failed before, and on which seeds. If 300 is too
  slow for one test file under 180 s, sweep what fits and say the number.
- **Every failing seed mended at its cause**, in this order of preference: the landing itself (the beach
  is laid where there is grass enough beside it: say how much you ask for), then where the guide's roof
  square goes, then the plot. Seeds 7, 1 and 12 must land where they land today (their scenes and pictures
  stand); say so with a test. An Empire already kept is never moved.
- **A marked square always takes its tap**: a find's hand bubble or any other mark standing over a marked
  square does not eat the tap meant for the square, or the plot is not laid under one. By a test at
  whatever decides who takes a tap.
- **Three seeds named for the director**: the three worst of the sweep before your mend, so they can be
  opened in the built game afterwards.
- Targeted tests pass (name the files), typecheck and eslint clean on your files, the Free build line
  unchanged.

## Yours to touch
`src/life/lights/beach.ts` and its test, `src/life/lights/shore/pencil.ts`, `pencil.system.ts` and their
tests, `src/life/lights/home/scenes/plot.test.ts` and the new sweep, `src/life/lights/taps.ts`, the one
line in `src/app/lights.ts` that picks a new Empire's seed (line 130 and 148 today) with its test, and
where the guide chooses its first roof square only if the sweep says it must move (`src/ui/lights/guide/steps.ts`:
another builder is working in `src/ui/lights/guide/**`, so keep any change there to that one function and
say it loudly in the Result).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). The Result of
`docs/studio/areas/home/orders/06a4-the-first-day.md` (Done, Not done, Traps).

## Not in this order
The look of stone ground. New notes or lines. The world's making (`src/world/**`): choose a better place
on the world there is, do not change the world.

## Result   (the builder fills this in, then stops)

Branch `studio/home/06a6-a-good-landing`. Commits: 3267dc36 (seed in the address, the 7/1/12 pins), 8419e1ca
(the sweep before any mend), f87d7bf8 (the mend), 3d79b5c6 (a marked square takes its tap), and this one.

**The sweep.** `src/life/lights/home/scenes/landing.sweep.test.ts` plays seeds 1 to 300 by the rules alone
(about 70 to 95 s): the guide's first roof square (`roofSpot`, as the guide asks it), five Houses beside hers,
the Orchard's plot (`plotFor` on the lit land), its six trees by canApply/applyEdit under the shell's gate,
the Orchard told, a Stall square. Before any mend 77 of 300 failed: 70 "the Orchard is not told", 3 no plot
(70, 203, 238), 122 roof on sand and no plot, 243 roof on sand and the Orchard not told.

**The causes.** (1) The seam: the orchards fact (`src/rules/urban/orchards.fact.ts`) steps between trees as
`c + dx + dz*64` on the cell key, which is wrong across column or row 64 (and 128), so a grove there is not
seen: 26 seeds. (2) The ladder lottery: U18 proves an Orchard with a ladder leaned only where
`hash(seed,'U18.orchard','tree',cell) % 4 === 0`; six trees with no such roll (about one plot in six) make an
Orchard nobody is told of: most of the other 44. (3) The landing: the fire on a stone hill with only narrow
grass terraces (70, 203), or the first roof square on the strand (122, 243).

**The mend.** At the plot: `orchardWouldBe` (pencil.ts) now refuses a plot whose trees cross a 64-band and
asks that one tree gets the ladder roll (`ladderRoll`, the rule's own roll), so the plot is drawn only where
the rules will tell it. At the landing: `landingFaults` (beach.ts) asks the guide's first roof square on grass
and a level grass patch of 5 by 3 within ROOM = 9 columns of the fire, clear of fire (3) and wreck (4.5);
`landingSeed` gives a new Empire the clock's seed as before, or the clock's next (up to 8 tries) whose landing
passes. The shell (`src/app/lights.ts` `goodLanding`, made on `generateLanding`, about 0.2 s a try) asks it
only when a new Empire is begun; a kept one is never looked at or moved. The roof square was not moved.

**After.** 7 landings refused (37, 70, 92, 122, 203, 243, 272; 37, 92 and 272 played fine but miss the grass
ask). Of the 293 a player may be given, 290 play clean; 3 are known and listed in the sweep (KNOWN): 23 (told
on the real settlers' scene, not in the sweep's five-house town: the dressing gave no ladder), 132 (a plot on
the settlers' scene, none beside the sweep town's newest house), 238 (no plot: grass enough but none level and
clear for 5 by 3 beside her houses). The sweep fails if a new seed breaks or a known one is mended.

**Three worst seeds before the mend:** 122 (roof on sand, no plot), 70 (town on a stone hill, no plot), 243
(roof on sand, Orchard never told).

**Done when.** Seed in the address: done (`src/app/lights.test.ts`, "(Home 06a6) a seed in the address";
`?empire=new&seed=N` stays a throwaway as before, `?empire=1&seed=N` makes a kept one, a kept one ignores it).
A sweep that stays: done, 300 seeds. Every failing seed mended at its cause: partly (70 of 77 at the plot, 4
by refusing the landing, 3 known left). 7, 1 and 12 unchanged: done (`plot.test.ts` pins, and the sweep checks
none is refused). A marked square takes its tap: done (`src/life/lights/taps.test.ts`; `taps.ts`
`addTapKeeps`, registered by pencil.system.ts for the unplanted marked squares of an Orchard's pencil).
Three worst seeds: named above.

**Traps.** The sweep plays `generateLanding` (variant 0, the home landmass alone), not the whole world; the
pins check it equals readyBoot's landing on 7, 1 and 12 but not on every seed. The sweep town is five Houses
by a simple beside rule, not the settlers' scene. The tap keep is checked against the ground plane at the
pencil's height; a hand that should be gathered while standing exactly over a marked square now cannot be
tapped there (tap it beside the square).

**Asks.** (1) Rules (src/rules/urban): mend the orchards fact's key arithmetic at the 64 seam, and make U18's
ladder not a lottery for a grove the player was asked for; then the plot's two refusals can go. (2)
`src/app/lights.ts`: more than the one seed line was changed (the lazy `newSeed()` at four calls, the imports,
and `goodLanding`), as the landing check needs the guide's roof square and the landing made; please accept or
move it. (3) The first roof square is chosen in `src/ui/lights/guide/spot.ts` (`roofSpot`), not steps.ts.
**`src/ui/lights/guide/steps.ts` was NOT changed, nor anything under src/ui/lights/guide.** (4) Seeds 23, 132
and 238 for whoever owns the settlers' scene and the plot's further search.

Tests: landing.sweep (2), plot.test, lights.test, pencil.test (6), beach.test, taps.test (1) pass, 31 in the
targeted runs; `tsc --noEmit` clean; eslint on the changed files clean. Free build:
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1  -`.

## Director's notes (after the merge)
- Merged whole at `853edbdf`. **77 of 300 worlds dead-ended before this** (about one fresh game in four);
  290 of the 293 a player can now be given play clean in the sweep. The wider change in `src/app/lights.ts`
  (`goodLanding`, the seed worked out only when a new Empire is begun) is accepted.
- Seen by me on the preview: what was refused (`landing-122.png`, the first roof on the sand; `landing-70.png`,
  the fire on a stone hill), opened by naming the seed. The refusal itself is by test only (`lights.test.ts`).
- Left, as cards: seeds 23, 132 and 238 (the plot's wider search beside her own houses); the orchards
  fact's arithmetic at the 64 seam and the ladder's lottery in `src/rules/urban` (Free build's rules: the
  Free build line must hold, so it is its own careful card); a hand standing exactly over a marked square
  cannot be tapped there until the tree is planted.
