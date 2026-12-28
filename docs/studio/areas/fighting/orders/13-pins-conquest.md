# 13 Red pins on the guns that fire at her, and "conquered" when she wins      (core, Derek's note)
Model: Opus   Branch: studio/fighting/13-pins-conquest   From: lights/main at bf7d0baa or later
Browser: yes, port 5392, one short run at 1440 × 900. Platform 14 works in `src/render` and the stream beside it:
keep out of those. About 120 turns.

## Direction (Derek, 2026-12-15, his words)
"I like the idea of cannons, they make the combat experience a little bit better. When you go to a fight, the firing
cannons should be highlighted with a red pin, and then when you win it should say defeated, like you conquer this
territory."

## What the player gets
- **Pins.** Near a guarded place (a guarded wonder's waters, or the Red Fort's home water while its longships are
  afloat), every gun of it that stands has a small red map pin over it, in screen space, the size of the helm's own
  marks, no text. When a gun fires, its pin pulses once. When a gun is lost, its pin goes. A gun off the screen has a
  small red pointer at the screen's edge, pointing the way to it.
- **Conquered.** The moment the last gun of a guarded wonder falls, or the Red Sails are beaten, a title at the top
  says "<the place's name> conquered" with three rising strokes of the ship's bell, and its pins are gone. On the
  world map (M) the territory is hers: a warm gold wash over its region, with a pencilled rim. It is kept in the save;
  an old save loads with no conquests, and a wonder whose guns were all already down counts as conquered, quietly.

## Done when
1. Pins and pointers drawn at the helm, from pure picking (tested): pins for standing guns, gone when lost.
2. `conquest` content rules: a bag `{ won }`, fresh conquests (said) told from old ones (quiet), tested: fires once,
   kept over a reload, an old save loads.
3. The title, the bell, and the wash on the map, in all nine languages.
4. Pictures in `.context/fighting-13/`: the Colossus's guns at the helm with pins, a gun firing, the conquered title,
   the map with the conquered territory.
5. The Free digest unchanged, eslint on the changed files, typecheck.

## Yours to touch
`src/life/lights/fighting/pins/` and `src/life/lights/fighting/conquest/` (new), and in
`src/life/lights/fighting/wonder-guns/` a small export of how many guns of a wonder were found, and a scene.

## Read
`wonder-guns/wonder-guns.rules.ts`, `lighthouses/red-fort/red-fort.rules.ts`, `duel/duel.rules.ts` (its balls),
`sea/fight-view.ts` (`edgeOf`), `sea/start.ts` (the edge mark, the wonder's waters), `lighthouses/chain.ts`
(`nameOf`), `empire/jobs/helm.ts` (`announce`).

## Not in this order
The map's own marks (src/render, the stream: Platform 14's), any shared file (main.ts, lights.ts, empire.ts,
state.ts, tuning.ts, i18n).

## Result

Done, on `studio/fighting/13-pins-conquest` (915b7841, 075858e9). Seen in the built game (vite build, preview on 5392, `tools/turn.sh gpu`).

- **Pins** (`src/life/lights/fighting/pins/`). A small red map pin (18×25, foe red with the helm's ink and a paper dot, no text) sits over every standing gun of a guarded place she is near, at the helm only and never over the map. The near zone is the wonder's half-width plus 40 columns, and for the Red Fort its home water plus 40, where its longships are pinned until it is beaten.
  - A pin drops in once, the first time it is on the screen.
  - It pulses once when its gun fires a new duel ball, with a thin ring going out.
  - When its gun is lost, it fades and drops away.
  - A gun off the screen gets a small red pointer at the edge. Pointers at one place merge, and none stands on Sea's own edge mark.
  - Nothing loops.
- **Conquered** (`src/life/lights/fighting/conquest/`). A rule, `conquest`, keeps `state.content.conquest.won`.
  - A wonder is won when its guns were found and none stands, or its light is lit. Only a fall seen in this session is fresh, so it is said.
  - A fort is won when its nation is beaten. One beaten at load is quiet.
  - The show says "<name> conquered" at the top, through the helm's announce, or the sea's line when off the helm, and rings three rising bell strokes.
  - On the map (M) each conquered place gets a pale gold wash, hatched in deep gold, inside a gold rim and a pencil ring with a hand-drawn wobble.
  - Old saves: a missing or broken bag reads as `[]`, and a wonder whose guns are already all down counts as won, quietly.
- **Lines.** `conquest.title` is in all nine languages.
- `wonder-guns.rules.ts` gains `gunsFound(ctx, id)`.
- **Scene.** `?empire=new&ready=colossus-last-gun` is the Colossus's guns scene with every tower but the west one in rubble. One shot conquers it.

Pictures are in `.context/fighting-13/`:
- `pins.png`: the Colossus guns at the helm, pinned, with an edge pointer.
- `firing.png`: a gun firing, its pin pulsing with the ring.
- `last-gun.png`: the last gun, pinned.
- `conquered.png`: "The Colossus conquered" at the top, the pin gone.
- `map.png`: the map with the Colossus's waters hers.

Checks:
- `tsc --noEmit` passes.
- eslint passes on `fighting/pins`, `fighting/conquest` and `fighting/wonder-guns`.
- vitest passes:
  - conquest: 3. A fresh conquest is said once and persists over a reload. An old save with the guns down is won quietly. Junk bags read as `[]`. A nation beaten in play is fresh, and one beaten at load is quiet.
  - pins: 2. Pins appear over the cannons, there are none when far, and they go as each gun falls. Pointers merge.
  - wonder-guns: 2.
  - `app/ready/scene.test.ts`: 3.
- The Free digest is unchanged at `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

Traps:
- A pin's drop-in animation restarted while it was hidden, which left pins half faded. A hidden pin now uses `visibility`, and the drop-in class goes on once.
- M is captured at the helm. To see the map, leave the helm first.
- Some Colossus guns stand behind its legs, so their pins show over the stone. That is on purpose: the brief says every standing gun.

Asks:
- **Sea** (`helm.ts`): `announce(title, seconds)`, so a conquest can hold longer than 2.6 s.
- **Platform** (`src/render`): a native "hers" mark on the map. My wash is an overlay on the sea layer, and its rim crosses the map's own name label ("The Colossus").
- **Platform:** the "Drawing your town" loader sketch stays in the middle of the screen in the `colossus-guns` scenes.

(Look 09, 2026-12-27: the gold wash over what is won is gone from the map. Derek: "What the fuck is the yellow outline?")
