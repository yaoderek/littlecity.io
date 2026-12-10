# Interface (Stage 1, branch `lights/1-interface`)

## Running note

**Done**
- `src/ui/lights/**`: the count (gold, its rate in the smaller style, people, the happiness face and
  number; a soft tick-up), the gold card (one row a kind, biggest first; idle ones counted apart), The
  town asks (the goal with its progress, three to discover with the almanac's picture and how-to line,
  the lowest want in words; peeks by itself for 9 s when the goal changes), the tray (one Blocks count at
  the tray's start, styled as the Colour button; a tap opens Buy 1 / Buy 10 at `blockPrice`; special
  pieces only once `specials()` lists them, each with its price; Mischief gone), the hand through the
  Empire (`./gate.ts`: the game's own rules and the mist first, then `allows`; a refused edit shakes the
  Blocks count or the piece's price, with one line by the pointer), the opening (`?empire=1` with no
  save: dusk, no welcome card, no tutorial hand, no red dots, the goal in the count's place, a House in
  hand).
- Shell (`src/app/lights.ts`): the Empire is made with the record's `state.empire`, `see` after every
  edit and every dressing with the light field, `tick(now, play)` every frame (`state.play`, seconds
  played, kept), `snapshot()` saved with the world, and written at least every 15 s while it changes.
- Free build untouched: every path hangs off `host.lights`; in Empire nothing writes a Free build key
  (the almanac record, the land hint, the raiders switch are left alone).
- Words: 22 new lines in all nine languages. Gold is 金币 / ゴールド / 골드 / oro / ouro / or / Gold /
  altın (not yet in `docs/empire/glossary.md`: orchestrator, please add a Gold row).

**Waiting on**
- Rules (`lights/1-rules`, commit `Stage 1: the rules' first cut`): not there yet. Until then
  `src/ui/lights/api.ts` re-exports the contract's sketch and a small fake (`./testing/`). When it lands:
  `api.ts` becomes `export * from '@/empire/lights-api'`, the fake goes.
- `attachEmpire(view.stage, empire)`: not called yet. `src/empire/stage.ts` still holds the retired
  `EmpireStage`, and the retired life systems (`src/life/empire/**`) would read the new Empire as the old
  one and break. Called as soon as `stage.ts` takes the new `Empire` (Rules' first cut or the join).
- Town (`lights/1-town`): `src/life/lights/taps.ts` exporting `tapAt(stage, ray): boolean` and
  `setCoinTarget(fn: (() => [x, y]) | null)` (canvas pixels). The interface finds it by
  `import.meta.glob` (`src/ui/lights/taps.ts`), so nothing breaks while it is missing.

**Asks of the Rules owner**
- `allows` pays (it is under "done by the player"), so the ghost cannot ask it. The ghost refuses a
  Blocks piece only when `blocks` is 0. A dry-run (`allows(edits, { dry: true })` or `cost(edits)`) would
  let the ghost be exact for runs.
- Undo goes round `allows` (`game.undo()`): `see` should reconcile Blocks with the world it is shown.
- A special piece is bought as it is placed: on `{ ok: false, why: 'special' }` the interface calls
  `buySpecial(piece)` and asks `allows` again. Nothing bought is ever left unplaced.
- `goal.line` is put through `t()`: give it as an English line written with `t()` in your own file (so
  the translations test finds it), or already translated.

**Next**
- Unit 1 against the real rules; unit 6 once the Town's taps exist; unit 7 the browser test.
