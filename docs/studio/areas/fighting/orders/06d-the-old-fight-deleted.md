# 06d The old fight deleted: one way to fight the Red Sails      (core, cleanup)
Model: Opus   Branch: studio/fighting/06d-the-old-fight-deleted   From: lights/main after Fighting 11 is merged
Starts: now. Browser: yes, one, port 5358. Fighting 12 (beaten, she sinks) runs beside on 5357 and owns
`fighting/duel/`, the fleet's beaten ships, `fighting/foes/longship*` and where `sea/` cripples or mends her. About
90 turns: stop at 110.

## Why
The Red Sails are fought now the new way: her ships follow her (Fighting 11), the Red Fort is number 6 in the chain
(Lighthouses 08), the squads storm its gate. The old fight (`src/life/lights/battle/`, about 3,900 lines: "Send the
fleet", the expedition, its own stand-in fort drawn east of the real one with a second beacon) still runs beside
it. Two ways to beat the same foe, and a second fort on the map. It goes.

## The design (the director's, decided)
- **Delete `src/life/lights/battle/`.** What the new fight still draws moves, renamed to say what it is:
  `afloat.ts` (`useFleetPoses`, `battlePose`, `BattlePose`) into `src/life/lights/fighting/fleet/afloat.ts`
  (call them `fleetPose`, `FleetPose`); `figure.ts` (`Trooper`) into `src/life/lights/fighting/squads/figure.ts`.
  Anything else something outside `battle/` still needs, move the same way and say what under Result. Nothing else
  survives: `fight.ts`, `start.ts`, `show.ts`, `expedition.ts`, `passage.ts`, `landing.ts`, `home.ts`, `horn.ts`,
  `fort.ts` (the stand-in fort), `battle.system.ts`, `dev.ts`, `tuning.ts` and their tests.
- **The stand-in fort goes.** `squads-fort` opens at the real Red Fort (`lighthouses/red-fort/`, read its exports,
  do not edit that folder). No second palisade or beacon east of the fort, in any scene.
- **`src/empire/jobs/flagship.ts`.** It takes `SeaFight` and `bearing` from `battle/fight.ts`. Find what still calls
  the flagship job. If only the old fight: delete the job and its test. If the duel or the helm uses it: keep that
  part, with `bearing` moved next to it. Say which.
- **`src/app/main.ts`**: `startBattle`, `battleHandle` and their wiring go. Nothing else in main.ts changes.
- **The ready scenes in `src/app/ready/battle.ts`** (old links must still open something right):
  - `fleet` opens at the helm with her ships astern at her own pier, as `fleet-fort` does it (`astern()` and
    `atTheHelm()` in `fighting/fleet/scenes.ts`; Fighting 11's Ask). Its `sees` line says so.
  - `seafight` opens as `fleet-fort` does. `landing` opens as `red-fort-landing`. `relight`: if it is the old
    fight's relight, it opens as `red-fort-won`; if anything else uses it, leave it and say so.
  - `battle.test.ts` changes to match; no scene id is removed.
- **Old saves.** A save taken mid-expedition, mid-sea-fight or mid-landing loads with her ships at home, whole, and
  the fight forgotten, never throws. A save where the old fight beat the Red Sails keeps them beaten (Lighthouses 08
  already loads that lit; check it still does). Write a test with such a save from before this order (build it
  from the old fields, which you can read in git before your delete).
- **Lines.** English lines only the old fight used go, with their keys in all eight `src/i18n/locales/*.json`
  (`tools/translate/lines.test.ts` must pass: nothing missing, nothing extra). It fails today on three keys no code
  uses any more; delete those too: "Raiders! Tap the bubble over a cannon to man the gun yourself.", "Raiders! A
  Cannon by the shore sees them off." and "While you were away: {gold} gold came in". Before deleting a key, grep the whole
  `src/` for it: if the Free game uses it, it stays.
- **The debug panel**: rows that only drove the old fight go.

## Done when
Seen in the built game at 1440 × 900, every picture opened, in `.context/fighting-06d/`. A commit after each line.
1. The delete and the moves; typecheck clean; no import of `battle/` left (`grep -rn "lights/battle\|\.\./battle/" src`
   prints nothing).
2. The scenes and old saves as above, with their tests.
3. Pictures: `fleet.png` (`ready=fleet` at the helm, her ships astern), `red-fort.png` (`ready=red-fort-landing`: one
   fort, one beacon), `squads-fort.png`.
4. Checks: targeted tests (`fighting`, `src/app/ready/battle.test.ts`, `lighthouses/red-fort`, `empire/jobs`,
   `tools/translate/lines.test.ts`), eslint on your files, the whole every-scene by seed for 7, 1, 12 and 23
   (`src/app/ready/every-scene/seed-<s>-`, one seed per call), the Free line
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
`src/life/lights/battle/` (delete), the moved files' new homes, `src/app/main.ts` (the battle wiring only),
`src/app/ready/battle.ts` and its test, `src/app/lights-ready.ts` if it lists battle scenes,
`src/empire/jobs/flagship*`, `src/life/lights/ships/fleet.system.ts` and `fighting/fleet/fleet.show.ts` (imports
only), `fighting/squads/squads-fort.scene.ts`, the debug panel's battle rows, the locale keys above. Not
`fighting/duel/`, not the fleet's rules, not `lighthouses/`.

## Asks

## Result   (the builder fills this in, then stops)
