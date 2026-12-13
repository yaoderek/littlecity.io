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

No browser was opened (the order's ruling: the director looks). No picture, so "Done means seen" point 3 is the director's.

### Done

- **One answer to "is she at a helm".** `src/life/lights/at-helm/at-helm.ts`: the member `atHelm()` and the event
  `onAtHelm(fn)` (returns its off). Set only by the sea, `setAtHelm(...)`, in `src/life/lights/sea/start.ts`: the
  one line in its frame that toggled `lc-at-helm` now calls it, and its dispose's `classList.remove` became
  `setAtHelm(false)` (plus the import and the comment over the line: four lines). Setting it keeps the class
  `lc-at-helm` exactly as before, so Sea's other CSS is untouched. `src/app/lights.ts` is not touched.
  Proved by `src/life/lights/at-helm/at-helm.test.ts`.
- **The chapter card waits.** The chapter card is the guide's `chapter-N` note (`src/ui/lights/guide/steps.ts`,
  `chapterMark`); no other code listens to the rules' `chapter` event. At a helm, in a fight or while a film
  plays (any job or moment that puts the interface away) the guide is paused (`outOfSight`). A chapter's card is
  now `mark`: when owed it is said before anything else and never held back by HOLD, so it shows on the guide's
  first look after she is left (0.2 s, then its 0.38 s swap). A passed chapter's card counts as done, so only
  the latest is ever owed. The guide's memory is read and written through `progressFrom` / `keptOf` (the same
  `state.guide` shape as before). Proved in `src/ui/lights/guide/steps.test.ts`, block "nothing over the sea but
  the sea": owed and shown once; only the latest; put away and back (same step, same time); in a fight or film;
  said before an older note, which comes after; saved and loaded at the helm with the card owed (through JSON),
  shown once on landing and never after the next load; a broken save never throws.
- **The guide waits.** At a helm the guide shows nothing, its step and time do not move, nothing times out or
  counts as seen (only things done by any route are still marked done, as in the map before). On being left
  the guide looks again on the next frame (`onAtHelm` resets its counter). Test: "at a helm the guide's step is
  unchanged over 120 s".
- **Helm lessons.** Cut: `reach` ("Things in reach show a pill. Press E or tap it to act."), the one step said
  only at the helm; the sea's ring with its one word and its E key, and the keys line once, say the same. Its
  line is cut from all eight locale files (English is the key). Kept: `helm` ("Tap the wheel over the boat to
  take the helm.", said ashore, pointing at the wheel) and `beacon` ("Sail to the dead beacon and relight it…",
  the chapter's goal step, said ashore once the helm is known and read by the goal line); at a helm it waits
  like the rest. The `aboard` flag and `advance`'s `only` option are gone with it.
- **Sea's stopgap is deleted**: the `.lc-at-helm .lc-tutor` rule and its comment in `src/life/lights/sea/sea.css`.
- **Raids**: nothing held. Their bell and end lines go through the count's line (`src/ui/lights/raid.ts`), not
  the chapter card, and a raid never starts at a helm.
- **Scene: `?empire=new&ready=chapter-at-helm`** (`src/life/lights/at-helm/chapter-at-helm.scene.ts`, found by
  name; the scene loader only looks under `src/life/lights/**` and `src/app/ready/**`, so it lies beside the
  at-helm answer, not beside the guide). It starts from `beacon`, takes the helm, and writes the guide as a
  player past chapter 3 keeps it. **What to watch:** within ten seconds, at the helm off the dead beacon with
  the ring and "Relight" over it, and nothing else over the water. Press E (or click Relight): the relight plays
  and chapter 4 turns while she is at the helm; still nothing over the sea. When the view lifts ashore by
  itself (landfall), or on Leave, "Chapter 4: Not alone. Smoke on the horizon." comes up within a second, once.
  Take the helm again before reading it: it goes away and comes back on leaving. Test:
  `src/life/lights/at-helm/chapter-at-helm.test.ts` (opens it as the shell does, seed 7, relights through the
  rules and plays the guide's turns).

### Not done, or weaker than asked

- Not looked at in a browser, no picture. The card's timing on the real lift ashore (how soon the interface
  comes back after the landfall's lift) was not seen.
- The guide is proved through its pure turn (`advance`, `outOfSight`, the save helpers) and the scene's rules;
  the DOM frame in `src/ui/lights/guide/index.ts` has no test (the unit project runs without a DOM).
- `npm run perf:edit` not run: nothing here runs on an edit, and the guide's frame does less at a helm.

### Tests run

`src/life/lights/at-helm` (5), `src/ui/lights` (12 files, 87), `src/i18n` (27), `src/app/ready/scene.test.ts`,
`src/app/lights.test.ts` and `src/life/lights/sea/scenes.test.ts` (15): all pass. Typecheck clean; eslint clean
on `src/ui/lights/guide`, `src/life/lights/at-helm`, `src/life/lights/sea/start.ts`. Free build's digest prints
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

### Traps

- `atHelm()` is a page-wide answer (one sea at a time, like the class it keeps). Tests that set it must set it
  back (`afterEach(() => setAtHelm(false))`).
- A scene test that relights must tell the rules of the world first (`setFire`, `setFinds`, `setLighthouses`).

### Asks

1. Shell (`src/app/main.ts`, `guideSource`): `job` is no longer read by the guide; drop it when the shell is next
   opened.
2. Other screens that ask "at the helm?" through `jobs.frame.active === 'helm'` (`src/app/main.ts` towns'
   `atHelm`, the sea's own frame) may move to `atHelm()` / `onAtHelm` from `src/life/lights/at-helm/at-helm.ts`.
3. Platform 06: `chapter-at-helm` starts from `beacon`; it moves with it to the new landing.

## Director's notes (after the merge, watched in the built preview at 1440 × 900)
- `ready=chapter-at-helm`: at the helm nothing stands over the water but "Leave", the ring, "Relight
  Firstlight · 400 gold", the survivor town's name and Sea's fading keys line. Good. E sends the keeper up;
  for eight seconds she is still at the helm with nothing said; as the lamp lights the view lifts ashore by
  itself, the count goes 12 to 36 and "Chapter 4: Not alone. Smoke on the horizon." is there within the
  second, then the trader's note after it. So in play a chapter that turns on a relight never has a span at
  the helm to wait through: the wait is for chapters that turn on something else while she sails (a count
  of people, a trade), and the unit tests hold it.
- Asks taken: `main.ts` may drop `job` from what it hands the guide, and other readers of
  `jobs.frame.active === 'helm'` may move to `atHelm()`: a Platform fix card, with the departure stall order.
- Still on the Empire bar in this scene: the happiness number (89). Existing fix card.
