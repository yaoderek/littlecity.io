# 04 fitting out, one way to act, and landfall on new ground                     (core)
Model: Fable   Branch: studio/sea/04-fit-out-act-landfall   From: lights/main once 03 has merged
Starts: after 03 (the same folder). May run beside 06. Browser: yes.

## What the player gets
The whole first voyage, out and back with a prize: mend the boat with gold, buy her kit from three crates
on the pier and see it aboard, act on whatever is in reach with one key, and relight a lighthouse so that
colour runs out over a shore that is plainly theirs to build on.

## Done when
Seen in the built game, pictures in `.context/sea-04/`:
- **Mend and fit out, in the world.** The beached boat's bubble reads "Mend her · 150 gold". Once she is
  mended three crates stand on the pier beside her, each with a drawn tag (name and price), no panel: lamp
  oil 60, a spyglass 80, a grapnel 80. A click buys one; a settler carries it aboard; it is seen on her for
  good: the masthead lamp lit, a lookout with a glass at the bow, a coiled line and hook at the stern. The
  wheel bubble shows only when the oil is aboard; before that a click on her makes the oil crate hop.
  New scene `ready=fitout` (mended at her berth, the three crates, 400 gold): `04-crates.png`, `04-fitted.png`.
- **One way to act.** At the helm the nearest thing in reach wears one ring on the water and one word above
  it (the act's name, its price if any, or what is lacking: "Needs a grapnel"). E, Enter or a click on it
  does it; a click on another ringed thing in view picks that one. Pills and bubbles for finds are gone
  from the helm and from the map (on the map a find is its mark and its name; fault: the mend bubble
  covering "A wreck"). `04-ring.png` at a wreck on the seaway.
- **The acts are files.** `src/life/lights/sea/acts/`: one `<name>.act.ts` per act, found by file name; each
  gives its targets (place, reach, whether a foe), its word, whether it can be done, and what doing it
  does. Moved in: salvage (wreck, timber), mend (ruin), read (bottle), relight, and a new one, cast the
  net (the shoal: the crew throw a net, gulls gather, 25 gold of fish, once a day for each shoal). A README
  of at most 20 lines says how to add an act and names the gun's place: Fighting adds `gun.act.ts` here,
  offered on targets marked a foe, done by the same key and click; nothing else in Sea changes for it.
- **Coming up to a lighthouse.** Within 12 columns the mist peels off its rock. A landing (steps and a ring
  bolt) marks where to lie; lying still there offers Relight through the ring and word like any act.
- **Landfall.** As the lamp catches, colour runs out from the tower over land and water to the light's
  reach in about three seconds, the cloud rolling back in banks. The rower plants the player's pennant at
  the landing. The view lifts from the helm to show the whole shore and the build bar opens on it, once
  for each lighthouse; W or a click on the boat gives the helm back. The map draws the ground in the
  player's colour. A click on misted ground anywhere answers with a small tag in the world: "Light it
  first". `ready=beacon`: `04-wave.png` (mid-wave), `04-yours.png` (pennant, lifted view, build bar open),
  and `04-built.png` (a house placed there by a real click).
- Every new line through `t()` in nine languages, names from `docs/empire/glossary.md` (add the kit's three
  names and "Mend her" there). Tests: one for the acts' registry (every act file is found, one ring at a
  time), one that opens `ready=fitout` as the shell does and buys the three, one for the tag on misted
  ground. `ready=voyage` and `ready=beacon` still open as described. Free build's digest unchanged.

## Director's notes (2026-12-13)
- From 02: a fresh mend has no oil and cannot cast off, and the helm gives no "no oil" line; the repair
  bubble reads only "{gold} gold". The guide (`src/ui/lights/guide/steps.ts`, steps `repair-save` and
  `repair`) still says "The boat needs {n} Blocks to mend" and tests `f.blocks`: it must say gold and test
  gold, in nine languages. These are this order's.
- Platform 04 has merged: scenes and content lines are found by file name (HOW-TO-WORK.md).
- From Home's survey: after the Flag the town still says "The boat needs 20 Blocks to mend", and the
  mend pill in `ready=works` is cut off by the top of the screen. Both are yours with the 150 gold mend.

