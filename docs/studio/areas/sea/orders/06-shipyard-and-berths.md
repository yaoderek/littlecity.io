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
