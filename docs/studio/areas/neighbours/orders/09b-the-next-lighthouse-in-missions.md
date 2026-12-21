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

**Done.** From chapter 4 the Missions always carry one line for the chain's next lighthouse (`nextLighthouse()`), ashore
and at the helm, ticked when it is lit, and then the next one comes.

What the line says (`src/ui/lights/guide/next-light.ts`, lines in `next-light.lines.ts`, nine languages):

| Case | Line | Under it (helm) / tapped (ashore) |
|---|---|---|
| found (its tower seen: `finds().seen`) | "Relight Wreckers' Rock: 1,200 gold" (ashore "Relight Wreckers' Rock" + the row's coin "1,200") | what stands in the way, else "Sail to it and press E." |
| a fort (number 6 where the Red Sails hold it) | "Take The Red Fort" | "Their fort holds it: sink their longships." |
| the Great one, not yet seen (its ten beams meet on it) | "Find The Great Lighthouse" | "Marked on the map: sail toward it." |
| not found, not marked | "Find the next lighthouse" (no name, no pointer) | "Sail out: its dark tower shows over the mist." |

What stands in the way, from the chain's `relightBlock`: guarded at 4 "Their ship guards it: beat it first.", at 9 "Capped in
stone: only a power from above breaks it.", elsewhere "It is guarded: beat its guard first."; a fort as above; the Great
one asleep "It lights only when every other light on the chart burns."; short "Needs 200 more gold.". After all ten:
the Great Lighthouse's line; with it lit, none. The Mole Light's line steps aside while the town step already lists
"Relight The Mole Light: <town> joins you", so one light is never listed twice.

- Ashore: a story stop (`todo.ts lightStops`), always the last line of the first fold (the rest fold above it, the
  town/show/fight rules unchanged). A tap is the guide's new `light` step: its note, the hand on the tower, else the boat.
  Ticked as it leaves: `todoDone` reads `next-light-<n>` as lit-or-not (`Facts.lit`).
- At the helm: the guide hands the line to the logbook's hook (`addTodos`), so the helm's Missions list it with its hint;
  `TodoLine.keep` holds it in the helm's three, `TodoLine.isDone` strikes it through as it leaves when lit.
- Neighbours 09's Asks: `hail-join-chain.test.ts` is in `FULL_ONLY`; at the helm a town's line sorts first when she lies
  within 12 columns of her ring (a nearer shoal's "Fish here" no longer goes above it).

Prepared scene `?empire=new&ready=next-light-mission` (Wreckers' Rock's set-up: chapter 4, 1 to 3 lit, 2,000 gold, 20
columns off number 4, the helm taken). Pictures (built game, 1440 × 900, seed 7) in `.context/nb09b/` of this worktree:
`s7-1-helm-missions.png` (helm Missions: "Relight Wreckers' Rock: 1,200 gold" / "Their ship guards it: beat it first.",
then "Hail Haverstock", "Buy a fishing net"; the tower and their sloop in view), `s7-2-ashore-missions.png` (ashore the
last line "Relight Wreckers' Rock" with its coin), `s7-3-ashore-tapped.png` (tapped: the note says the guard, the hand on
her boat as the tower is off screen). They read cleanly at the usual zoom.

Tests run (all pass): `src/ui/lights/guide/next-light.test.ts` (the line at chapter 4 and none before; ticks and moves on
when lit, ashore and the helm's `isDone`; guard hint then the gold hint; never named unknown under the mist; the Great
Lighthouse after ten, "Find" while unseen, none when lit; an old save without the chain bag; a broken empire none), the
rest of `src/ui/lights/guide/`, `src/i18n/content.test.ts`; `src/life/lights/lighthouses/next-light-mission.scene.test.ts`
(opens the scene as the shell does, seed 7; ~32 s, so put in `FULL_ONLY`). `tsc --noEmit` and eslint on every changed
file clean. Free digest still `78d81893…`. `perf:edit` not run: nothing on the edit path (a few lookups when the guide
reads its facts, and once a frame at the helm). Saves: nothing new is saved.

Traps: from chapter 4 the helm's Missions card now always shows at the helm (it carries the lighthouse line). "Found"
is the finds' `seen` (a tower seen above the mist counts, ../lighthouses/far.show.ts); a fort is never a find, so it is
named from the start (the map rings it anyway). The ashore tap points at the boat whenever the tower is off screen,
which is nearly always ashore.

Touched outside "Yours": `src/life/lights/fighting/helm-missions/helm-missions.show.ts` (the tick through `isDone`, the
kept row, the town first at her pier: the order's own Ask lives in its sort); a new scene file and its test in
`src/life/lights/lighthouses/` (a scene must live under `src/life/lights/**`).

Asks:
- Slice (logbook): ashore a row has no hint line under it, so what guards the lighthouse is only said when the line is
  tapped; a `hint` under the first-fold rows (as at the helm) would show it without a tap.
- Fighting: the helm's Missions sort `Infinity - Infinity` (two rows with no place) gives NaN to the sort; harmless now.
