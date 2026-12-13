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

**Done**, every item on the Done-when list.

- **Lit water.** `LIT_WATER = 30` (sea/tuning.ts). `darkAt`, `seaAt` and `nextLighthouse` are in the new `src/empire/lights/sea/water.ts`. The Empire's `litWater()` covers the fire, relit beacons, beaten forts and the saved `seaLights`. The voyage adds the home pier and exposes `darkAt(x,z)` and `feel(x,z,kind)`.
- **The lamp.** Reach by kind is 45 (first boat), 45 (skiff), 80 (cog), 140 (galleon), and none for the dinghy. The voyage carries `lamp`, `heavy` and `taking`, all worked out from where she is. In a heavy sea her top speed is 60%. A cog or galleon rides a `roughPatches` entry at 85%; the list is empty for now.
- **The old band is gone.** `SKIFF_BAND`, `ROUGH_FROM` and `roughTurn` are removed. Nothing in the rules turns her any more. The "too rough" hint is removed from jobs/helm.ts. `voyage.rough === heavy`.
- **Any ship at the helm.** `takeHelm(shipId)` works, and `castOff(id)` answers `no-ship` while she is on the slip. Speed and turn by kind are 2.6/45, 3.0/50, 2.2/36, 1.9/28, and 1.5/60 for the dinghy.
- **Mend and kit.**
  - `repairBoat` costs 150 gold and no blocks.
  - `fitOut('oil'|'glass'|'grapnel')` costs 60/80/80 gold, once each, only for a mended boat, and the purchase is saved.
  - `castOff()` answers `no-oil`.
  - `salvageWhy()` answers `no-grapnel` for a wreck or timber; fragments need no grapnel.
  - `farSight()` is 90, or 180 with the glass.
  - Shipyard ships count as having all three pieces.
- **Foundering (`wrecks: true` on the voyage host, off by default).**
  - At her reach + 8 she is sunk (`sink`) into a saved `{id,kind,ship,x,z,kit,hold,raised}` record, and the helm passes to her dinghy.
  - The dinghy makes 1.5 columns/s, or 2.0 when heading within 45° of the nearest light. She sees 10 and never founders.
  - She is home within 4 of the pier or of a lit beach. While towing, she is home only where the hull goes afloat.
  - `raise(id)` works from within 6 and costs a quarter of the price (40 gold for the first boat). The tow runs at 70% speed. Within 4 of the home pier or a yard's quay the hull is `afloat`; a ship rejoins the fleet as idle.
  - Hulls never expire. If the first boat is sunk, the dinghy lies at the home pier.
  - With wrecks off she is held at reach + 8.
- **`nextLighthouse()`** gives the nearest dead beacon to the last one lit, or to home before any is lit.
- **Picture:** `prague/.context/wt-studio-sea2/.context/pictures/02-open-sea.png`. This is the built game at `/?empire=new&ready=voyage&seed=7`, 1440×900, helm taken, aimed at the longest open water (heading 163°), W held for 40 s.
  - The heading stayed at 163.4° the whole time.
  - The lamp fell 1 → 0 by about dark 45.
  - The heavy sea cut her to 1.64, which is 60% of 2.7 (her speed with the wind).
  - She was held at dark 53.0 (45 + 8, wrecks off).
  - No hint appeared and the page logged no errors.
  - The sea does not yet look darker; that is order 03.
- **Tests run (targeted, through `tools/turn.sh heavy`).** All pass:
  - New: `src/empire/lights/litwater.test.ts`, `src/empire/lights/kit.test.ts` (includes a fixture save `sea/fixtures/save-2026-12-13.json` in today's format) and `src/empire/voyage/founder.test.ts`.
  - Updated: `voyage.test.ts` (the band test is replaced by "nothing turns her back… held at its end" and "her bow is never turned by the sea"), `finds.test.ts` (gold mend, grapnel) and `sim.ts` (mends with gold and buys the oil and grapnel; sim.test still relights the first beacon in time).
  - Also run, all passing: the whole `src/empire/lights/` folder, `src/empire/voyage/`, `src/app/lights-ready.test.ts`, `src/app/lights.test.ts`, `src/empire/jobs/helm.test.ts`, `src/empire/jobs/flagship.test.ts` and `src/life/lights/sea/`.
  - Whole-project typecheck passes. Lint passes on the changed files. `node tools/digest.mjs | grep -v '^empire\.' | shasum` is still `78d81893…`.

**Traps**
- **New saved field: `LightsState.sea`** (`SeaState`: kit, seaLights, sunk, nextSunk), defined in `sea/state.ts`. The edit to `shared/state.ts` is five lines: one import, the field, `newState`, and `readState` calling `readSea(o.sea, s.boatRepaired)`. `readSea` never throws. A save without `sea` whose boat is mended loads with all the kit.
- `src/empire/jobs/helm.ts` is outside my list. Its only change is removing the "too rough… she turns back" hint line, which the order requires.
- **Sailing fix (sailing.ts).** A boat pinned bow-on (land a hand's breadth ahead) now drops back stern-first even with way on. Before, she could grind against a shore at about 0.3–0.5 and never turn, which showed when nothing turned her home any more. When held at the lamp's line she stops dead.
- **Two voyage fixes found by the new tests:**
  - `raise` read the rules' success (`null`) as `'none'`.
  - A dinghy towing a hull was released as "home" at a lit beach, leaving the hull at sea.
- **The tow is not saved.** A reopened game finds the raised hull where it sank, with `raised: true`, and taking it up again is free.
- **A fresh mend has no oil and so cannot cast off** until it is bought; for now that is only through `fitOut`, until order 04 adds a card. The helm job gives no "no oil" line yet. The voyage ready scene buys the oil, and old saves load with it.
- Squads aboard a ship that sinks are set ready and shipless.
- In lights-ready.ts, chapter3() now grants `boat.cost + 60` gold, mends and buys the oil, so the scene still opens mended with 1,200 gold. In life/lights/sea/start.ts the repair refusal says "Not enough gold" and the bubble shows "{gold} gold"; both are existing keys.

**Asks**
- Guide (`src/ui/lights/guide/steps.ts` ~346-356) still says "Blocks to mend" for the boat. It is not my file and should say gold.
- The locale key "The sea is too rough out here: she turns back" is now unused in all nine locales; it is safe to drop.
- The repair bubble now reads just "{gold} gold". Order 04's card may want something better.