- From 03 (merged `4ceb0d5b`; read its Result's Traps): an "A wreck" pill stands at the top centre while
  at the helm (it goes with the pills); in `ready=beacon` the keys line shows during the relight because
  that save has never pressed W (the scene marks `state.seaKeys`); delete the unreachable first-person
  bow's eyes (`eyes()`, `BOW_EYE` in `src/empire/jobs/helm.ts`: third person everywhere). The beam's
  swing on a relight is 03's (`horizon.ts`): your colour wave starts as it leaves the lamp. The lifted view
  at landfall takes off `.lc-at-helm` so the guide's note may show again. In `testing/seen.mjs` the
  `step` step is broken: use real key holds. Not yours: the slide, the glitter and whitecaps (03b).
- From Lighthouses 02 (merged `9dcb5dc4`): there are now ten lighthouses and the Great one, each with its
  own gold (`e.lighthousePrice(id)`, `e.lighthouses()`); `beaconPrice` is only the next one's. Wherever
  a price is shown or charged for the one she lies off (`src/life/lights/sea/start.ts` near lines 158,
  168, 280, 330, 375; `src/life/lights/finds/finds.ts` near 251) use that lighthouse's own price, and
  pass `lighthousePrice` to the voyage in `src/life/lights/ships/start.ts` near 151. The relight act is
  offered at any dead lighthouse, not only `beacon`. The rules' `relight` body and the voyage's
  `offersRelight` are being changed by Lighthouses 03 beside you: call them, do not edit them.

## Yours to touch
`src/life/lights/sea/**` (new `acts/`), `src/empire/jobs/helm.ts` (the bow's eyes only), `src/life/lights/finds/**`, `src/ui/lights/finds.ts` and its css,
`src/parts/lights/finds.ts` (crates, kit, pennant, landing), `src/life/lights/landfall.system.ts` where the
relight plays, Sea's scenes in `src/app/ready/ships.ts` with one marked line each in `lights-ready.ts` (or
platform 04's way), the language files and the glossary for the new lines.

## Read
`docs/studio/areas/sea.md` (top). `src/life/lights/finds/finds.ts` (how a find offers its acts today).
Order 03's Result.

## Not in this order
New kinds of find and the slot's README (08). The shipwreck (05). The gun (Fighting's). Better grades of
kit. Sound.

## Result   (the builder fills this in, then stops)

Built on `studio/sea/04-fit-out-act-landfall` in four commits (`426af37d`, `2c64095d`, `07b7202a`, `cd88e5b8`).
Pictures are in `.context/sea-04/`; every one listed here was looked at.

**Done and seen in the built game**
- One way to act. At the helm the nearest thing in reach wears one ring on the water and one word above it; E,
  Enter or a click does it. The finds' pills are gone from the helm and the map; the bow's eyes are deleted.
  `04-ring.png` (a wreck on the seaway, "E Salvage").
- The acts are files in `src/life/lights/sea/acts/` (salvage, mend, read, relight, net), with a README naming
  `gun.act.ts`. The net (`net.rules.ts`, `net.show.ts`) is covered by the registry's test but was not pictured.
- The mend for gold: the bubble reads "Mend her · 150 gold" and is whole in `ready=works`. The guide's steps
  speak of gold, and of the lamp oil once she is mended.
- The kit: three crates on the pier with tags on stalks (lamp oil 60, spyglass 80, grapnel 80). A click buys
  one, a settler leaps over from her, lifts it and leaps back aboard, and it is then seen on her: masthead lamp
  lit, a lookout with a glass at the bow, a coiled line and hook at the stern. The wheel bubble shows only with
  oil aboard; before that a click on her makes the oil crate hop and says why. Scene `ready=fitout`.
  `04-crates.png`, `04-hop.png`, `04-leap.png`, `04-fitted.png`, `04-fitted-helm.png`.
- Landfall: as the lamp catches her pennant rises on a gold-headed pole where the rower landed, the view lifts
  from the helm to the whole shore with the build bar open (once per lighthouse, on the lamp's catching), and W
  or a click on her gives the helm back. A click on misted ground answers "Light it first" in the world. A
  house was placed on the newly lit rock by a real click. `04-beacon-before.png`, `04-wave.png`, `04-yours.png`,
  `04-pennant.png`, `04-light-first.png`, `04-built.png`.
- The landing: each lighthouse in sight has stone steps down into open sea and a ring bolt, on the side she
  comes from; lying beside it offers the relight through the ring and word, and the pennant goes up there.
  `04-landing-helm.png`, `04-landing-lit.png`.

**Not done**
- The colour wave. What plays after the lamp catches is the light field's own spread, as before this order
  (`04-wave.png`). No three-second wave from the tower and no cloud rolling back in banks: the mist's drawing
  is not Sea's.
- The map drawing lit ground in the player's colour.
- The mist peeling within 12 columns as its own motion. Her sight (16 columns) already takes the cloud off the
  rock and leaves it pale until it is lit; nothing was added.
- The keys line still shows at the helm in `ready=beacon` (see Asks).
- The pennant is her own red pennant, 1.8 times the size; no colour chosen by the player.
- `testing/seen.mjs`'s `step` step is still broken; real key holds were used.

**Tests and checks run**
- `vitest --project unit src/life/lights/sea src/ui/lights/guide src/i18n src/life/lights/finds`: 11 files,
  72 passed, 1 todo. New: `acts/acts.test.ts`, the `fitout` test in `scenes.test.ts`, `landfall.test.ts`.
- `tsc --noEmit` clean; eslint clean on the changed files; `npm run perf:edit` within budget (38.44 / 42.10).
- Free build's digest `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged.
- `ready=voyage`, `beacon`, `dark`, `heavy`, `driftwood`, `fitout` and `works` open with no page error.

**Traps**
- The pennant is planted where the voyage's rower lands (`shoreFor`: the shore nearest her), which is the
  landing only when she lies beside it. In `ready=beacon` as it opens she lies on the far side of the rock, so
  the pennant goes up there and the steps stand six columns away.
- In `ready=voyage` and `ready=beacon` she has the lamp oil only: the spyglass and grapnel stand on the pier
  for sale, and a wreck says "Needs a grapnel". `dark`, `heavy` and `driftwood` are fully fitted.
- Pennants are kept in a new optional key of the record's state, `seaLandings`. An older save has none, so a
  lighthouse relit before this order has no pennant.
- `landingFor` takes only beach-high columns (height 1) with open sea two columns out (seven of the nine
  columns round where she would lie); a rock with no such shore has no landing.
- The ring picks the nearest find in reach, as the voyage's `offersRelight` does: beside a ruin nearer than the
  lamp the word is the ruin's. The landing is placed where the lamp is the nearest.
- In `04-built.png` the build bar's brush hint lies under the guide's bubble; neither is Sea's.

**Asks**
- `src/app/lights-ready.ts`: the beacon scene should mark `state.seaKeys` (the save never pressed W), and
  should lie her beside the landing.
- Lighthouses: `shoreFor` could take the landing (`landingFor` in `src/life/lights/sea/landfall.ts`), so the
  rower always lands at the steps.
- Whoever owns the mist's drawing: the three-second colour wave from the tower with the cloud rolling back in
  banks, and the map's ground in the player's colour.
