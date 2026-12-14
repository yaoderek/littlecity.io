# 06b berths used: every ship lies at a berth, the harbour seen                    (core)
Model: Opus   Branch: studio/sea/06b-berths-used   From: lights/main at 040a92d9 or later
Starts: when a browser is free. May run beside 03, 04 or 05 (it keeps to the ships' folders). Browser: yes.

## What the player gets
The home pier looks like a harbour: every ship that is in lies alongside at her own berth, none on top of
another and none on the pier, and one casting off or coming in keeps to her lane and waits her turn.

## Done when
Seen in the built game, pictures in `.context/sea-06b/`. Read order 06 and its Result first: the rule
(`src/empire/lights/sea/berths.ts`, tested) exists and nothing uses it.
- **The fleet at berths.** The fleet's idle ships at the home pier and at a yard's quay lie where `berths()`
  puts them (today `yardMooring` / `quayLie` in `fleet.system.ts`). A ship casting off or coming in follows
  the rule's lane and holds off until `laneClear`. A ship fresh off the slip goes to a berth. A ship in an
  old save lies at a berth when the save opens; none is lost.
- **The settlers' sail and the trader's cog** take their berths from the same rule: one call each
  (`src/life/lights/landfall.system.ts`, `src/life/lights/towns/trader.ts`), named in the Result.
- **Scene `ready=harbour`** (a `harbour.scene.ts`, one file; it must set the water itself, see 06's trap):
  the home pier with the first boat, a skiff, two cogs and a trader's cog all in, and one cog casting off
  within ten seconds. `06b-harbour.png` from above; `06b-cast-off.png` mid-way. A test that no two hulls'
  boxes overlap at any moment of the cast-off as drawn (the positions the life layer uses, not only the rule).
- **The yard's look, two leftovers.** The drying sail is a sail: a belly, seams, a soft edge, not a white
  board (`06b-sail.png`, close). A quay shows one crane, not two (the base dock dressing draws its own on
  long docks: keep the yard's, hide the other for a quay of a yard, in Empire only).
- **Said once.** The objective "launch a ship from a shipyard" and the almanac's shipyard entry say what a
  yard is made of in the player's words (a long dock into the water, a dock along the shore, a small house
  and a tall one, set touching), in nine languages. No new build-bar buttons: the yard is a combination,
  found like every other building.
- **Measured.** The cost in milliseconds of the first ship leaving a pier (the known stall in
  `planDeparture`, `src/rules/life/ship-routes.ts`): measure and write it in the Result. Do not fix it.
- `ready=shipyard`, `ready=launch` and `ready=route` still open with no page error. Targeted tests,
  typecheck and eslint on your files. Free build's digest unchanged.

## Yours to touch
`src/life/lights/ships/**`, `src/empire/lights/sea/berths.ts` and its test, `src/parts/lights/shipyard-pieces.ts`,
the one berth call in `landfall.system.ts` and in `towns/trader.ts`, `src/life/lights/ships/scenes/harbour.scene.ts`
(new), the shipyard's lines (a `*.lines.ts` beside the code for new ones; the shared language files only to
reword the objective and the almanac entry), `docs/empire/glossary.md`.

## Not in this order
The ship's card, "Take the helm" for any ship and "Send her to…" (06c). Fixing the departure stall.
If at turn 110 the scene and its test are not begun, stop and name what is left as the Ask.

## Result   (the builder fills this in, then stops)

## Director, before the start (2026-12-14)
Written before Sea 12 to 21. Since then: her own berth is `homeBerth` (03d, 12); every craft keeps off every
other (18, `keepoff.ts`); nothing goes through a pier (19, `voyage/solid.ts`); lanes reach from any pier (19c to
19i); an idle ship saved in a quay is moved out (19c); the departure stall is fixed (Platform 09, 09b). Read
their Results first (`12`, `18`, `19c`, `19e`, `21`), say in the Result which lines were already true when you
started (with a picture), and do the rest. Drop "Measured" (done by Platform 09). The crane line: 03c made a
survivor town's quay bare; check the yard's quay the same way. The settlers' sail stays as it is (Sea 09 is
retired: every home is lived in at once). Browser: yes, port 5346, the only browser agent. About 120 turns:
stop at 150, Result written. Neighbours 04 waits on the trader's berth from this order.
