# 06 the shipyard of four pieces, and berths                                     (core)
Model: Opus   Branch: studio/sea/06-shipyard-and-berths   From: lights/main once 02 has merged
Starts: after 02. May run beside 03, 04 or 05 (it keeps to the ships' folders). Browser: yes.

## What the player gets
A shipyard is built from four pieces set together on a shore. Click it and choose a boat from drawn hulls;
watch her grow on the slip and slide down the ways. Ships lie at berths without touching, and any ship can
be taken by the helm or sent to a harbour.

## Done when
Seen in the built game, pictures in `.context/sea-06/`. Build in this sequence; if berths are not begun by
turn 110, stop, and write them as the Ask for a follow-up order.
- **Four pieces.** In the build bar, as the Barracks and the work yards are pieces
  (`src/parts/lights/barracks.part.ts`, `work-yard.part.ts`): a **slip** (2 wide, 6 long, running into the
  water), a **timber shed** (2 × 2), a **sail loft** (2 × 2, two storeys, a sail hung out to dry), a **quay**
  (2 × 4 along the water, with a crane). Set so that each touches another, in any arrangement, they are a
  shipyard: a sign goes up and two shipwrights arrive. A second slip set end to end with the first makes
  the long slip a galleon needs. Together the four cost what today's dock and warehouse cost. A yard in an
  old save (a dock and a warehouse) is still a yard: no save loses one. `06-four-pieces.png`.
- **Click it.** A click on any of its pieces opens the yard's card beside the yard (not in a screen
  corner), the size and style of today's card. Each kind of boat is a drawn hull with its name and gold
  price; one the yard cannot build yet is pencilled, with what it lacks in the world's terms ("needs a
  longer slip"). No minutes and no bar anywhere. `06-yard-card.png`.
- **She grows.** Chosen, the keel is laid and the hull is seen in three stages (keel and ribs; planked;
  masted) as the shipwrights work at her; the rules' pace stays, unseen. She slides down the ways as now
  and goes to a berth. `06-stages.png` (the three, side by side from three moments).
- **Berths.** Every pier and quay has berths along its sides: 4 columns of side for a skiff or the first
  boat, 6 for a cog, 10 for a galleon. One rule in `src/empire/lights/sea/berths.ts` gives every ship that
  comes in a free berth, or an anchorage 5 columns off the pier's end (5 apart) when none is free. At rest
  no two hulls are nearer than half a column, and none lies on a pier. A ship casting off or coming in
  keeps to her berth's lane and waits for it to be clear. The settlers' sail and a trader's cog take their
  berths from the same rule (one call each in their own files; name them in the Result). New scene
  `ready=harbour` (the home pier with the first boat, a skiff, two cogs and a trader's cog all in, and one
  cog casting off within ten seconds): `06-harbour.png` from above, and a test that no two hulls' boxes
  overlap at any moment of the cast-off.
- **A ship's card** opens beside the ship and follows her: her name and kind, **Take the helm** (the chase
  view set back by her length; her speed and lamp from 02) and **Send her to…**: the map opens with the
  harbours ringed (the player's piers and quays, friendly towns' piers); a click sends her there by the
  seaway to berth herself. "Trade with <town>" stays as it is. `06-ship-card.png`, `06-cog-helm.png`.
- `ready=shipyard` now opens on a yard of four pieces (nothing on the slip, 1,500 gold); `ready=launch` and
  `ready=route` still open as described. Tests: the yard recognised from four pieces in any arrangement and
  from an old save's dock and warehouse; berths as above; the card's kinds. Lines in nine languages; the
  four pieces' names and "berth" added to the glossary. Free build's digest unchanged.

## Director's notes at the start (2026-12-13, trunk b9073cb8 or later)
- Order 02 and platform 04 have merged. New scenes are one file each, `<name>.scene.ts`
  (HOW-TO-WORK.md, "Adding one piece of content"); do not edit `lights-ready.ts`.
- From 02: `takeHelm(shipId)` works for any ship and refuses one still on the slip; shipyard ships come
  with oil, glass and grapnel; a raised hull goes afloat within 4 of the home pier or a yard's quay.
- Derek's words for this: "you should build shipyards out of four pieces... once you build one shipyard,
  you click it and then you can buy a boat to build". Third person throughout.

