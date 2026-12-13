# 07 nothing over the sea but the sea            (core)
Model: Opus   Branch: studio/platform/07-nothing-over-the-sea   From: lights/main with Home 05 merged
Starts: when a logic slot is free, after Home 05 (it changes the guide and the cards). Browser: no; the director looks.

## What the player gets
While she is at a helm nothing is laid over the water but the ring, the lamp's number and "Leave". A
chapter that turns while she is sailing is told to her when she steps ashore, not across her bow. The guide
teaches the helm with nothing but the one fading line Sea already shows, and picks up where it was the
moment she is left.

## Why
Sea's order 03 asked for both (its Asks 4 and 5): the chapter card still drops over the sea at a helm, and
the guide's note is only hidden there by a line of Sea's CSS (`.lc-at-helm .lc-tutor`, a stopgap that also
leaves the guide's clock running behind it, so a lesson can time out unseen).

## Done when
- **One answer to "is she at a helm"** that screens ask and are told of: today it is a class on the page set
  from `src/life/lights/sea/start.ts` (`lc-at-helm`). Give the shell or the Empire's view one readable
  member and one event for it (say where), set from that same place, and leave the class as it is.
- **The chapter card waits.** A chapter that turns at a helm, in a fight or while a film plays shows its card
  within a second of her being left (ashore, or the fight or film over), once, and never if a later chapter
  has turned meanwhile: then only the latest shows. A card already up when she takes a helm is put away and
  comes back the same way. Saved and loaded at a helm with a card owed: it still shows once on landing.
- **The guide waits.** At a helm the guide shows nothing and its steps do not advance, time out or count as
  seen; left, it is where it was. The steps that are the helm's own lessons (find them in
  `src/ui/lights/guide/steps.ts`) are cut, with their lines in nine languages, if Sea's fading keys line
  and the ring already say the same; say in the Result which were cut and which kept and why.
- **Sea's stopgap is deleted** (`.lc-at-helm .lc-tutor` in `src/life/lights/sea/sea.css`, the one rule and its
  comment), and nothing else of Sea's is touched.
- **Raids.** If a raid's bell line or end line uses the same card, it is not held: a raid never starts at a
  helm (Fighting 03a's `holdRaids`), and its lines are Fighting's.
- Tests without a browser: the card owed and shown once; the latest only; put away and back; the guide's
  step unchanged over 120 s at a helm; a save at a helm.
- Targeted tests pass (`src/ui/lights`, `src/app/lights.test.ts`, `src/life/lights/sea/scenes.test.ts`),
  typecheck and eslint clean on your files, the Free build line unchanged.
- In the Result: the address of one prepared scene in which a chapter turns at the helm (make one if none
  does: `*.scene.ts` beside the card's code), so the director can watch the card wait.

## Yours to touch
`src/ui/lights/cards.ts`, `src/ui/lights/guide/**`, the chapter card's part of `src/ui/lights/index.ts`, the
one member and event for "at a helm", the one line where `start.ts` sets it, the one rule in `sea.css`.
Not `src/app/lights.ts` beyond wiring that one member.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/platform.md` above its Log. Sea 03's Result, "Nothing
standing over the sea" and Asks 4 and 5 (`docs/studio/areas/sea/orders/03-the-sea-seen.md`). Home 05's
Result (what it changed in the guide and the cards).

## Not in this order
The departure stall (`planDeparture`) and the cost of an edit: a later Platform order with a browser to
measure in. The almanac, the first night (Home 05). Anything drawn on the sea (Sea).

## Result   (the builder fills this in, then stops)
