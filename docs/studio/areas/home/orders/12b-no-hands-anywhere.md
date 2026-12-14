# 12b no hands anywhere            (fix, no browser; the director looks after the merge)
Model: Opus   Branch: studio/home/12b-no-hands-anywhere   From: lights/main at e9924665 or later
Starts: now. Browser: no. About 60 turns: stop at 75 whatever is left, with the Result written.

## Why (Derek, 2026-12-13)
"Fuck this worker mechanic. If I build a mill, I should just start getting money." Home 12 made every place
work the moment it stands. What is left are words and code that still speak of hands, shut places and workers.

## What the player gets
No line, step, answer, board or scene ever speaks of hands, workers, staffing or a shut place.

## Done when
A commit after each line.
1. **The guide's shut step gone.** `src/ui/lights/guide/steps.ts`: the `shut` step and its `'shut'` target;
   `guide/index.ts`: the `shut` fact and `case 'shut'`; their cases in `guide/chain.test.ts` and
   `steps.test.ts`; `'shut'` out of `PAST_STALL` in `first-sale.scene.ts`.
2. **The "nobody to work it" answers gone.** `guide/answer.ts`'s `hands` case and its reader in `index.ts`;
   the three answer lines in `steps.ts` `askedText`; the keys `firstchain.answer-home`, `-homes`, `-boat` out
   of `guide/chain.lines.ts` in all nine languages; the `hands` answer out of `src/empire/lights-api.ts`.
3. **The lettering gone.** `createWantedWords` out of `src/ui/lights/wanted.ts` and `ui/lights/index.ts`, its css
   in `lights.css`; the drawing half of `src/life/lights/work/shut.system.ts` deleted (keep `planShut` and
   `CARRIED_LEGS`; say what else still reads `isShut`).
4. **The scenes say it.** `src/app/lights-ready.ts`: the town scene's description without "a shut shop with
   Hands wanted"; `chooseLast` no longer looks for a shut place.
5. **A sweep.** `grep -rniE "hands wanted|worker|staff|shut" src/ui/lights src/app/lights-ready.ts
   src/empire/lights` and every `*.lines.ts` under `src/ui/lights` and `src/life/lights`: list what is left and why
   it may stay (a word a player never reads); remove any player line that speaks of workers.
6. Old saves load (nothing new is kept). Targeted tests (`src/ui/lights`, `src/app/lights-ready.test.ts`,
   `src/life/lights/work`, `src/empire/lights/home`), typecheck, eslint on your files, the Free build line unchanged.

## Yours to touch
The files named above, `src/ui/lights/guide/**`, `src/ui/lights/{wanted,index}.ts`, `lights.css`,
`src/life/lights/work/shut*.ts`, `src/app/lights-ready.ts`, the hands answer in `src/empire/lights-api.ts`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). The Result of `12-no-workers.md` (its Asks are
this order) and of `09-the-logbook.md` (the logbook reads the guide's steps).

## Not in this order
Prices (the first Block at 38 s is fine). The carry rules. The almanac.

## Result   (the builder fills this in, then stops)

