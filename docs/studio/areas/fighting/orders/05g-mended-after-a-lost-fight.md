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
