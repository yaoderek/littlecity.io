# 13c The town's words: every tag in the town either does its act or is said once      (content, Derek's note)
Model: Opus   Branch: studio/platform/13c-the-towns-words   From: lights/main with Platform 13 merged
Starts: after 13 merges. Browser: yes, port 5361 (may run beside 13b on 5360: this order adds no `outline()`,
changes no `targets()` or `TapTarget` and nothing under `src/render/`; and beside 13d on 5362, which works only at
sea). About 110 turns: stop at 130.

Rows are the survey's: `docs/studio/areas/platform/survey-every-word-in-the-world.md`, part B, "In the town".

## Direction (Derek, 2026-12-14, his words)
"its pissing me off that its nonobvious what is actually interactable and whats not why even show text if i cant
click or interact it"

## The design (the director's, decided)
Each town tag gets the fate below, using 13's `actTag` / `setHow` (`src/life/lights/tag/tag.ts`) for every tag that
stays and 13's `passLine` (`src/life/lights/tag/passing.ts`) for every line said once (in the town view it shows
as the toast). Town tags show the click mark, never the E key cap: there is no E in the town view.

1. **The storyteller** (row 36, `src/life/lights/home/visits/storyteller/storyteller.show.ts:200-224,350-357`).
   - Coming along the shore: `passLine` "A storyteller comes along the shore" once a visit; no floating tag.
   - Sitting: the tag becomes `actTag({ ui: 'storyteller-tag', words: "Hear his tale", how: 'click', act: <what his tap does today, storyteller.show.ts:287> })`.
     New key `storyteller.hear`; the old key "The storyteller has a tale to tell" is removed from his lines.
   - Told: the tag goes; `passLine` "He tells of a building not yet found: the {name}" (or the almanac's
     version), and the find goes in the logbook through 13's `addTodos`: id `storyteller-<id>`, text "Find the
     {name}: the storyteller told of it" (new key `storyteller.todo`), the building's picture, `at` the pencilled
     plot if there is one, until it is found.
2. **The tide** (row 39, `src/life/lights/home/visits/tide/tide.show.ts:301-323,420`). The tag becomes `actTag`
   with the act's words, its act the piece's tap (`tide.show.ts:365`, `td.take()`): "Bring in the barrel",
   "Bring in the crate of nails", "Bring in the sea chest", "Bring in the cask", "Bring in the figurehead",
   "Bring in the stern lantern" (six new keys `tide.take-<piece>`, the piece ids the rules use; the six "washed
   in" keys are removed). When brought in, what it gives is said with `passLine` (today's take line, if any).
3. **Found!** (row 37, `src/ui/lights/finds.ts:250`). The floating "Found!" and its leader go. `passLine` "Found:
   {name}" (new key `finds.found-line`), with the find's bell as today. The find's own bubble (row 38) and its
   map pin stay.
4. **The Flag's name plate** (row 43, `src/ui/lights/guide/town-name.ts:65`). It stays (Derek liked it, 06b8) and
   becomes clickable: `actTag({ words: <the town's name>, how: 'click', act: <open the town's card, as its map pin
   does> })`, keeping the cream plate's look. The cheer's sound and banner stay. (Director, 2026-12-14.)
5. **The pencilled plot** (row 44, `src/ui/lights/pencil.ts:41`). It becomes `actTag({ words: "Build the {name}
   here" + its pay as today, how: 'click', act })`, its act putting the plot's first piece in the tray's hand
   (`tray.select(<first piece>)`, the way the almanac's "build" does) with the guide pointing at the plot. New
   key `pencil.build-here`. `pointer-events` on, the stalk off (the tag stands over the plot's middle as today).
6. **The ground name** (row 41, `src/ui/lights/names.ts:98`). Deleted, and its file if nothing else uses it: the
   unlock note (row 42) says the same and is clickable. Remove the "ground name is not written too" bookkeeping
   in `src/ui/lights/index.ts:179` with it.
7. **The unlock note** (row 42, Free's `src/ui/unlock.ts:161`, made by the Empire at `src/ui/lights/index.ts:355-358`).
   Add the click mark from the Empire's own CSS only (an `.lc-lights .lc-unlock::after` or the like, scoped so
   Free build never matches it). Do not edit `src/ui/unlock.ts`. If the mark cannot be added that way, leave it
   and say so in Asks.
8. **"Light it first"** (row 10, `src/life/lights/sea/start.ts:1147`, `mistTap`): `passLine` with key
   `sea-light-first` instead of the floating pill (13 may already have done this through `show.say`; check).
9. **The pier word** (row 2, `sea/start.ts:1316,1321`): "Needs a pier" becomes "Lay a pier" (new key
   `firstboat.pier-act`); its click puts the Dock in hand and the guide points at the marked squares, the same as
   the logbook's `pier` row tap does today (`src/ui/lights/guide/todo.ts`, the `pier` stop's tap). The old
   "Lay a Dock on each of the marked squares." stays as the passing line after the click.
10. **Pictures only** (rows 38 find bubble, 40 fire pill, 45 wishes, 46 hands): through `actTag` with
   `how: 'click'`, so each gets the mark, the lift and the hand. Nothing else about them changes.
11. **The map's chain marks** (row 49, `src/ui/lights/finds.ts:427`): `div` → `button`, a click opens the find's
   card as a pin does (`openCard(m.id)`), with the click mark. The pins (row 48) get the lift and the hand.

## Done when
1. In `storyteller`: he comes (a toast, no tag), sits ("Hear his tale" with the mark, the hand on hover), a click
   on the tag tells as clicking him does, the line comes once and the logbook has the find's row.
2. In `tide`: every piece's tag says "Bring in …", the tag's click brings it in.
3. In `wish`, `hands`, `fire-circle-town`, `almanac` (a pencilled plot), `firstlight` (the Flag's cheer),
   `first-block` (an unlock), `launch` (the pier word): each as above.
4. No world tag in the town view has `pointer-events: none` with words in it (a browser check that walks the
   `lc-sea` and `lc-lights` layers in each scene above and lists any).
5. Pictures in `.context/platform-13c/`, at 1440×900: `storyteller-hear.png`, `tide-bring.png`,
   `pencil-build.png`, `found-line.png`, `wish-mark.png`, `pier-lay.png`.
6. Every new and changed line in nine languages through `t()` / `defineLines`, in the same commit; the removed
   keys removed in all nine; the guide entries for the storyteller and the tide, if they quote the old words,
   changed too.
7. Targeted tests: `home/visits/storyteller`, `home/visits/tide`, `src/ui/lights/` tests that name finds, pencil,
   wanted, names, town-name, the lines test (`tools/translate/lines.test.ts`); every-scene by seed for the scenes in
   1-3; typecheck; eslint on your files; the Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
`src/life/lights/home/visits/storyteller/`, `src/life/lights/home/visits/tide/`, `src/ui/lights/finds.ts`,
`src/ui/lights/pencil.ts`, `src/ui/lights/names.ts`, `src/ui/lights/guide/town-name.ts`, `src/ui/lights/wanted.ts`,
`src/ui/lights/fire.ts`, `src/ui/lights/spar-hand.ts`, `src/ui/lights/index.ts` (the names bookkeeping and the
unlock scope), the Empire's CSS, `src/life/lights/sea/start.ts` (the pier word and `mistTap` only), their lines
files. Not `src/ui/unlock.ts`, any `outline()`, `src/render/`, `battle/`, `lighthouses/`, `fighting/`.

## Asks

## Result   (the builder fills this in, then stops)
