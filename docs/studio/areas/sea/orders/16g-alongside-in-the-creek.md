# 16g alongside in the creek            (fix card, by eye)
Model: Opus   Branch: studio/sea/16g-alongside-in-the-creek   From: lights/main at 3e8df40f or later
Starts: now. Browser: yes (one of two; Lighthouses 06b runs beside on 5341). About 60 turns: stop at 80.

## Why
16f made `ready=take-on` on seed 12 work by starting her where she can turn. A player does not start there: moored at
her own berth beside the creek pier, E gives "cannot" after 1.6 s; five columns up the creek she is held up turning.

## What the player gets
On seed 12 the boat comes alongside the creek pier from her berth beside it and from up the creek, the crates go on
her deck; nothing changes on seed 7 or for a pier in open water.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/sea-16g/`. A commit after each line.
1. **Look first** (ten turns at most): seed 12, `ready=take-on`, the boat put at her own berth beside the pier, E.
   `before-berth.png`; then five columns up the creek, E. `before-creek.png`. Say what `stepAlongside` answers.
2. **From her berth**: E brings her alongside (she may back out, turn in the wider water, and come in), the crates on
   deck. `berth-e.png`. A unit test that fails before the fix.
3. **From up the creek**: the same. `creek-e.png`.
4. Seed 7's take-on and `ready=join` still come alongside (`take-on-7.png`). Targeted tests (`src/life/lights/sea`,
   `src/empire/voyage`, every-scene seed 12 and seed 7, 1 to 6), typecheck, eslint on your files, the Free line.
   Old saves load; worlds already made stay the same (never re-take the world fingerprint tests).

## Yours to touch
`src/empire/voyage/**` (the come-alongside path and `stepAlongside`), `src/life/lights/sea/**`, their tests.

## Read
`docs/studio/HOW-TO-WORK.md`. The Results of `16e-the-creek-and-the-map.md` and `16f-take-on-at-the-boat-pier.md`
(the Traps: 16e's blame on the light was wrong), `21-alongside-any-pier.md` (Result).

## Not in this order
The map. The seed 7 give behind rock pillars. Fleet orders.

## Result   (the builder fills this in, then stops)
