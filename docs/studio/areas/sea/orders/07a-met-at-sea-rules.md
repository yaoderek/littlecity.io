# 07a things met at sea: the deck, a squall and castaways, by the rules             (core)
Model: Opus   Branch: studio/sea/07a-met-at-sea-rules   From: lights/main at 17f542ec or later
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-sea7a
Starts: now. May run beside every other order: it adds new folders only. Browser: no.

This is the half of order 07 (`07-met-at-sea.md`, read it first: its numbers are this order's numbers) that
needs no browser. The drawing (`<name>.show.ts`), the pictures and the frame costs stay with 07.

## What the player gets
By the rules, things happen on the way: a squall crosses the dark sea and can be steered round; a raft of
castaways drifts out of the mist and its people come home to the town. The same save on the same course
meets the same things.

## Done when
The slot already exists and has one entry: `src/life/lights/sea/met/driftwood/` (`.rules.ts`, `.show.ts`,
`.lines.ts`, `.scene.ts`, `.test.ts`, found by file name; `docs/studio/HOW-TO-WORK.md` has the slot rules).
Keep to those names. Order 07 says `.met.ts` and `.draw.ts`: it was written before the slot; the slot wins.
- **The deck** (`src/life/lights/sea/met/deck/deck.rules.ts`, pure, with `deck.test.ts`). It deals the
  entries that say they are dealt (driftwood is not: it stays as it is). While a boat is at the helm, at
  most one thing at a time; chosen by the save's seed and the count of voyages; never the same entry twice
  running; at least 25 seconds of sailing between one ending and the next appearing; nothing within 12
  columns of a pier or a lighthouse's landing; a thing first appears 20 columns or more from her and
  ahead of her bow. Only what a thing leaves is saved: one cut short when the game closes is gone on load.
  Tests: the same seed and voyage count deal the same things; each spacing holds over 200 dealt voyages;
  a broken or missing bag never throws.
- **A squall** (`met/squall/`: `squall.rules.ts`, `squall.lines.ts`, `squall.scene.ts`, `squall.test.ts`).
  Only in dark water. 18 columns wide, crossing her course at 1.2 columns a second. Under it: a rough
  patch (`RoughPatch` in `src/empire/lights/sea/water.ts`; find how the voyage takes `roughPatches`, empty
  today) that adds 20 columns of dark, deepening from its edge to its middle over 6 columns; her sight
  closed to 8 columns; a sideways set of up to 0.4 columns a second, given as numbers the drawing and the
  helm can read. A cog or a galleon rides it. It ends 25 columns astern; one time in two (by the seed) it
  leaves a drifting spar to salvage (find how a find is laid: `src/life/lights/finds` and the salvage
  act). Scene `met-squall`: the fitted boat in dark water, the squall 22 columns off her bow and closing.
- **Castaways** (`met/castaways/`, the same four files). A raft drifting with the wind at 0.3 columns a
  second, two or three people (by the seed). In reach (the acts' reach: `src/life/lights/sea/acts/`), the
  act "Take them aboard", free: the act's file is yours to add (`castaways.act.ts` in the acts folder),
  its drawing is the acts' own ring and word, so it needs no browser. Aboard, they are saved. At her next
  berth at the home pier they join the town as settlers, and one points: the nearest find or dead
  lighthouse she has not seen is marked seen (find how the map learns of one). Sailed past, the raft is
  gone and is dealt again on a later voyage; nobody is lost, and people aboard are never lost with a save
  or a sunk boat (say in the Result where they go). Scene `met-castaways`: a raft 20 columns ahead.
- **Lines** in each folder, nine languages (`defineLines`): the act's word, and one line each for what the
  squall leaves and for the castaways coming ashore, said the way driftwood's is. Glossary rows for
  "squall", "castaways" and "raft" in every language section of `docs/empire/glossary.md`.
- **Scenes open** the way `src/life/lights/sea/scenes.test.ts` opens one: the thing where the scene says,
  the boat afloat, no throw. With no `.show.ts` the thing is not seen yet; the scene must still open in
  the game with no page error (the test is the check; I look myself after the merge).
- Old saves: every fixture under `src/empire/lights/**/fixtures/` loads and meets nothing it did not
  before until she next sails.
- Targeted tests pass (`src/life/lights/sea`, `src/empire/lights/sea`, `src/empire/voyage`, `src/app`,
  `src/i18n`), typecheck and eslint clean on your files, the Free build line unchanged.

## People joining
Find how new people join the town today (the settlers' boat in Home's rules; Home 03b's Result in
`docs/studio/areas/home/orders/03b-people-from-the-first-town.md`: `embark`, `land`, `carrying`, people
with no home wait at the pier). If a rule can already add people, use it. If not, add **one** function to
the shared context for it (the smallest that works, the way `ctx.givePiece` was added in
`src/empire/lights/shared/ledger.ts`, with a test beside it) and name it in the Result. Castaways who come
ashore with no home free wait at the pier like anyone else.

## Yours to touch
`src/life/lights/sea/met/deck/**`, `met/squall/**`, `met/castaways/**` (no `.show.ts`),
`src/life/lights/sea/acts/castaways.act.ts`, the one place the voyage is handed its `roughPatches` and the
squall's set and sight (name the lines in the Result), at most the one shared function above,
`docs/empire/glossary.md`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` above the Log. Orders 07, 02's Result (the lamp,
rough patches, foundering) and 04's Result (acts). `src/life/lights/sea/met/driftwood/`.
`src/empire/lights/README.md`.

## Not in this order
Any drawing, any picture, the browser, frame costs (07). Foundering in a squall as she plays it (05).
The bandit sloop and the sea serpent. If at turn 110 the castaways are not begun, stop after the deck and
the squall and name what is left.

## Result   (the builder fills this in, then stops)
