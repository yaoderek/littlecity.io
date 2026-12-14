# 19g no pier short of its berth            (fix, rules with a headless check)
Model: Opus   Branch: studio/sea/19g-no-pier-short-of-its-berth   From: lights/main at bd711a2b or later
Starts: now. Browser: no. About 60 turns: stop at 80 whatever is left, with the Result written.

## Why
19f (read its Result) made every lane arrive from any pier `pier-run.ts` allows, but where no clear turning
spot lies at her pier, a lane now ends at its nearest clear sample, up to 6 columns short (seen in seed 12's
narrow channels). A ship that stops six columns from the pier she sails to reads as broken.

## What the player gets
The marked pier squares are only ever where her ships come right in to the pier; a ship never stops short.

## Done when
A commit after each line.
1. **Measure.** In `any-pier.test.ts` (19f), for every allowed run on seeds 7 and 12, how far each lane's end
   lies from its berth; list in the Result the runs whose worst is over one column.
2. **Refuse them.** `pier-run.ts` refuses a run where any lane would end more than one column short of its
   berth (the same `layRound` call the test makes; no second search). `any-pier.test.ts` asserts every allowed
   run ends within one column. If that leaves a seed with no run, say so and stop.
3. The scenes' piers (`herPier`) follow `pier-run.ts`; `solid-check.test.ts` passes whole (floors only raised),
   every-scene seed 7 parts 2 to 4 and seed 12 pass (one part at a time). Targeted tests (`src/life/lights/sea`,
   `src/empire/voyage`, `src/ui/lights/guide`), typecheck, eslint on your files, the Free build line unchanged.

## Yours to touch
`src/life/lights/sea/pier-run.ts` and its test, `src/life/lights/sea/any-pier.test.ts`,
`src/life/lights/sea/solid-check.test.ts` (floors up only). Not `src/empire/voyage/**`.

## Read
`docs/studio/HOW-TO-WORK.md`. The Results of `19f-lanes-from-any-pier.md` and `16c-her-pier-in-sight.md`.

## Result   (the builder fills this in, then stops)
