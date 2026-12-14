# 09 settlers aboard and ashore: people carried over the water, a dark home says why   (core)
Retired 2026-12-14 by Home 12c: every home is lived in the moment it stands.
Model: Opus   Branch: studio/sea/09-settlers-aboard-and-ashore   From: lights/main at the merge of Home 03b or later
Starts: when a browser is free, after 03b (the sea's second pass). May run beside 06b, 06c, 07, 08. Browser: yes.

## What the player gets
She builds cottages on an island and they stay dark: no smoke, no lit window, and the people for them stand
waiting on the home pier with their bundles. She takes the helm, takes them aboard, sails across and sets
them down; they walk up to their doors and the windows light. A bridge does the same without a boat. She is
never left wondering why a home is empty.

## Done when
Seen in the built game, pictures in `.context/sea-09/`. The rules are Home 03b's and are finished and tested
(`src/empire/lights/home/reach.ts`; its Result in `docs/studio/areas/home/orders/03b-people-from-the-first-town.md`
names every call): `embark(n)`, `land(n, at)`, `carrying()`, `unreached()`. Nothing draws them yet.
- **A dark home reads as dark.** A home in `unreached()` has no chimney smoke and no lit window by day or
  night (today the island's four cottages in `ready=over-the-water` smoke as if lived in), and wears one
  small mark over its roof, drawn like the other marks over buildings (the hand over a tree, the apple over
  an orchard: find how they are made and use the same maker). Hovering or tapping the mark says why, once,
  in her words: "Nobody can walk here yet. Build a bridge, or bring people over by boat." Nine languages,
  a `*.lines.ts` beside your code. `09-dark.png`.
- **The people who wait are seen.** The people with no home stand on the first town's pier, a small knot of
  them with bundles, not walking the town (find how the life layer draws an idle person; they must never
  stand in the water or on a berth a ship lies at). The count on screen stays what it is.
- **Take aboard, one ring and one word.** At the helm of the first boat lying at the home pier with people
  waiting, the act "Take aboard" shows the way every act does (`src/life/lights/sea/acts/`, one new
  `*.act.ts`; read the folder's README). They walk down the pier and sit in the boat, seen aboard as she
  sails. She carries as many as `BOAT_CARRIES` (a new line in Sea's tuning: the first boat 8, a skiff 4,
  a cog 16); the rest wait for the next trip. `09-aboard.png`.
- **Set down.** Lying within `LANDING_NEAR` of ground from which an unreached home is within `LANDED_REACH`
  steps, the act "Set down" shows. They step ashore, walk to the doors, and the smoke and windows come on as
  each home fills. With people aboard and no dark home near, the act does not show; back at the home pier
  she may set them down again (they wait as before). `09-ashore.png`, `09-lit.png`.
- **A bridge works with nothing pressed.** In `ready=over-the-water`, a bridge built across the channel
  fills the four cottages within a few seconds and the marks go. `09-bridge.png`.
- **The save.** Leaving and coming back with people aboard: they are still aboard, drawn aboard. The first
  boat lost or left on a far shore: the people aboard are not lost (say in the Result what happens to them).
- **A second scene**, `ready=ferry` (one `*.scene.ts` in your folder): the scene above with the first boat
  fitted, lying at the home pier, eight people waiting, the helm not taken. Its test opens it as the shell
  does and holds: the act offered is "Take aboard"; after `embark` and a `land` by the island,
  `unreached().length === 0`.
- The guide says it once, the first time a home is dark: one step in the guide's own way (find how
  `src/ui/lights/guide/steps.ts` takes a step; if adding one means editing that file, add the one step and
  name it in the Result).
- `ready=over-the-water`, `ready=fitout`, `ready=beacon` and `ready=hands` open with no page error. Targeted
  tests, typecheck and eslint on your files. Free build's digest unchanged.

## Yours to touch
`src/life/lights/sea/acts/**` (two new acts), a new folder `src/life/lights/sea/ferry/**` (the waiting knot,
the people aboard, the dark home's mark, lines, scene, test), `src/empire/lights/sea/tuning.ts` (one line),
the one step in the guide, `docs/empire/glossary.md` (the new words in every language section). The smoke
and windows of a home belong to the base game's drawing: switch them off for an unreached home from Empire's
side only (find the seam the night's lit windows already use); if there is no seam, say so in the Result and
leave the smoke, do not edit Free build's files.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` and `home.md` above their Logs. Home 03b's Result
(above). Sea 04's Result (`04-fit-out-act-landfall.md`): the acts, `landingFor`, the kit seen aboard.

## Not in this order
The rules of who reaches what (Home's, done). Any other ship carrying people (the first boat only; the
tuning line names the others for later). Settlers arriving from the edge of the map (the settlers' sail is
as it is). Towns that join. If at turn 110 "Set down" is not seen working, stop and name what is left.

## Result   (the builder fills this in, then stops)
