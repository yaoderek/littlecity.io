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
1. `src/empire/jobs/types.ts` still lists `'flagship'` in `JobId`, and a comment there and in `jobs/index.ts` points at
   the deleted `./flagship.ts`. Not my file: the jobs owner can drop them.
2. The old fight's expedition API in `src/empire/lights/fighting/rules.ts` (`sendFleet`, `battleBegun`, `battleOver`,
   `landing`, `fortTaken`, `fortLost`) and `Empire.sendFleet` in `src/empire/lights-api.ts` now have no caller in the
   game. sim.ts and the rules' own tests still use them. The rules' owner can retire them; `old-fight.rules.ts`
   (below) is what keeps old saves safe once they go.
3. New file outside the list: `src/life/lights/fighting/fleet/old-fight.rules.ts`, a content rule that ends an old
   save's expedition on load (`ctx.endExpedition()`, `ctx.restaff()`). It was the only way to make old saves load
   with her ships at home without editing the fleet's rules. Its test is `old-fight.test.ts` beside it.
4. Lighthouses: `red-fort.show.ts` keeps the tag "The Red Sails hold it: sink their longships, then storm the gate"
   over the beacon while the fort is not beaten, even once the harbour is open and their five are sunk (seen in
   `squads-fort.png`). Once open it might read as the storm line instead.
5. Sea or Lighthouses: at the real Red Fort, in the chapter-6 `fleet` base, her lamp is under a quarter (only her
   home lights are lit), so squads-fort opens with "The water is too rough beyond your light. Turn back." It is a
   warning only; she is inside her reach and does not founder. The Red Fort's own scenes start from the same base.
   Either those scenes should light the way (a relit lighthouse on the route), or the note should hold off while her
   squads have a fort to storm.
6. The Done-when grep `lights/battle` also matches `@/parts/lights/battle` (the meshes folder, used by duel, longship,
   hulk, gun, fleet.show and figure). That folder is not the old fight and stays. With `life/lights/battle\|\.\./battle/`
   the grep prints nothing.
7. Beyond the import lines: `fleet.show.ts` line 4's comment now names `./afloat.ts` (the grep needed it), and
   `src/life/lights/nations/show.ts`'s comment on `setBattleShips` no longer names the deleted folder (the Red
   Fort's show still uses that seam). `setGarrisonAshore` there now has no caller.

## Result   (the builder fills this in, then stops)
Done, on `studio/fighting/06d-the-old-fight-deleted`:
- `src/life/lights/battle/` is deleted. `afloat.ts` is now `fighting/fleet/afloat.ts` (`fleetPose`, `FleetPose`,
  `useFleetPoses`; the old fight's own poses dropped). `figure.ts` (`Trooper`) is now `fighting/squads/figure.ts`.
  `fleet.system.ts` and `fleet.show.ts` changed their import lines only (aliased so their bodies stay as they were).
- `src/empire/jobs/flagship.ts` and its test are deleted: only the old fight's `battle/start.ts` used `flagshipJob`.
- `src/app/main.ts`: the `startBattle` import, the `battle` handle, its frame call and the debug `battle` getter are
  gone; nothing else changed.
- Scenes (`src/app/ready/battle.ts`, `src/app/lights-ready.ts`): `fleet` opens at the helm of her first boat 12
  columns off her own pier, her three cogs astern (`astern()`, `atTheHelm()`, as fleet-fort does it), and its line
  says so. Scene files built `from: 'fleet'` still get the plain base (cogs at the quay, no helm), and the stand-in
  fort is gone from that base, so every scene sees the real Red Sails' fort. `seafight` opens as `fleet-fort`,
  `landing` as `red-fort-landing`, and `relight` as `red-fort-won` (the old fight's relight moment is the Red Fort
  won). No scene id was removed.
- `squads-fort` is now at the real Red Fort: their five sunk and the harbour open (the Red Fort's bag, as
  red-fort-landing writes it), her boat on the open water nearest the beach E lands on (the fleet's beach nearest
  the gate), her two cogs astern, her boat fitted out, 16 men behind timber and the gate.
- Old saves: `fighting/fleet/old-fight.rules.ts` ends any expedition on load. Saves taken while sailing, in the sea
  fight or in the landing open with her ships idle at home and whole, the squads aboard again, nothing lost, and she
  is free to order the fleet. Broken expeditions never throw, and a save with none is unchanged. A save where the
  old fight beat the Red Sails stays beaten with the fort lit (the `save-red-sails-beaten.json` fixture). Tested in
  `old-fight.test.ts`, plus one old save through the shell in `battle.test.ts`.
- Lines: 33 keys removed from all eight locales: the old fight's 30 plus the three named dead keys. Each was grepped
  in `src` first; the only remaining matches were in comments. `lines.test.ts` passes.
- Debug panel: `src/ui/lights/debug.ts` had no row that drove only the old fight, so nothing was removed there.

Pictures (1440x900, built game, port 5358, opened and looked at), in `.context/fighting-06d/`:
`fleet.png` (at the helm by her pier, her cogs astern), `red-fort.png` (ready=red-fort-landing: one fort, one beacon,
her ships off the beach, "Their harbour is open: land your squads"), `squads-fort.png` (at the helm off the real
fort's beach, "E Land the squads" ring on the beach by the gate; see Asks 4 and 5 for its two notes).

Checks: typecheck clean. `grep -rn "life/lights/battle\|\.\./battle/" src` prints nothing. eslint is clean on every
changed file. Targeted tests pass: battle.test.ts, old-fight.test.ts, fighting/fleet (not fleet.sizing),
fighting/squads (not ground.sizing), fighting/raiders, foes, guns, defences/cannon, squad and troop,
lighthouses/red-fort, empire/jobs, shared/content.test.ts, tools/translate/lines.test.ts. Every-scene seeds 7, 1, 12
and 23 all pass. The Free digest is unchanged (78d81893f0ac28b8e2fbbaa8dc179c134e945fb1) after the delete, after the
locale change and at the end. Not run: the two sizing simulations (over four minutes together; nothing they import
changed).

Traps: the fleet base is shared by nine scene files, so only the stand-alone `fleet` scene opens at the helm
(`battleScene(..., alone)`). The land act aims at `fleet.beach(gate)`, not `nation.landing`, and LAND_REACH is 16.

## After the merge (director, 2026-12-14)
Merged as `a889f667`. Free line unchanged, typecheck and lint clean, 240 targeted tests pass, the translation test
passes again. Seen: one fort and one beacon in `red-fort.png`. Its pictures are at night (the real clock): the Red
Fort scenes open by day in 08b, which also takes the fort's stale tag and squads-fort's "too rough". The leftover
`'flagship'` job id, the expedition calls and `setGarrisonAshore` are a small cleanup card.