## Yours to touch
`src/life/lights/ships/**`, `src/ui/lights/shipyard.ts` and its css, new parts under `src/parts/lights/`
for the four pieces and the hull's stages, `src/empire/lights/sea/` (the yard's recognition and
`berths.ts`), `src/app/ready/ships.ts` with one marked line in `lights-ready.ts` for the new scene (or
platform 04's way), the one berth call in the settlers' and the trader's arrival, the language files and
the glossary for the new lines.

## Read
`docs/studio/areas/sea.md` (top). `src/app/ready/ships.ts` (what a yard is today). Order 02's Result.

## Not in this order
New kinds of boat and the ship slot (08). Crews drawn from the town's people. Fleet command from above
(the director's, with Fighting). The cost of the first ship leaving a pier (86 to 115 ms once): measure it
and report the number only.

## Result   (the builder fills this in, then stops)

Built 2026-12-13 on `studio/sea/06-shipyard-and-berths` (worktree `.context/wt-studio-sea6`). Free build's digest
unchanged (`78d81893…`). Typecheck, eslint on the changed files and the targeted tests (47) pass.

**Done**

- *Four pieces* (`06-four-pieces.png`). The pieces are recognised from what the player builds with today's Dock and House:
  - a slip is a dock 2 wide and 6 or more long, running out from the shore;
  - a quay is a dock 2 wide and 4 or more long, along the shore;
  - a timber shed is a 2 × 2 house of one storey, and a sail loft is a 2 × 2 house of two storeys.

  Set touching in any arrangement, they make a yard (`src/empire/lights/sea/yard.ts`, 10 tests). Two slips set end to end make the long slip of 12. The four cost 32 blocks; the old dock and warehouse cost 30. An old save's dock and warehouse is still recognised as before, and its cells are left to it. A four-piece yard is keyed `yard@<slip cell>` exactly as an old one, so no saved ship loses her yard.

  The yard is drawn by `src/life/lights/ships/yard.system.ts` with meshes from `src/parts/lights/shipyard-pieces.ts`:
  - ways down the slip, a crane and timber on the quay, and a sail drying at the quay's end;
  - a board that rises when the yard forms;
  - two shipwrights who walk out of the shed to the slip and work along the hull.

  `ready=shipyard` now opens on such a yard, with nothing on the slip and 1,500 gold. `ready=launch` and `ready=route` still use the old three-wide yard and pass their test.
- *The yard's card* (`06-yard-card.png`). Each boat is a drawn hull with her name and her price in gold. There are no minutes and no bar. A boat the slip cannot take is pencilled in (dashed grey lines) with "Needs a longer slip", in nine languages.
- *She grows* (`06-stages.png`). The hull is seen in three stages from the rules' progress: keel and ribs, planked, masted. On the rules' `launched`, the shipwrights stand clear and she slides stern first down the ways. She rights herself off the slip's end and is handed to the fleet through `director.hooks.afloat`, in the same way the base chain hands her over. I watched the slide (`.context/sea-06/launch-check.png`), but I did not watch the fleet take her afterwards.
- *Berths: the rule only* (`src/empire/lights/sea/berths.ts`, 7 tests):
  - side lengths of 4 (skiff or first boat), 6 (cog or trader) and 10 (galleon);
  - when no berth is free, an anchorage on the pier's line 5 columns off its end, each next one 5 beyond;
  - hulls at rest are at least half a column apart and never on the pier;
  - each side has a lane (the fairway outside the berthed hulls) that takes one ship at a time;
  - the test casts off a cog from the harbour's five hulls on three headings and checks that no two hulls' boxes meet at any of 200 points on her way out.
- Glossary: the four pieces and "berth", in eight languages.

**Not done**

- Berths are not yet used by anything. These are still to do:
  - the fleet's idle ships still lie by `yardMooring`/`quayLie` (`fleet.system.ts`);
  - the settlers' sail and the trader's cog do not call `berths()` yet;
  - there is no `ready=harbour` scene, so there is no `06-harbour.png`.
- Ship card: "Take the helm" for any ship, and "Send her to…" on the map. Not begun, so there is no `06-ship-card.png` and no `06-cog-helm.png`.
- The cost of the first ship leaving a pier was not measured.
- The drying sail reads more like a white board than a sail. It needs a softer shape: a belly and seams.

**Files other areas should know about**

- `src/empire/lights/shared/look.ts` (Home/shared, outside my list): one call to `findPieceYards` after the old-yard loop, which adds four-piece yards to `ctx.yardList`. Please review it.
- `src/life/lights/ships/show.ts`: `ShipsShow` gains `pieceYards()`.
- `start.ts` and `fleet.system.ts`: `yardGeo` falls back to a piece yard's frame (`piece-geo.ts`).
- `src/life/lights/ships/yard.system.ts` is a new `*.system.ts`, so it loads in Free build too. It does nothing without a show.

**Asks**

1. Build-bar buttons for the four pieces, so the player gets a slip, quay, shed and loft by name instead of shaping docks and houses. This needs a piece kind in `core/kinds.ts` and `EMPIRE_SPECIALS`, which are outside my list.
2. A follow-up order "Sea 06b: berths used". It covers:
   - the fleet's idle ships at the home pier through `berths()`, with `castOff` and `comeIn` driving the moves and `laneClear` holding a ship until her lane is clear;
   - the settlers' sail (`src/life/lights/landfall.system.ts`) and the trader's cog (`src/life/lights/towns/trader.ts`), one call each;
   - the `ready=harbour` scene and its picture;
   - the measure of the first ship leaving a pier.
3. Ship card "Take the helm" for any ship. It needs `takeHelm(shipId)` and a chase view set back by her length (the Voyage owner's helm job), which my branch does not have. "Send her to…" needs the map to ring harbours and to accept a pick (Map owner).
4. Traps:
   - The ready Stage never calls `empire.setWater`; only the shell does. A scene that needs `isWater` (yards, docks) must set it itself. `buildPieces` does.
   - The base dock dressing also draws a crane and a hut on long docks, so a quay of 4 or more shows two cranes.
