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
