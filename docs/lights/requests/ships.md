# Ships: running note (Stage 4, branch `lights/4-ships`)

**Done.** The shipyard's card, the hull built on the slip at the rules' pace, the launch, cogs plying routes (on the
sea and on the map), a skiff at the helm, three prepared scenes. 20 targeted tests in my files (`src/life/lights/ships/`,
`src/ui/lights/shipyard.test.ts`, `src/app/ready/ships.test.ts`), plus the base yard's own 5 still green. Free build's
digest unchanged (`d048987f`) before and after.

| Scene | First ten seconds |
|---|---|
| `/?empire=new&ready=shipyard` | Chapter 5: the town with a shipyard (a dock 3 × 6 off the west beach, a two-storey warehouse at its land end); nothing on the slip; 1,500 gold. Tap the slip: the card (skiff, cog; galleon greyed "Needs a slip of 8"); Build: two shipwrights fetch the keel from the warehouse door |
| `/?empire=new&ready=launch` | The same yard, a finished cog on the slip with her hands by her; at about 10 s the staging comes down, she slides stern first with a splash, the hands cheer (a hat or two), her sail is set and she comes in alongside the yard |
| `/?empire=new&ready=route` | One cog leaving the quay on her route to the second town (a faint dotted line and a small hull on the map, M); a second cog lying idle at the quay: tap her, "Trade with Haverstock" |

Pictures: `.context/ships/shipyard-*.png`, `launch-*.png`, `route-*.png`, `shipyard-phone-*.png` (not committed).

## How it fits together

