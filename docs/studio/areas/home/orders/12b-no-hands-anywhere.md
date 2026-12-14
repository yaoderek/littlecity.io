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

Built on `studio/home/12b-no-hands-anywhere` from `79cd40d0`. No browser, as ordered: nothing was looked at, and
no picture was taken (nothing new is drawn; things only stop being drawn).

**1. The guide's shut step: done** (`d170ff65`). The `shut` step and its `'shut'` world target are gone from
`guide/steps.ts`, and the `shut` fact and `case 'shut'` from `guide/index.ts`. The shut cases are gone from
`chain.test.ts` and `steps.test.ts`; `chain.test.ts` now checks that no step has the id `shut`. `'shut'` is out of
`PAST_STALL` (`first-sale.scene.ts`). Its line, "A building with nobody to work it is shut. Build a home beside
it.", was said through `t()`. Its translations stay in `src/i18n/locales/*.json`, never read now (Ask 1).

**2. The "nobody to work it" answers: done** (`9def7302`).
- `guide/answer.ts`: the `hands` case is gone, and `tapped(a, onBar)` lost its `town` argument (only `hands` used it).
- `guide/index.ts`: the `ahead` count and `findAnswer`'s hands branch are gone.
- `steps.ts`: `Asked` is `{ kind: 'nearer', piece }` only. `askedText` and `askedPoint` say and point the nearer
  answer only.
- Four keys are out of `guide/chain.lines.ts` in all nine languages (36 lines): `firstchain.answer-home`, `-homes`,
  `-boat`, and also `-near` ("{piece}: nobody lives near enough. Set a home beside it."). That fourth one was the
  same hands answer's `near` case and was never said otherwise.
- `src/empire/lights-api.ts`: the `hands` variant of `WishAnswer` is gone, with its doc.
- So that the typecheck holds, two tests outside my list changed by one line each:
  - `src/life/lights/home/scenes/wish-answer.test.ts`: a far wish is answered `nearer`; grain always by a wheat
    field.
  - `src/empire/lights/home/loaf-under-fifteen.test.ts`: its trace printer has no hands case.

**3. The lettering: done** (`9881d928`).
- `src/ui/lights/wanted.ts`: `createWantedWords` and `WANTED_FROM_PX` are gone. `ui/lights/index.ts` no longer
  makes the lettering, frames it or disposes of it.
- `lights.css`: `.lc-wanted-tag` is gone. `.lc-wanted` itself stays: it is the layer the wishes are drawn in
  (`createWishes` uses `lc-wanted lc-wishes`).
- `shut.system.ts` is now 48 lines. Gone: the reading of producers, the looks, the boards, the shutters, the
  stall's sheet, the still mill, the arriving worker, `HANDS_WANTED`, `wantedOn` and `shutOn`. It still hands the
  crowd `setShutHooks` in Empire: `plan` vetoes only the carried legs (`planShut` with no vetoes, `CARRIED_LEGS`),
  and `job` vetoes nothing. It never calls `setMillsStill`, so no mill is still. `shutNow` stays, always empty,
  because `mood.system.ts` (not mine) imports it.
- `shut.ts` lost `boardSpot`, `shutPlaces`, `jobShut` and the board field. Still there: `isShut`, `anchorOf`,
  `placeCells`, `outOf`, `vetoesOf`, `planShut`, `CARRIED_LEGS`, `WORK_CHAINS`.
- `shut.test.ts` is rewritten for what is left: the carried legs are vetoed and nothing else is; in Empire
  nothing is drawn, no mill is still and no job is vetoed; Free build has no seam.
- **What still reads `isShut`:** `shut.ts` itself, nowhere else in the game. In tests: `shut.test.ts`,
  `src/empire/lights/home/staffing.test.ts` and `src/app/ready/pieces.test.ts`, each saying no place is shut.

