# Interface (Stage 1, branch `lights/1-interface`)

## Running note

**Art-1 fix pass** (branch `lights/1-fix-ui`, 2026-12-09; pictures in `.context/fix-ui/`, `fixNN-*.png`)
- Fix 4 hands (`src/empire/jobs/hand.ts` `chooseHands`, `stepAside`, tested in `hand.test.ts`): at most two, the
  fisher (a person fishing; never the rock alone or open water) and the tree in the light worth felling (not a
  bush) nearest the middle of the view, kept while about as near. None before chapter 2, at zoom < 0.5 or once
  the flat map starts, while a job or glide runs. A small paper bubble in ink (18×20, 70% until the pointer is
  near), tail on the fisher's head or the crown; steps up past the cards, tray, corners and discovery names;
  breathes softly when blocks are 0 and gold is under one block's price. The shell now gives the jobs the
  chapter, gold, blocks and blockPrice (`src/app/main.ts`).
- Fix 6 (`src/empire/jobs/glide.ts`, `frame.ts`): a 1.0 s glide in (dolly from the builder's picture, then down
  onto the spot looking at a point sliding to the job's) and 0.9 s out, input held off until down; the eye is
  prepared 4 s after start. Felling stands 0.8 back at eye 0.27, pitch −10 (trunk, notch and axe; the crown at
  the top); the crash is seen from 1.7 to the side and 0.8 up; dust is small puffs that thin. Fishing faces
  the most open water ahead and to both sides, from the rock's very edge; the rock is never within 5 of the
  cove (the wreck's hull filled the view).
- Fix 8 (`src/ui/pieces.ts` `EMPIRE_SPECIALS`, `lights/tray.ts`): specials at the end of Build after a dashed
  divider; the price replaces the name under the picture (name in the tooltip); short of gold: dimmed, price in
  `--lc-refuse`. The tray's width follows the fullest drawer now; a phone's row scrolls to new specials.
- Fix 9 (`lights/cards.ts`): The town asks = goal + bar, three 44×33 pictures (hover or tap names one, with its
  how-to line), the lowest want. Never opens by itself; the goal line peeks under the count for 6 s when the
  chapter or the goal's done count changes (and once on opening a saved empire past chapter 1).
- Fix 10 (`lights/words.ts` `goalWords`, tested): chapter 1 says the night's own line once the house is up;
  chapter 2 says what is left ("7 more people, and raise the flag", seven forms); later chapters as the rules say.
- Fix 12: on the flat map (zoom < max(0.5, flatStart)) the tray, key hints, corner links, hands and the count's
  goal and passing lines step back (`lc-lights-map`); the count stays.
- Fix 13: over the mist no wire cube on hover (`refusedByMist` in `gate.ts`); while pressed a soft red tile
  (`Ghost.refuseSoft`, ghost kind 3 in the shader at alpha 0.3); the pointer's line on the click.
- Fix 15: the phone home view fits ~31 columns across (`main.ts` homeCamera, Empire only); the goal line
  balances its two lines; The town asks clears the top-left buttons. 390×844 and 360×740 checked.
- Fix 16 (the interface's part) and fix 14: no tip jar or GitHub mark on Empire's screen (in Empire's menu on
  every screen instead); key hints on a faint paper strip; "Discovered!" on a paper tag 58 px above the
  building; the size hint once a visit; no focus ring on the Blocks count after a click.
- Not done here: a flag ceremony does not hide the hands (no signal from the town; the bubble steps aside from
  names and cards only, not from 3D bubbles). The axe's shape (report fix 6) is unchanged. Opening zoom and the
  wreck are the town fixer's; `main.ts` homeCamera's phone line was changed here, so expect a small merge there.

**Done, the first cut** (rules merged at `09a42acb`; where the art-1 fix pass above says otherwise, it holds)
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
