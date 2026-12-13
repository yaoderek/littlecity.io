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

Built on `studio/sea/07a-met-at-sea-rules` in three commits: the deck (`95e6b76f`), the squall with the
hookup and the glossary (`fbe04824`), the castaways (`cb9aa379`). No browser was opened.

**Done, and the test that proves each**
- The deck (`met/deck/deck.rules.ts`). Entries join it by calling `joinDeck(ctx, entry)` in their install;
  driftwood does not, and is unchanged. At the helm (never the dinghy, never with the boat unmended) it deals
  at most one thing at a time, chosen by the seed, the voyage count and the count dealt, never the one dealt
  last. After 25 s of sailing since the last ended (or the helm was taken) it tries once a second, one time in
  0.3. The spot is 20 to 30 columns ahead within 35 degrees of her bow, on open water 2 columns all round, and
  12 or more from the home berth, a shipyard, a lighthouse tower or where a boat lies off one. Leaving the
  helm cuts it; nothing dealt is saved. The bag saves only `voyages`, `dealt`, `last`, and a scene's
  `prepared`. `deck.test.ts`: determinism; 200 dealt voyages (one at a time, never twice running, 25 s apart,
  20+ ahead, never near a pier or a lighthouse); nothing early, in a dinghy or ashore; cut with the helm and
  gone on load; a prepared deal through a save; broken bags.
- The squall (`met/squall/`). It is dealt only where its middle is 9+ columns into the dark. It is 18 across
  and crosses square to her course toward the line she steers, at 1.2 col/s. Under it, 12 ring patches add
  20 columns of dark at the middle, deepening from the edge over 6 columns (heavy for the first boat; a cog
  or galleon rides it, per water.ts). Under it her sight is 8, and a gusting set the squall's way of up to
  0.4 col/s (half for a cog or galleon, none for the dinghy) is handed out as numbers in `deck.effect`. It
  ends 25 columns astern, 45 off however it lies, or when its middle reaches lit water. One time in two (by
  the seed) it leaves a spar where it passed nearest; sailing within 3 picks it up for 2 blocks (salvage).
  The spar is saved. `squall.test.ts` covers each of these, the scene opening and broken bags.
- Castaways (`met/castaways/`, `acts/castaways.act.ts`). The raft carries 2 or 3 people (by the seed) and
  drifts the wind's way at 0.3 col/s, held where it would touch land. In reach (4 columns, the act's ring),
  "Take them aboard" is offered, free; they come aboard and `aboard` is saved. The next time she is left at
  the home berth (helm left within 8 of it, not mooring) they join the town: `s.people += n`,
  `ctx.restaff()`, so with no home free they wait as anyone does. One points the way: the nearest to the home
  pier of the finds and dead lighthouses not yet seen is put in `seen` (a find also rings `found`). Sailed
  past (30 astern or 45 off) or left with the helm, the raft is gone, and castaways are dealt again later.
  `castaways.test.ts` covers each, plus old saves and broken bags.
- Where the castaways go, so nobody is lost: they stay aboard in the save until she is next left at the home
  pier. If her boat sinks they come home in the dinghy and step ashore there the same way. A ship's crew
  carries them until any boat is next left at the home berth. A raft sailed past was never the player's
  people.
- Lines in nine languages: `squall.spar`, `castaways.take`, `castaways.ashore`. Glossary rows "squall",
  "castaways" and "raft" in all eight language sections.
- Old saves: every fixture under `src/empire/lights/**/fixtures/` (6) loads with the three rules and an hour
  at the pier meets nothing (castaways test "old saves load and meet nothing new").
- The one place the voyage is handed what the thing does: `src/life/lights/sea/start.ts`.
  - Lines 658 to 675 in `frame()`: the deck is told where she is; its patches are written into
    `voyage.roughPatches` in place, before `voyage.step`; the set nudges the boat after the step, at the helm,
    not on a course, relighting or mooring, and only where her hull fits.
  - Lines 822 and 823: her horizon sight is held to the squall's 8.
  - Imports are at lines 35, 36 and 53.
- Scenes: `?empire=new&ready=squall` and `?empire=new&ready=castaways`. The order says `met-squall` and
  `met-castaways`; the slot rule (HOW-TO-WORK: opens at `ready=<name>`) names a scene after its content, so
  they are `squall` and `castaways`. Each test opens its scene with `readyScene` as `scenes.test.ts` does.
- People joining: no new shared function. The content rule uses `ctx.s.people` and `ctx.restaff()`.

**Not done**
- All drawing: the squall's cloud and rain, the spar, the raft and its people, the squall pill, the "Castaways
  ashore" pill. These are order 07. Until it is done the scenes open with nothing to see but her, and the
  pointed place is only in `seen`.

**Names other areas call**
- `contentOf(empire, deck)`, which is `Deck`: `step(dt, her)`, `now`, `effect` (`MetEffect`: patches, set,
  sight), `entries`, `prepare(name, at)`, `voyages`.
- `joinDeck(ctx, entry)` with `MetEntry` (`may`, `begin`, `step`, `cut`, `effect`, `always`), `Her`, `DECK`.
- `contentOf(empire, squall)`: `now` (x, z, vx, vz, r), `spar`, `spars` (rises as one is picked up),
  `depth(x, z)`. Also `SQUALL` and `squallPatches`.
- `contentOf(empire, castaways)`: `raft` (x, z, n), `aboard`, `take()`, `landings` (rises as they come
  ashore), `last` ({n, pointed}). Also `CAST`.

**Traps**
- `voyage.roughPatches` must be changed in place: the voyage reads its own array, so assigning a new one does
  nothing.
- The set is a nudge from `start.ts` (`Object.assign(voyage.boat as Boat, …)`), since the voyage has no set
  of its own.
- The voyage's own sight sweep (`SAIL_SIGHT` 16, what marks the map seen) is not closed under a squall. Only
  the horizon's sight is.
- No `'settlers'` event is emitted for the castaways: `settlers.system.ts` would sail a settlers' boat in from
  far out. The drawing should watch `landings` instead.
- A lighthouse that is not a find, pointed out, is only pushed to `seen` (as the firstlight scene does); its
  column on the map is not looked at.
- With only one entry left in the deck, "never twice running" means it is never dealt again; with squall and
  castaways both present, they alternate.

**Asks**
- `src/life/lights/sea/acts/acts.test.ts` line 36 lists the act files by hand and now fails: it needs
  `'castaways'` added at the front. It is not mine to touch.
- Voyage (`src/empire/voyage/voyage.ts`): a `sight` and a `set` the voyage takes itself. That would close
  `SAIL_SIGHT` under a squall and replace the nudge from `start.ts`.
- Home: an event for people stepping off her own boat at the pier, so the town can greet them without the
  settlers' boat.
- Order 07: when the castaways point out a dead lighthouse that is not a find, look at its column too, so it
  shows on the map.
