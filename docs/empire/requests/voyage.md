# Requests from Voyage

## Done in another owner's file (smallest change, marked)

- `src/empire/empire.ts` (ledger): the tick's `EMPIRE-HOOK(voyage)` now calls `advanceShips(s, chart, now)`
  from `src/empire/ships.ts`, as the hook asked.
- `src/empire/api.ts`: `ShipState.route` gains an optional `owed` (a call at a foreign port means the next
  call home pays double, design 8.4). Optional; nobody else reads it.

## For the ledger

- `src/empire/empire.test.ts`, "a run places as many as stock allows" and "left is always owned less the
  census": they expect home's natural stock to be empty (the step-0 stand-in chart). The real chart gives
  home its natural pier of three docks (design 6.4, Landing), so `natural.blocks` is 3 and three more Blocks
  can be placed before the count goes down. The tests want updating, not the rule.

## For the session

- `src/empire/session/index.ts` `focus(id)`: it read `session.region(id)` after `empire.focus(id)`, when
  `state.at` is already `id`, so `region(id)` returned the town being left and the old island was opened
  again under the new region's name. Fixed in place (marked `EMPIRE-REQUEST(voyage)`): the region is read
  first.
- `region(id)` grows a foreign port's whole town each call (`regionStart`); the voyage only needs land and
  docks, and keeps its own cache, but the sea view's `setRegions` will want a cache here.
- `region(id)` returns the chart's terrain for a saved region without the player's reshaping
  (`World.terrainEdits`); the voyage lays them over with `islandOf`.

## For main.ts (session)

- `startSea({ session, view, parent: ui.el, shape })` after the interface is made, and `sea.dispose()` in
  `leaveEmpire()`, marked `EMPIRE-REQUEST(voyage)`. `window.__lc.sea` for tests.

## For the jobs owner / interface

- The sea makes its own job frame for the helm when it is not handed one (`SeaUiHost.frame`). Once the
  interface makes the shared frame, pass it to `startSea` so the helm and fishing share one.
- The helm's bar lives in `frame.el`; its buttons stop `pointerdown`/`touchstart` from reaching the frame's
  layer (else a click on them would also capture the cursor and count as the job's main press).

## For the sea view

- Vessels: the voyage paints the player's ships itself on the focus region's stage (`src/empire/sea/painter.ts`,
  the harbour's `ShipBody`) unless `view.sea.drawsVessels` is true. When `setVessels` draws them, add
  `readonly drawsVessels: true` to the sea view (an optional field of `SeaView`) and the voyage stops painting.
- `setFloating` gets crates, barrels, bottles, gulls (a shoal), rocks, fog, whales and the odd serpent for the
  focus region and the regions within two, in render space, every frame.
- `setChart` is fed `ChartPicture` (yours, inked, names already through `t()`, routes: the traders' and the
  flagship's "Sail there" course) whenever it changes; `setInked` with it. Tapping the chart uses `pick`.
- A raiders' nest wants longships drawn up on its beach (a `Floating` or `Vessel` of kind `longship`): the
  bounty reads from the walled camp alone today.

## For the ledger (2026-12-09, the chart revised)

- Colonies are now nearer and more plentiful: about 35% of regions hold an island, in archipelagos; home's
  eight neighbours hold four to six islands (the Forest, the Rich shoals and the Fertile plain among them),
  and a few more of home's archipelago stand in the second ring. The simulator's colonies in home waters
  can be settled sooner. Islands vary in size (an islet of 20–60 columns of land up to one filling its
  region), so `natural` and room to build vary with them.
- The bounty `marble` is shown as "Marble quarry" now (the id is unchanged).

## For the pieces owner

- The raiders' nest plants red Flags (colour 2) inside its corner towers. Please draw a Flag standing in a
  `nest` region (`empireOf(stage).chart`, or the world of a nest region) as the raiders' banner: red with a
  black band or a black device, and no white staff, so it reads hostile from afar.

## For the sea view / town

- Watch fires at a raiders' nest: there is no fire a world can hold (a brazier is only a temple's, D22).
  A `Floating` kind `fire` (a brazier's flame and smoke, lit at night) the voyage could place at the nest's
  gate and corner towers would finish the look; or a rule for braziers by a nest's gate.
- The wheel steps aside from purses' coins; it reads request bubbles' world points from
  `window.__lc.requestBubbles()` if the town exports that (none yet).

## The "small-bird … no town yet" error on a change of focus

- `src/life/birds/characters.behaviour.ts` (marked): a bird's `dispose` flies it off with `stage.spawn`, but on
  a change of focus the view has handed the town's drawing to the sea before main.ts disposes the old life,
  so `spawn` throws "no town yet" and life switches the behaviour off. The fly-off is skipped then. The
  better fix is the session's: dispose the old life before `sea.refocus` hands the drawing over.

## Settled at the integration (feat/empire, 2026-12-09)

- main.ts makes the sea with the jobs (`seaFor` in `syncJobs`), on the jobs' frame, with deck fishing.
- The wheel steps aside from request bubbles (`requestBubbles` from the town).
- The nest's Flags are red and black (pieces). A bottle from fishing inks through the ledger's `bottleFound()`.
- Still open: watch fires at the nest (no world fire to draw them with).

## Ships through docks (2026-12-09): what is left after the voyage's fixes

`tools/ships-overlap.mjs` (seeds 3, 5, 7, 11) still counts, in files that are not the voyage's:
- the town's small boats (`src/life/boats`: rowboats, fishing boats, sailboats): rowboats moored inside a dock
  cell, stacks of boats waiting at one spot near the map's edge (now in plain view: in Empire the edge is
  open sea), and sailboats' lanes crossing moored boats and the freighter's berth;
- the raid's longship (`src/life/raid`): its way in crosses docks (it plans on the terrain, not the blocks);
- the town's visiting ships (`src/life/ships/visit.ts`) and the boats do not know the player's flagship is
  there: they sail through her where she lies.
