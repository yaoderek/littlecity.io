# 05g mended after a lost fight            (fix card, by eye; first in line)
Model: Opus   Branch: studio/fighting/05g-mended-after-a-lost-fight   From: lights/main with Sea 11 merged
Starts: now. Browser: yes (one of two; Platform 09b measures beside on 5341). About 50 turns: stop at 70.

## Why
Sea 11 played `ready=duel-lost` three times: crippled, she rowed to her berth, the player left the helm, and no
"Mend" pill ever showed in 9 s of looking. If that is the game and not the script, a player who loses a fight can
never mend her. Its script is `../wt-lights/.context/director/sea-11/lost.mjs`.

## What the player gets
Lose a fight, row home, and the Mend pill is there at her berth, plain, whatever the zoom; mended, her sail goes up.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/fighting-05g/`. A commit after each line.
1. **Look first**: drive `ready=duel-lost` as `lost.mjs` does; say why the pill does not show (the zoom gate in
   `railTag`, the helm still counted, her berth's distance, or something else). Then the same by hand: rowing home
   with W and A/D, Leave. `before.png`.
2. **The pill shows** at her berth after a lost fight, at the zoom the game leaves you at and the usual one.
   `pill.png`. A unit test that fails before the fix if the cause is in rules or state.
3. **Mended**: clicked, the holes go, the sail set again (Sea 11's `rig.ts`). `mended.png`.
4. Targeted tests (`src/life/lights/fighting`, `src/life/lights/sea`), typecheck, eslint on your files, the Free line.

## Yours to touch
`src/life/lights/fighting/**`, the mend pill's placing (`railTag` and its caller), `src/life/lights/sea/**` only for
the cause the pictures prove, named in the Result.

## Read
`docs/studio/HOW-TO-WORK.md`. Sea 11's Result (`docs/studio/areas/sea/orders/11-her-sail-in-a-fight.md`), Fighting
05d's Result.

## Result   (the builder fills this in, then stops)

**Done.**
1. *Looked first.* `ready=duel-lost`, driven by `.context/fighting-05g/lost.mjs` (Sea 11's drive, with every gate
   logged): she is crippled, rowed home with W and A/D to 2.1 columns from her berth, then Leave. That is the same
   by hand: the script presses W, A and D and clicks Leave, with no shortcut. After Leave the helm is gone
   (`helm` false), there is no job and no eye, and the zoom is 2.4 (the `railTag` gate is 0.53). So it is not the
   zoom gate and not the helm. **The cause is her berth's distance.** `takeHelm(false)` sets a mooring to her berth,
   but Sea 19's "eased in, never through" rule (`src/empire/voyage/voyage.ts` around 1157:
   `if (deep(to) > …) mooring = null`) drops it within a step or two, because the straight line to the berth cuts
   the pier's corner. She is left still, against the pier, 1.05 to 1.10 columns off her berth, in every run
   (Sea 11 saw 1.05 too). `offPier`'s `PIER.reach` of 0.5 called that 'away', so `unmended` was 'away' and the pill
   never showed.
2. *The pill shows.* The mending now has its own reach, in my files: `DUEL.home = 3` (about the first boat's length,
   3.1). In `duel.rules.ts`, `offHome` keeps `offPier`'s answer, but takes a ship lying still with the helm left
   within `DUEL.home` of her berth as at her pier. The gun's fitting is unchanged. A new test fails before the fix:
   `lies(1.1)`, `lies(-2.9)` and 1.5 to the side give null. The old "a column off is away" case is now 4 off, plus
   moving at 1.1. In the built game the pill "Mend her · 2 blocks" shows at the zoom Leave leaves (2.4) and after Esc
   "reset view" (1.8), seaward of her, over the water.
3. *Mended.* The pill is clicked with a real mouse click: hits go to 0 and 2 blocks are taken. She is taken to sea
   with W and sails out at 2.6 (full pace), her sail set whole, with no reef and no holes.
4. Tests, typecheck, eslint and the Free line all pass (below).

**Not done.** Nothing on the list. She still lies 1.1 columns off her berth, not on it (that is Sea's, see Asks).

**Pictures** (`.context/fighting-05g/`, built game, 1440 × 900, each opened):
- `before.png`: before the fix, she lies against the west end of the home pier, with the helm bubble over her and no Mend pill.
- `pill.png`: the same place after the fix, at zoom 2.4, with "Mend her · 2 blocks" off her seaward rail.
- `pill-usual.png`: after Esc, zoom 1.8, the town in view, with the pill still beside her at the pier.
- `mended.png`: at the helm after the mending, under way, with the sail set whole and the red band showing.

Scripts: `shoot.mjs` (port 5342), `lib.mjs`, `lost.mjs`
(`SHOT=pill MEND=1 tools/turn.sh gpu node .context/fighting-05g/shoot.mjs duel-lost .context/fighting-05g/lost.mjs`).

**Tests run.**
- `tools/turn.sh heavy npx vitest run --project unit src/life/lights/fighting src/life/lights/sea`: 69 files and 423 tests pass. The new case was seen failing first ('away').
- `tools/turn.sh heavy npx tsc --noEmit`: clean.
- eslint on `duel.rules.ts` and `duel.test.ts`: clean.
- Free line: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, the same as before.

**Traps.**
- `vite preview` must be restarted after a rebuild, or it serves the old hashed files.
- Playwright's `mouse.wheel` takes `(dx, dy)`, not an object.
- "The usual zoom" is the Esc reset view: 1.8 here.
- After Leave the `sea-keys` pill ("W/S sail · A/D steer…") is still in the page with an `offsetParent`, but it does
  not show in the pictures (it sits under the toolbar). It was not looked into.

**Asks.**
- *Sea:* bring her in round the pier's corner onto her berth (`voyage.ts` mooring step, Sea 19's never-through rule
  drops the mooring outright), so she lies on her berth after Leave and not 1.1 off it. Then `DUEL.home` could
  shrink back.
- *Fighting lead:* the gun's fitting (`PIER.reach` 0.5, `src/empire/lights/fighting/pier.ts`) has the same trap. A
  first boat left at the pier's corner cannot be fitted with a gun either. Widen it the same way, or fix it through the Sea ask.

## After the merge (director, 2026-12-14)
Merged. The Free line unchanged, typecheck and eslint clean; fighting, sea and empire/lights: 69 files, 423 passed.
Seen on the preview: `pill-usual.png` ("Mend her · 2 blocks" at her pier) and `mended.png` (full sail after the mend).
The Ask ruled on the trunk: the home rule moved to `src/empire/lights/fighting/pier.ts` (`PIER.home`, `offHome`), and
the gun fit uses it too, so a gun is fitted wherever she can be mended (still, helm left, within 3 columns).
`gun.test.ts` and `bow-chaser.test.ts` changed to match; 92 files, 636 passed.
