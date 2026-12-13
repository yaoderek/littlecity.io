# 02 lit water, the lamp and the wreck: the voyage's rules                      (core)
Model: Opus   Branch: studio/sea/02-lamp-rules   From: lights/main once platform 03 has merged
Starts: after platform 03 merges. Runs alone (03 to 08 all stand on it). No browser but one look at the end.

## What the player gets
The first boat is mended with gold and fitted out, then sails wherever light reaches and one lamp's length
into the dark; nothing takes the helm out of the player's hands. A ship that goes too far founders and is
not lost. Nothing of this is drawn yet (order 03 draws it): this order makes it true in the rules.

## Done when
Rules in `src/empire/lights/sea/` (and `src/empire/voyage/`), pure and tested, numbers in Sea's tuning file:
- **Lit water.** `LIT_WATER = 30`: sea within 30 columns of the home pier, of every lit lighthouse or relit
  beacon, or of an entry in a new saved list `seaLights` (`{ id, x, z, reach }`, empty now; the lightship
  and the bell buoy of order 08 add to it). `darkAt(x, z)`: columns from the nearest lit water, 0 inside it.
- **The lamp.** Reach by kind: first boat 45, skiff 45, cog 80, galleon 140, dinghy none (see below). The
  voyage carries `lamp` (1 in lit water, falling evenly to 0 at her reach), `heavy` (0 or 1: 1 past her
  reach, or inside a rough patch she does not ride) and `taking` (0 to 1 over the 8 columns past her reach).
  All three are functions of where she is, so turning back mends them at once. In a heavy sea her top speed
  is 60%. `roughPatches` is a list (`{ x, z, radius, adds }`, empty now) that order 07's squall fills: a
  patch adds its `adds` to the dark felt inside it. Cog and galleon ride a patch (85% speed, nothing added).
- **The old band is gone.** `SKIFF_BAND`, `ROUGH_FROM` and `roughTurn` no longer slow, turn or stop any
  boat, and the line "The sea is too rough out here: she turns back" is never raised. `voyage.rough` stays
  as a number (now equal to `heavy`) so the present drawing keeps working until 03. The world's edge stays.
- **Any ship at the helm.** `takeHelm` takes a ship's id as well as the first boat. Speed and turn: first
  boat 2.6 columns a second and 45° a second (as now), skiff 3.0 and 50, cog 2.2 and 36, galleon 1.9 and 28.
- **Mended with gold.** `repairBoat` costs 150 gold and no blocks. `fitOut('oil' | 'glass' | 'grapnel')`
  costs 60, 80, 80 gold, each bought once and kept in the save with the boat. Without oil she cannot cast
  off (reason `no-oil`). Without the grapnel a wreck's and the timber's salvage answer `no-grapnel`.
  `farSight(boat)`: 90 columns, 180 with the glass. Ships from a shipyard are launched with all three.
- **Old saves.** A save whose boat is already mended loads mended with all three pieces aboard. No save
  fails to load: a test loads a snapshot written by today's rules.
- **Foundering.** With `wrecks: true` (an option the shell passes; off until order 05): at 8 columns past
  her reach she becomes a saved `sunk` record (`{ id, kind, x, z, kit, hold }`, at the nearest water) and
  the helm passes to her dinghy: 1.5 columns a second, 60° a second, sees 10 columns, cannot founder, and
  runs 2.0 while her heading is within 45° of the nearest light. The dinghy within 4 columns of a lit pier
  or lit beach is home: the helm is released. `raise(sunkId)` from any craft within 6 columns costs a
  quarter of the kind's price (40 gold for the first boat) and puts the hull in tow (the tower's speed
  70%); the tow within 4 columns of the home pier or a yard's quay sets her afloat with kit and hold whole.
  A sunk hull never expires. If every boat is sunk, the dinghy lies at the home pier to be taken.
  With `wrecks: false` she is held at 8 columns past her reach as she is at the world's edge.
- **The next lighthouse.** `nextLighthouse()`: the nearest dead lighthouse or beacon of the world plan to
  the last one lit (to home before any). One function, so the director's lighthouse slot can replace it.
- Tests: new files for lit water, the lamp, the kit, foundering and the tow; `voyage.test.ts`, the finds
  tests and `sim.ts` brought to the new rules (the sim mends with gold, buys the oil, and still relights the
  first beacon). `node tools/digest.mjs | grep -v '^empire\.' | shasum` unchanged; typecheck and lint pass.
- One look in the built game, `/?empire=new&ready=voyage&seed=7`: take the helm, hold W for the open sea for
  40 seconds. She is never turned by the rules and no line says she turns back. Picture: `02-open-sea.png`.

## Yours to touch
`src/empire/lights/sea/**`, `src/empire/voyage/**`, Sea's exports in `src/empire/lights-api.ts` (add only).
In `src/life/lights/sea/` and `src/app/lights-ready.ts`: only the lines that named a rule you renamed or
that paid the mend in blocks (the voyage scene must still open mended, with 1,200 gold).

## Read
`docs/studio/areas/sea.md` (top). `src/empire/voyage/sailing.ts` (its header and the band).
`src/empire/lights/README.md` (platform 03's: how an area adds a rule).

## Not in this order
Anything drawn, any player line, any card on screen (03, 04, 05). The shipyard's pieces and berths (06).
Where lighthouses stand in the world (the director's). Guns (Fighting's; `guns` stays the number it is).

## Result   (the builder fills this in, then stops)