- **The seam in the base yard** (`src/life/town/chains/shipyard.ts`, marked "Lights, Stage 4"; `./hooks.ts`): with
  `setYardHooks(stage, …)` set (Empire only) a yard lays nothing down by itself. `order(anchor)` (the rules' `yard.at`)
  gives the ship, her drawing (cog or galleon), scale (a skiff: a cog at 0.72), look and progress: the hull is shown
  at the stage that progress reaches (`phaseAtProgress`, by the base's 30/60/90/45 s shares), opened after time away
  at that stage at once with no puffs. Hands work by day, go home at night (the build goes on by the clock). On the
  rules' `launched` the yard's hands and up to six from nearby gather (no bunting, no bottle, no confetti: one small
  flourish), the staging comes down at 1 s, she slides at 3.2 s, cheers from the splash; when she comes to rest the
  yard hands her over with her drawing (`afloat`): never a pop. Free build: hooks absent, every line as before
  (scale 1, ship −1).
- `./director.ts`: the rules' `ships()`/`yards()`/`launched` → the yard's orders; who is on the slip.
- `./fleet.system.ts`: every ship of the player's not on the slip. Launched: sail set, she comes in alongside the
  yard's side decks in the light (never out in the mist), bow to the shore, sail furled. On a route (`./ply.ts`):
  from where she lay to the quay (the towns' trader's landing), out to the town's pier over open water
  (`traderWay`), 10 s loading, home laden (4 crates on deck), her plank out and two crew carrying the crates down to
  a stack at the pier's land end (6 at most), then out again. No coins. Called home: she comes about and lies idle at
  the quay (slot 1 on: slot 0 is the route's berth). A skiff with a voyage is drawn where her voyage is.
- `./start.ts`: taps (a yard → its card, a ship → hers), the skiff's own voyage (`createVoyage` over the same plan,
  field and rules, `boat.repaired` true) and the Voyage owner's helm job started with her as target; the map's marks
  (an SVG layer at map zoom: each plying ship's route a faint dotted line, a small hull where she is). Kept in
  `state.ships` (where idle ships lie, the skiff's place).
- `src/ui/lights/shipyard.ts`: the yard's card (two lines a ship: picture, name, price · minutes; what she is for and
  Build; too big: greyed with why; short of gold: the price shakes; on the slip: her and a thin bar) and a ship's card
  ("Trade with <town>" for each friendly town without a route, "Trading with <town>" + "Call her home", a skiff's
  "Take the helm"). The trader's card's classes and sizes; `shipyard.css` adds only the row.

## Seams outside my folders

- `src/life/town/chains/shipyard.ts`: the hooks import; `scale` through the hull's geometry (`hullOnSlip`, `slipPose`,
  the staging, the slide, the body's pose); `stepOrdered`; the hand-over in `afloat`; `anchorOf`, `phaseAtProgress`.
- `src/rules/roles/shipyard-shape.ts`: one line: its bounds began at 99, so no dock past column or row 99 was ever a
  shipyard on the 256 world (the scene's yard at 60–65, 103–105 was a jetty). Now from Infinity; Free build's digest
  unchanged. The same 99 start is in `src/rules/roles/port-shape.ts:126`, `src/rules/urban/land-use.fact.ts:355` and
  `src/rules/life/L06.water-rings.rule.ts:44` (not mine: reported).
- `src/app/main.ts`: one marked block after the Towns owner's (the card, `startShips`), one in the frame, the debug
  handle `__lc.ships`; `chaptersReady: 5` in the Interface's line (chapter 5 playable).
- `src/app/lights-ready.ts`: `Stage`, `raidFrom`, `pierOf` exported; `...SHIP_SCENES` in `SCENES`; three cases and the
  ships' clock hook in `readyScene` (marked).
- The card is made in `main.ts`, not in `src/ui/lights/index.ts`: it closes when another of the interface's cards is
  open, on the map and on Escape, and opening it closes the others (`closeAll`).

## For the other owners

- **Rules**: `yards()[i].slip` counts every `slipway` feature, the two `side` ones too, so a slip of six reads 8 and a
  galleon is offered and accepted there (`buildShip` returns true). Count only `variant === 'way'`. My card shows the
  slip as drawn meanwhile.
- **Interface**: a town's card could add one row, "Send a cog" (an idle cog's `openShip(id)` through `__lc.ships`, or
  a `send?(town)` on `TownsSource`); not added (not my file).
- **Voyage**: the skiff uses your helm job with her own voyage; your bubbles hide while she is at the helm (the frame
  is busy). She looks into the mist as your boat does.

## Not done

- The skiff at the helm was not looked at in the browser (five runs spent on the yard, the launch, the route, the
  phone); its drawing is a small cog, not the settlers' boat.
- In the scene the slip points at the mist's edge: she comes to rest past the end in the mist for a few seconds before
  she comes in alongside.
- The far town's pier: she lies there and loads, nothing carried (it is seldom in view).
- A ship's mark on the map is drawn, not tappable.
- A galleon's route is the cog's code, not looked at.

## Ships part the cloud (branch `lights/4-ships-b`)

Every ship of the player's under way (a cog or galleon on her route, one just launched sliding and coming in
alongside, the skiff at the helm) and the visiting trader's cog (from the shell, her place from `townsLife().boat`
while she is out or back: no change in the Towns owner's files) explore their tracks for good: the Voyage owner's
`sweep` from her last place to the new one, `look(x, z, 8)` (`SHIP_SIGHT`), into the seen mask saved with the empire
(`keep()` every few seconds while it grows). The three nearest the view's middle (within 140 columns) get the view's
live clearing (`view.setLamps`, reach 8). `look` only marks seen: nothing the player may build on grows, and the
rules read the land mask (`own.test.ts` and `src/app` green). `ready=route`: the plying cog's whole route is explored
before the scene opens (tested: every column of her way seen). Launch: in Empire she is handed over at 3.5 s afloat
(7 in Free build) and parts the cloud as she slides, so she never rests in it. Pictures:
`.context/ships/route-out-35s.png` (a cog on her route, the town's view), `route-map.png` (her road of open water to
Penmarsh), `launch-18s.png`, `launch-36s.png`.
