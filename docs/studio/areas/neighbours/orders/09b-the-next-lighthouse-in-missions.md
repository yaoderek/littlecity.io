# Neighbours 09b The Missions always name the next lighthouse      (fix, small)
Branch: `w/nb09b` in worktree `/Users/yaoderek/conductor/workspaces/littlecity/worcester/.context/wt-nb09b`.   Port 5440.
Model: Opus 5.5. About 80 turns. Commit after each unit, no attribution lines.

## Why
Neighbours 09 found that from chapter 4 on no Missions line names the next lighthouse, though "the standing objective
is always the next lighthouse" (Derek, 2026-12-13) and he wants "obvious connected quests" (2026-12-13).

## The job
- From chapter 4 on, the Missions always carry one line for the next lighthouse that can be relit (the chain in
  `src/life/lights/lighthouses/chain.ts`, prices in its tuning): "Relight <name>: <price> gold", with a hint under it
  saying what stands in the way in plain words if anything does (its guard: "Their ship guards it", a fort, a wall; or
  "Needs <n> more gold"). Tapping it points at the lighthouse (or the boat toward it if off screen), as Neighbours 09's
  town line does. Ticked when lit, then the next one comes. Shown at the helm too. When all ten are lit: the Great
  Lighthouse's line.
- It never names a lighthouse still under mist the player has not found unless the chain already marks it on the map;
  then "Find <name>" with the pointer toward it.
- Neighbours 09's Asks: move its slow hail/join chain test into the full-only list in `vitest.config.ts`; sort a town's
  line above "Fish here" when at her pier.
- Lines through t() in all nine languages, same change.

## Done when
Tests for: the line at chapter 4; ticks and moves on when lit; guard hint; Great Lighthouse line after ten; old saves.
Prepared scene `ready=next-light-mission`. One built-game picture in `.context/nb09b/`.

## Yours to touch
`src/ui/lights/guide/**`, `src/life/lights/todo.ts`, `src/life/lights/lighthouses/**` (read; a getter if needed),
`vitest.config.ts` (that one list only). Not the helm, voyage, fleet (Sea 35) nor map/chart files (World 16).

## Read
`docs/studio/HOW-TO-WORK.md`; `docs/studio/areas/neighbours/orders/09-missions-that-work.md` (its Result);
`src/life/lights/lighthouses/README.md`.

## Result   (fill in, then stop)
