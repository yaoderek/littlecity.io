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
