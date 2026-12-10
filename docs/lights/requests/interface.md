# Interface (Stage 1, branch `lights/1-interface`)

## Running note

**Done** (rules merged at `09a42acb`, the first cut)
1. Wiring (`src/app/lights.ts`, `src/app/main.ts`): `createEmpire(seed, state.empire, now)`; `see` after
   every edit (from the game's `changed`, so the next `allows` knows of it) and at every dressing, with
   the light field; `tick(now, play)` every frame (`state.play`, seconds played, kept); `snapshot()` saved
   with the world, written at least every 15 s while the Empire changes. The hand (`src/ui/lights/gate.ts`)
   asks the game's own rules and the mist first, then `allows`; a special piece not held is bought as it
   is placed. The town is given the Empire and the landing (`useEmpire`, `setLanding`), not through
   `src/empire/stage.ts` (see below).
2. The count (`count.ts`): gold, its rate in the smaller style ("+3.2/s"; grouped under 100,000, the
   language's short form above), people, the happiness face and number; a soft tick-up. Tapping the gold
   opens the gold card (`cards.ts`): one row a kind, biggest first, idle ones counted apart.
3. The tray (`tray.ts`): one Blocks count at the tray's start, styled as the Colour button; a tap opens
   Buy 1 / Buy 10 at `blockPrice`; special pieces only when `specials()` lists them, each with its price
   (or ×n when held); the Mischief drawer gone. A refused edit: the ghost says no first (it asks
   `allows`), the Blocks count or the piece's price shakes, one line by the pointer.
4. The town asks (`cards.ts`): the goal (through `say()`) with its progress, three to discover with the
   almanac's picture and how-to line, the lowest want in words; peeks by itself for 9 s when the goal
   changes. Opened from the people and happiness, or the goal line.
5. The opening: `?empire=1` with no save (and `?empire=new`): mid-dusk, no welcome card, no tutorial
   hand, no red dots, the goal in the count's place, a House in hand.
6. Taps (`town.ts`): a click with nothing or a piece in hand is first the town's `tapAt`; where the
   count's coin and the Blocks count are goes to `setCoinTarget` / `setBlocksTarget`. Found by
   `import.meta.glob`, so it works the moment `lights/1-town` is joined and breaks nothing before.
7. Browser test: `src/ui/lights/lights.e2e.test.ts` (the opening to the first house and its block, 1440×900
   and 390×844 with touch).
- Free build untouched: every path hangs off `host.lights`; in Empire nothing writes a Free build key
  (the almanac record, the land hint, the raiders switch). 22 new lines in all nine languages.

**Waiting on**
- `attachEmpire(view.stage, empire)` (`src/empire/stage.ts`): not called. The retired life systems
  (`src/life/empire/**`) read whatever is attached there as the old `EmpireStage` and would throw. The
  Town owner's `empireOf` reads `useEmpire` first, which the shell calls. Call `attachEmpire` at the
  join, once the retired systems are deleted (one line beside `townPlays` in `main.ts`).
- Translations of the Rules owner's goal lines (`src/empire/lights/empire.ts:137-139`): missing, so
  `tools/translate/lines.test.ts` fails on any branch with the first cut until they are added.
- Glossary: a Gold row (金币 / ゴールド / 골드 / oro / ouro / or / Gold / altın, as used here).

**Notes for the Rules owner**
- Undo and redo go round `allows` (`game.undo()`): an undone erase can re-place a piece the Blocks no
  longer pay for. Not guarded in the interface yet.
