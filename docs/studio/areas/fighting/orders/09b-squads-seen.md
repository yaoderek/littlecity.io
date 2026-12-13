# 09b slots: squads, landed and marched, seen            (core)
Model: Fable   Branch: studio/fighting/09b-squads-seen   From: lights/main with 06b and 09a merged
Starts: when 06b and 09a have merged. Browser: yes (one of the studio's two).

## What the player gets
She taps her barracks and sees what she can train and what it costs. Her squads go over the cog's side onto
the beach under their banners, march where she clicks, and fight at the gate where she can count who is
standing on each side. When the gate goes down a line on paper says so.

## Done when
- **The barracks**: a tap on it shows one shared pill a kind, "Spears · 2,000 gold", "Ladders · 1,200
  gold", "Archers · 1,500 gold", pale when she cannot pay; the old wordless pin is gone. A squad training
  is seen drilling in the yard; ready, it stands under its banner.
- **A `<name>.show.ts`** beside `spears`, `ladders` and `archers`: told apart at a glance from above (long
  spears and shields; two ladders carried; bows, no shields), each under its own banner. The men standing
  are the count: no number, no bar.
- **`ground.show.ts`**: landing (over the side, 4 s a squad); marching by ground and bridges, never through
  water or a wall; a click on a squad picks it and a click on ground or a garrison orders it, with 06b's
  ring, flag and words ("March here", "Storm the gate"); the gate shaking and falling; ladders against the
  wall; the fallen sitting down and being helped to the boats; the garrison's men in their own colours.
- **Words** on the shared paper card, once each: "The gate is down.", "They fall back to the boats.", "The
  fort is yours."
- **The old landing is deleted**: `src/life/lights/battle/landing.ts`, `expedition.ts`, the placeholder
  keep, and scenes `landing`, `assault` and `relight` in `src/app/lights-ready.ts` (lines only). What is
  left in `src/life/lights/battle/` is listed in the Result for the director.
- **Pictures** (1440 × 900, 1x) in `.context/09b/`: `barracks`: the three pills; a squad drilling.
  `squads-fort`: the landing; the three kinds side by side on the beach; the gate fight with both sides
  countable; ladders on the wall; "The fort is yours." `squads-bridge`: the squads on the bridge; the fight
  at the open back. Play `squads-fort` twice by orders alone and say how each went and how long. Look at
  each picture before you list it.
- `holdRaids('fight', …)` from a landing to its end.
- Targeted tests pass (`src/life/lights/fighting`, `src/life/lights/pieces`, `src/app` scenes), typecheck
  and eslint clean on your files, the Free build line unchanged.

## Yours to touch
New: the `.show.ts` files of `squads/`. `src/life/lights/pieces/barracks.system.ts` and `barracks.ts`.
Deleted: as listed above.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. Orders 06b's and 09a's Results.

## Not in this order
New kinds. A fort of any nation (Lighthouses, Neighbours). The Great Lighthouse's fight.

## Result   (the builder fills this in, then stops)

## Director's notes (2026-12-13, before the start)
- 09a has merged (`9e85d054`): read its Result and my notes under it first. Yours besides the drawing:
  the calls `ground.blast`, `ground.gunHit`, `ground.way(fn)`, and retiring the old `barracks` scene in
  `src/app` for `squads-barracks`. Scenes: `squads-fort`, `squads-bridge` (no real bridge yet: Lighthouse
  7 lays it), `squads-barracks`. Third person throughout; orders given from above as ships' are (06a).
