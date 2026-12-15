# 13 The clickable tag, the hand, the passing line and the logbook's hook      (core, Derek's note)
Model: Opus   Branch: studio/platform/13-the-clickable-tag   From: lights/main at ac9898c9 or later
Starts: now. Browser: yes, port 5359 (Fighting 12 runs beside on 5357 and owns `src/life/lights/fighting/duel/`
and `fighting/fleet/`; Fighting 06d on 5358 deletes `src/life/lights/battle/` and edits `main.ts`; Lighthouses
08b comes next and owns `lighthouses/red-fort/` and the galleon's helm. Touch none of those). About 120 turns:
stop at 140. Lines 1 to 3 come first: they are the piece every later order (13b, 13c, 13d) builds on.

The survey this comes from: `docs/studio/areas/platform/survey-every-word-in-the-world.md` (rows are numbered
there; "row N" below means that table).

## Direction (Derek, 2026-12-14, his words)
"its pissing me off that its nonobvious what is actually interactable and whats not why even show text if i cant
click or interact it"

## The design (the director's, decided)
The rule: a tag floating over a thing exists only if acting on it does something, and it shows how. Words that
can't be acted on are said once as a passing line at the bottom, and go in the logbook if they name a to-do. This
order builds the four shared pieces and moves the sea's said pill onto the passing line. It converts no town or
lighthouse content beyond that (13c and 13d do).

1. **The tag.** A new folder `src/life/lights/tag/` with `tag.ts`, `tag.css`, `tag.test.ts`.
   - `tag.ts` exports `actTag(o: { ui: string; words?: string; picture?: string; how: 'e' | 'click'; act: () => void }): HTMLButtonElement`
     and `setHow(b: HTMLButtonElement, how: 'e' | 'click', can = true): void`.
   - The button is `button.lc-sea-bubble.lc-act-tag` (it keeps the paper look of `.lc-sea-bubble`), with its
     picture, its words, and at its right end one `span.lc-act-how`:
     - `how: 'e'` (only where E does it: the ringed offer at a helm or a job, never on touch): `<kbd>E</kbd>`,
       the key cap the act word wears today (`sea/start.ts:1520`).
     - `how: 'click'`: a 10 px click mark (an inline SVG: a pointer hand's fingertip with two short taps, ink at
       60 %), `aria-hidden`. On touch (`matchMedia('(hover: none)')`) the same mark: a finger is a click.
     - `can = false`: the key cap or mark at 35 % and the class `lc-sea-lacking` (the dashed border of today).
   - `tag.css`: `.lc-act-tag:hover, .lc-act-tag.lc-act-hot { transform: translateY(-2px); box-shadow: <the paper
     shadow one step deeper>; cursor: pointer }`, a 120 ms ease; `.lc-sea-lacking` keeps `cursor: default` and
     does not lift. `lc-act-hot` is the class the helm sets when the centre circle is on the tag (13b sets it; this
     order adds the style).
   - Every clickable world tag the survey lists in `src/life/lights/sea/start.ts` is made through `actTag`:
     `bubble()` (`start.ts:673`) calls `actTag({ how: 'click', … })`, and `setWord` (`start.ts:~1520`) calls
     `setHow(wordB, touch ? 'click' : 'e', can)`. Rows 1-8, 11 (the trader's "Trade", `towns/start.ts:291,403`)
     and the `PriceTag` class (`sea/acts/gun.show.ts:178`, rows 34 and 35) get the mark this way: change only the
     element's making in `PriceTag`, not its placing.
   - Row 1, lacking: the word keeps the act's words with its key cap dimmed; E, Enter or a click on it shakes it
     (the existing `lc-shake` if there is one, else a 240 ms side-to-side of 3 px) and says what is lacking as a
     passing line (piece 3), instead of doing nothing.
   - Row 4: the wheel gets words, "Take the helm" (new key `sea.take-helm`).
2. **The hand in the town view.** Export the nearest-taker lookup from `src/life/lights/taps.ts` as
   `tapTargetAt(stage, ray): TapTarget | null` (the body of the private `takerAt` with `drawn = true`; `tapAt`
   keeps calling it). `src/ui/lights/index.ts` `hover(x, y)` (line 540) gets the ray the way `tap()` gets it and,
   when nothing is held in the tray and no card is open, sets the canvas's `style.cursor` to `'pointer'` if
   `tapTargetAt` or a met town (`towns.tapAt`'s test, without acting) answers, else back to `''`. If `hover` needs
   the ray from `src/ui/interface.ts` (`hover` at line 1594), pass it in that one call: `lightsUi` is null in Free
   build, so Free build does not change. The outline is 13b's; this order only sets the cursor.
3. **The passing line.** A new `src/life/lights/tag/passing.ts`:
   - `passLine(stage, l: { key: string; text: string; life?: number }): void` and the shell's
     `setPassing(stage, sink: (l) => void)`. Default life 3.2 s. One line at a time per key: the same key again
     while it shows replaces its words and restarts its time; at most two lines show, the older above.
   - The sink, made in `src/life/lights/sea/start.ts` beside the keys line (`start.ts:656`): at a job (the helm,
     the gun) a `div.lc-card.lc-job-hint.lc-pass` with `data-ui="pass"`, `pointer-events: none`, standing just
     above the keys line (bottom: the keys line's top plus 8 px), same size and type as the keys line (copy, do
     not upscale). In the town view the sink is `host.tell` (the toast), because the bottom of the town view holds
     the tray and the guide's note. The sink is chosen when the line is said (is a job up), not when it is made.
   - **The sea's said pill goes onto it.** `show.say` (`sea/start.ts:996`, behind `sayAtSea` in `sea/show.ts`)
     calls `passLine(stage, { key: line.ui, text: line.text, life: line.life && line.life < 60 ? line.life + 1 : undefined })`
     instead of making a floating pill. `x, y, z, follow` and `name` are no longer read (keep them in the
     `SeaLine` type so no caller breaks; mark them `@deprecated` in its comment). A `life` of 60 s or more (the
     guarded tags' 1e9) is said once with the default life. This alone takes rows 12-18, 20-33 off the world.
   - Rows 19 (`sea-gun-hit`, `sea-gun-short`, `gun.show.ts:534`) stop being said at all: delete the two calls
     and their lines (the splash says it).
   - Saying a thing once is its owner's: the owners already hold their own flags (the fleet's `f.said`, the
     towns' hail state). `passLine` keeps no memory beyond the lines showing.
4. **The logbook's hook.** A new `src/life/lights/todo.ts`: `addTodos(stage, source: () => TodoLine[])` and
   `todosOf(stage): TodoLine[]`, with `TodoLine { id: string; text: string; picture: string; at?: { x: number; z: number } }`.
   `src/ui/lights/guide/todo.ts` `storyOf` (line 239) appends `todosOf(stage)` as rows after the town stops, each
   `done: false`, the row's tap pointing the guide at `at` when it has one (as `townStops` rows do). No content
   adds rows in this order (13d does); the test adds one and reads it back.

**Wordless picture tags** (wishes, hands, find bubbles, ripe bubbles; director, 2026-12-14): no click mark on a tag
with a picture and no words; the hover lift and the hand cursor say it. Only tags with words carry the E key cap or
the click mark.

## Done when
1. In `launch` and `quay`: every tag on her pier shows its click mark; hovering one lifts it and shows the hand;
   at the helm the ringed act word shows the E key cap, and a lacking one shows its words dimmed and shakes with a
   passing line on E.
2. In `storyteller` and `tide`, the canvas cursor is a hand over the storyteller and over the tide's piece, and not
   over bare sand (read `canvas.style.cursor` in the browser, and say so in the Result).
3. In `red-fort` and `gun`: no floating pill is ever made by `show.say` (`document.querySelectorAll('.lc-sea-pop')`
   stays empty at the helm for 30 s of sailing and firing); the guarded words come once at the bottom above the
   keys line; "A hit!" and "Short" are never said.
4. Pictures in `.context/platform-13/`, at 1440×900: `pier-tags.png` (the pier's tags, one hovered, lifted),
   `helm-e.png` (the E key cap on the ringed act), `helm-lacking.png`, `passing.png` (a passing line above the keys
   line at the helm).
5. Every new line (`sea.take-helm`, the lacking line if it needs a new frame) in nine languages through `t()` /
   `defineLines`, in the same commit.
6. Targeted tests: `src/life/lights/tag/`, `src/life/lights/taps.test.ts`, `src/life/lights/sea/` (its own tests),
   `src/ui/lights/guide/` todo tests, every-scene by seed for `launch`, `quay`, `harbour`, `gun`, `red-fort`,
   `storyteller`, `tide`; typecheck; eslint on your files; the Free line
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
`src/life/lights/tag/` (new), `src/life/lights/todo.ts` (new), `src/life/lights/taps.ts` (the export only),
`src/life/lights/sea/start.ts` (`bubble`, `setWord`, `show.say`, the keys line's neighbour), `src/life/lights/sea/show.ts`
(the comment), `src/life/lights/sea/sea.css`, `src/life/lights/sea/acts/gun.show.ts` (`PriceTag`'s element and
the two hit/short calls only), `src/life/lights/towns/start.ts` (the trader bubble's making only),
`src/ui/lights/index.ts` (`hover`), `src/ui/interface.ts` (the one `lightsUi.hover` call, if needed),
`src/ui/lights/guide/todo.ts` (`storyOf`). Not `fighting/duel/`, `fighting/fleet/`, `battle/`, `lighthouses/`,
`main.ts`, `lights.ts`, `lights-ready.ts`, `empire.ts`, `tuning.ts`, `src/i18n`.

## Asks

- **The relight's lack at the helm still goes to the toast (top), not the passing line.** Every lack line in
  sea/start.ts now goes through `sayLack` → `passLine` (the act world's `tell`, kit, chain hold, the relight
  refusals, `voyage.on('refused')`), and the sink sends lines to the bottom whenever she is steered. In the
  beacon scene, though, E on a lacking "Relight Firstlight · 400 gold" still shows "Relighting Firstlight takes
  400 gold" as the toast. So that press is said by a path outside these files, most likely the job frame's helm
  (src/empire/jobs/helm.ts, 08b's) calling `host.tell`. Ask: whoever owns helm.ts should say it with
  `passLine(stage, { key: 'sea-told', text })` from src/life/lights/tag/passing.ts.
- **Said pills still using `lc-sea-pop`:** the find pill (src/ui/lights/finds.ts, `find-bubble:`, hidden at the
  helm by CSS) and src/life/lights/sea/driftwood.show.ts. Their owners should move them to `passLine` or the
  tag's `lc-act-in`.
- **The red fort's guarded words** (red-fort.show.ts, 08b) are said with life 1e9. They now pass after 3.2 s,
  which is right for a passing line. If she is already within 40 of the beacon when the scene loads in the town
  view, they go to the toast. 08b may want to say them again on taking the helm.
- **The logbook tap pointing at a row's `at`** (todo.ts `TodoLine.at`) needs src/ui/lights/logbook.ts or
  guide/index.ts. The rows are listed, but a tap on one does not yet turn the eye there.
- **Name plates** ("Longship", "A burnt longship, adrift") now pass at the bottom like every other show.say
  line. If any of them should stay over the thing as a tag, they need a tag (and a reason to click it).

## Result   (the builder fills this in, then stops)

Built on `studio/platform/13-the-clickable-tag`, commits dd779f11 and the one with this Result.

- **Tag** (src/life/lights/tag/tag.ts, tag.css):
  - `actTag`, `tagWords`, `setHow` and `shakeTag`. Tags with words carry a click mark at their right end, or the
    E key cap on the helm's ringed act (never on touch).
  - A lacking tag's cap is dimmed and its border dashed. It shakes, and the lack is said as a passing line.
  - The sea's PriceTag and the trader's "Trade" are made by `actTag`. Wordless picture tags wear no mark.
  - The wheel's tag says "Take the helm" (`sea.take-helm`, in all nine languages, sea.lines.ts).
  - Deviation: the hover lift is `top: -2px`, not a transform, because bubbles are placed by their
    `style.transform`. Tags fade in with the new `lc-act-in` class, so `.lc-sea-pop` now means said pills only.
- **Hand** (src/ui/lights/index.ts, taps.ts `tapTargetAt`): the canvas cursor is a pointer over tap targets and
  met towns. Deviation: it follows the interface's own tap condition (`tray.state.idle || !isMischiefTool(item)`),
  not "nothing held", because the tray holds "Auto" by default.
  - Storyteller (`--wait 25000`, once he sits): a hand around him at about x 848–908, y 348–396, none on the sand
    round the fire.
  - Tide: a hand on the barrel at about x 164–212, y 396–444, none on the sand.
- **Passing line** (tag/passing.ts, sea/start.ts): `show.say` goes to `passLine`, and no floating said pills
  are made. When she is steered or at a job it is a line above the keys line (and above the frame's hint), at
  most two, 3.2 s. Otherwise it is the toast.
  - The gun's "A hit!" and "Short" are deleted (gun.show.ts, and gun.lines.ts in all nine languages).
  - gun, 30 s of sailing and firing: `.lc-sea-pop` stayed empty, and no hit or short was said.
  - red-fort, 30 s: the only pop was the find pill (finds.ts, not mine, see Asks). The guarded words came once
    above the keys line on coming back within reach.
- **Logbook hook** (src/life/lights/todo.ts, ui/lights/guide/todo.ts): `addTodos(stage, source)`. The rows are
  listed after the town stops, never done, and go when their source stops giving them. No show registers one
  yet.
- **Not done:** a lack said by E at the helm (the relight) still reaches the toast. See Asks.
- **Pictures, 1440×900 at scale 1** (`.context/platform-13/` in this worktree; each was opened and looked at, no
  overlaps):
  - pier-tags.png (quay, hovered and lifted) and launch-tags.png
  - helm-e.png (squads-fort)
  - helm-lacking.png (beacon, after spending gold on blocks: dashed, cap dimmed)
  - passing.png (beacon after E: the longship's name line passing above the keys line; the lack is still in the
    toast)
  - hand-storyteller.png and hand-tide.png
  - Script: src/life/lights/tag/testing/shots.mjs (port 5359; `--only`, `--wait`).
- **Checks:**
  - tag, taps, todo and content tests: 89 passed. Sea folder in parts: 96 and 45 passed. Every-scene seed 7,
    parts 0, 1, 2, 3 and 5: passed.
  - The berth seeds tests were not run: they are world-gen, and one hung a worker.
  - Typecheck and eslint on my files are clean.
  - Free digest: 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1, unchanged.

## After the merge (director, 2026-12-14)
Merged as `5e366380`. Free line unchanged, typecheck and lint clean, 612 targeted tests pass. Seen: the E cap at the
helm, the click marks on the quay's price tags, the dimmed dashed lacking tag. Asks: the sink's toast at the helm goes
to 13b (its file); the find pill and driftwood to 13c and 13d; the logbook row's tap to the eye to 13c.