**4. The scenes: done** (`9db8be0c`, `558d0a25`). The `town` scene's `sees` is now "Early morning in a town of two
dozen: a market about to open, ripe bubbles, every place at work, a settlers' sail coming, a tree and a fish
from teaching." `chooseLast` and its dry run are deleted; the last house is the first `last` lot
(`last-orchard`), which is what it always picked since Home 12.
- Trap: I first deleted the two spare lots too. `ready=first-sale` and `first-block.test.ts` then failed on
  seed 12, because every lot of `TOWN` counts when the scene's site is chosen (`score`, line 225). The two lots
  are back, with a comment saying why, and the scene opens where it did.

**5. The sweep: done** (`56433b35`).
- One more player line found and removed: the gold card's "{name}: no one to work it" row (`cards.ts`). It came
  with `goldRows`' `idle` count (`words.ts`, `words.test.ts`) and `.lc-gold-idle` (`lights.css`). `goldRows` now
  lists only places at work.
- The `trader` scene's `sees` (`lights-ready.ts`) said "a staffed producer"; it now says "a producer at work".
- Stale comments in `wanted.ts` and `steps.ts` are fixed.
- **What the grep still finds, and why each may stay:**
  - In `src/ui/lights`:
    - `finds.ts`: "hut" and `isHut` match "shut" inside the word.
    - `logbook.ts:66`: "while the sheet was shut", meaning the logbook closed.
    - `words.ts` and `guide/index.ts`: the code reads `p.staffed`, always true now; the player never reads it.
    - `wanted.ts:2`: the header comment saying the lettering is gone.
    - The tests: the `staffed` field of fakes, and `chain.test.ts`'s check that no step is `shut`.
  - In `src/app/lights-ready.ts`: nothing.
  - In `src/empire/lights`: 119 lines in 23 files, all rules code (`staffed`, `worker`, `staff.ts`, `lend.ts`,
    comments) and the README. The rules are pure and say no line to the player, and they are not mine to touch.
  - `*.lines.ts` under `src/ui/lights` and `src/life/lights`: no English line speaks of workers, staff or a
    shut place. `hands.lines.ts` ("Fell this tree", "Tap the log over a tree: someone will fell it…") is the
    tap-to-fell job and does not name a worker. Its key name is not read by the player. The `ready=hands` scene
    ("Hands, seen") is that same job; order 10's timber icon is where that word goes.

**6. Checks: done.** Old saves load; nothing new is kept, and no saved field was touched. All of these ran through
`tools/turn.sh heavy`:
- Targeted tests (unit project) passed, 50 files and 390 tests: `src/ui/lights`, `src/app/lights-ready.test.ts`,
  `src/life/lights/work`, `src/empire/lights/home`, `src/life/lights/home/scenes`, `src/app/ready/pieces.test.ts`
  and `src/app/ready/town.test.ts`.
- `tsc --noEmit` is clean.
- eslint on every changed `.ts` file is clean.
- The Free build line `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
  `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

**Asks:**
1. `src/i18n/locales/*.json` (not mine): two lines are no longer said, "A building with nobody to work it is
   shut. Build a home beside it." and "Hands wanted". Their keys can go in all nine languages.
2. `src/parts/lights/work.ts`: `wantedBoardMesh`, `stallCoverMesh` and `WANTED` are no longer drawn by anything,
   and `src/parts/empire/art.ts:153` has the board's art.
   - `src/life/lights/work/hooks.ts`: `setMillsStill` is never called now. `millStill` (read by
     `sails.behaviour.ts`) is always false, and the `shut` seam's header still speaks of shut places.
   - `mood.system.ts` still asks `shutNow`, which is always empty.
   - The "Hands wanted" comments in `crowd.ts`, `board.ts`, `sails.behaviour.ts`, `yards.system.ts` and
     `src/style/empire.ts`.
   - All of the above can be tidied by whoever owns them. Free build files (`crowd.ts`, `board.ts`, sails) need
     care with the digest.
3. The rules (`src/empire/lights/home/staff.ts`, `rules.ts`, `answer.ts`) still keep `staffed` and `worker` and
   comments about staffing. Players never read them; a Rules card could rename or simplify them.

## Director's notes (after the merge, 2026-12-13)
Merged at b36d1982. The Asks: the two unused locale lines stay (unread, harmless); the dead board meshes,
`setMillsStill` and the rules' `staffed` become one fix card (a Rules tidy, after the cores; Free build's
files only with the digest checked).
