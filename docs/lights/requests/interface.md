# Interface: running note

## Derek's trader fixes (branch `lights/3-interface-b`, from the trunk with Stage 4)

- **Still cards and bubbles over boats**: the trader's Trade bubble and card, the boat's wheel and relight
  bubbles and a ship's card are anchored to her masthead in a frame without the swell (`STEADY` in
  `towns.system.ts`, `sea/boat.system.ts`, `ships/fleet.system.ts`): they follow where she lies, never her bob,
  heel or sway. Measured: 0 px of movement over 3 s with the camera still. Finds' bubbles and the guns' were
  already on fixed points.
- **No timer on the trader's card**; the shipyard's build bar stays.
- **The Blocks tile**: it showed the rules' count the moment blocks were won, then stood still while the cards
  flew in (her crates' cards came 20 s later, as the crew set each down), so it read as "not going up". Now
  `gold.system` reports each block card landing (`onBlockCards`, `blockCardsNow`, `expectBlockCards`), the tile
  shows `blocks-shown.ts`'s number (rises with each landing; equal to the rules' within 2 s when nothing flies;
  bought at its own tag at once; spending at once), and her blocks' cards fly from her deck when paid for.
- **The block picture**: a neat stack of three plaster-and-timber blocks (`block-icon.ts`, and the flying card
  in `src/parts/lights/art.ts`), in place of the two little houses.
- **Stars** at a discovery fly to the almanac's button (`setAlmanacTarget`), which bumps as they land.
- **A scene's opening**: the loading drawing goes with the town's first frame in Empire (it waited for the
  dressing, ~9 s in a scene); a find the rules count as found in the first 4 s is not announced (it was found
  before; its tag was pinned at the screen's edge). Checked: loader gone at 0.5 s, no Found! tag in 10 s
  (`ready=voyage`); her 18 blocks: tile 12 until her cards land at about 2 s, then 15, then 30.


## Stage 3 join (on `lights/3-interface`, for the trunk to fast-forward)

Merged `lights/main` (01133702…0131d1d1) then `lights/3-towns` (0d64ecdc). Resolved:
- **Locales**: the union of both sides' keys, then `npm run translate -- --tidy` (0 missing, 0 stale, 996 lines).
- **The map** (`src/render/worldmap*.ts`, `index.ts`, `api.ts`): the trunk's new map taken whole (marks drawn by
  `mapmarks.ts`, tapped through `markAt` / `MAP_MARK_EVENT`); the Towns owner's intents ported into it: a survivor
  town's own light is no lamp of the player's; a met town is a banner mark with its name (`town:<id>`, opens its
  card), an unmet one its smoke (`smoke:<id>`, says its line); a raid under way a longship mark (`raiders`, not
  tapped). Never merged with a find's mark. The shell hands `towns` and `raid` to `setMist` (`lightsUi.mapTowns()`).
  The interface's own chart tap (`chartTap`) and DOM raid mark are gone.
- **The mist field patched round a change** (`mist.ts` `mistFieldPatch`, Towns): rebuilt for the trunk's field (r the
  light's edge as a capped distance, a the clear columns); exact within the reach; `mist.test.ts` and
  `mist.patch.test.ts` both pass.
- **The surface shader**: the trunk's `max(mist, mistLamp)` with the Towns owner's smoke left out of the mist.
- **`finds.ts` (world)**: the trunk's "not beside another find" with Towns' "not by a town".
- **`main.ts` / `lights.ts`**: every owner's block kept (Defence, Voyage, Towns, Shore's fire, the trunk's lamp).

Wired: the raid's end from the rules' `raidEnded` (the `raidOver` wrap is gone); the rules told of the pencil
(`pencil.ts`, `{ entry, at: the outline's corner }`, and null when it fades; Shore's own call in `pencil.system.ts`
still passes the old shape without `at`, and is overridden by this within a frame); "Hands wanted" lettered over each
board (`wanted.ts`, from `wantedOn`); the `touched` listeners removed when the page is left for good (`LightsRun.dispose`
on `pagehide` not persisted).

Fixed what the merges broke:
- **Paid Mend never progressed** (`defence.test.ts`): the Finds owner's keep held every ruin in an empire with no
  finds host. A building whose mending was paid for (scaffolding up) is now seen through even where the town keeps
  its ruins (`director.ts mendTick`; Free build unchanged, digest the same).
- **Raiders landed on a survivor town** (seen in the smoke run): the planner chose the part with the most doors,
  a survivor town's. Landings are now only on the player's own shore (`landOk`, through `planRaid`'s part choice;
  `src/life/raid/site.ts`, `raids.ts`, `raid.system.ts`, and Defence's `raid.system.ts`), and the shell's clear land
  is the player's own light (`landClear`, not the field with the towns' lights). Tested in `lights-ready.test.ts`.

---

## Stage 3 (chapter 4, "Not alone"), branch `lights/3-interface`

**Done** (each a commit; `lights/3-towns` merged in three times, last at its `31552fc6`, its running note in)
1. **The trader's card** (`src/ui/lights/towns.ts`). The Towns owner's bubble over her calls `openTrader` (wired in
   `main.ts`: `startTowns({ …, openTrader: () => ui?.lights?.openTrader() })`; a second tap closes it). One card, the
   welcome card's size (264 px, title 14.5, body 13, the same paper, ink and corners as The town asks: measured
   side by side): "Calder's trader" with the town's banner (own colour at the hoist, the stance's cloth); two rows,
   each a picture and a line ("27 gold a block", "From your Bakery", "Catch it yourself"), the button under them
   the card's width ("Buy 16 blocks: 440 gold", "Sell a load of fish: 40 gold"); a deal done reads "✓ Bought" /
   "✓ Sold"; a hand-caught load taken reads "Go fishing while she is here: the catch is hers". Deals go through the
   Towns owner's `towns.deal(i)` (it plays the crates), never the rules' directly. How long she stays: a thin
   mark draining (eased width, no number). The card stands beside her mast (`drawnTrader`), 56 px clear of her
   bubble; closes when she leaves.
2. **A town's card** (same file). Opened by a tap on a met town in the world (within 10 columns of its middle,
   whatever is in hand but a mischief tool) or on the map (`chartTap`: within its drawn light or 30 px); name,
   banner, stance in a word, standing as five pips (standing / 20), "Makes" and "Wants" as two small pictures
   (`goods.ts`, eight goods and a lot of blocks, inked 24 × 24), when her trader next comes ("in about 3 minutes",
   "nearly here", "at your shore now"; rounded to 30 s, never ticking), "Give 50 gold" (refused plainly: "Not enough
   gold", "They will take no more gifts today") and "Sail there" (the helm toward its berth). An unmet town's smoke
   on the map says only "Smoke. Someone lives there." by the pointer. Stands beside the town clear of its light;
   on a phone, with no room beside, under or over it; never over the tray.
3. **Mend and the powers on Empire's Tools** (`src/ui/pieces.ts` `EMPIRE_TOOL_IDS`, `lights/tray.ts`, `lights/words.ts`
   `onTray`). From chapter 4 the Tools drawer is Change, Paint, Erase, Hand, Mallet, Mend, Lightning, Bomb, Big One
   (nine: keys 1–9). A power with none held shows its price where its name is, as the special pieces do (dimmed and
   red when short); a tap buys one and it is in hand; short: the price shakes, "Not enough gold". Held: its name
   again and the count as a small badge on the button's corner. When the last is spent the tool is put down.
   **Mend's price at the cursor** (`lights/mend.ts`): with Mend in hand over a damaged building, a pill by the
   pointer ("3 blocks" or "44 gold"; red when it cannot be paid; nothing over a whole building or one already paid
   for), from the Defence owner's `mendQuote`, asked again when the pointer moves or every 0.4 s. **No Rebuild
   switch** in Empire's menu (`interface.ts` passes `rebuild` only in Free build).
4. **The raid** (`lights/raid.ts`). On the rules' `raid`: one line under the count, "Sails in the mist! Raiders are
   coming." or "Thornwick warns: raiders are coming." (the first friendly town met); a small longship mark on the
   map where they come from (clamped to the edge) while it is on. The base game's "Raiders off the coast!" note is
   not raised in Empire (`scene-note.ts` `NOTED_IN_EMPIRE`, chosen in `main.ts`). At the end: "Seen off." / "Seen off,
   but they took 12 gold." / "They burnt 2 buildings and took 40 gold. Mend them: Tools, Mend." The guns' bubbles
   are untouched.
5. **Chapter 4's goal**: `chaptersReady: 4` (main.ts); The town asks shows its two parts, each ticked ("Trade with a
   survivor town", "See off a raid, or mend after it") in place of the bar; the goal line says what is left.
6. **Tests**: `src/ui/lights/{towns,raid,mend,tools}.test.ts` and additions to `words.test.ts` (the deals' words, the
   pips, the trader's time, what a tap on the map or the world is on, the raid's lines, Mend's pill, the Tools
   drawer in Empire and Free build's unchanged). 43 new lines in all nine languages.
- **Found and fixed on the way**: the count's passing line showed through The town asks / the gold card (now
  hidden while one is open), and on a phone ran under the compass buttons (now kept clear, as the goal line).

**Hooks outside `src/ui/lights/`** (all inert in Free build)
- `src/ui/pieces.ts`: `EMPIRE_TOOL_IDS`; `trayItem`, `drawerItems`, `drawerOf` take `empire` (Free build's calls
  unchanged; `tools.test.ts` checks both).
- `src/ui/tray.ts`: `drawerOf(…, opts.empirePieces)` in three places.
- `src/ui/interface.ts`: `cellAt` handed to the lights UI; a click on the flat map goes to `lightsUi.chartTap`; hover
  and hover end to `lightsUi.hover`; `rebuild`/`setRebuild` only without Empire.
- `src/app/scene-note.ts`: `sceneNote(ui, now, noted)`, `NOTED_IN_EMPIRE`.
- `src/app/main.ts` (marked "Interface, Stage 3"): `chaptersReady: 4`, `towns: townsSource(lightsBoot)`, `openTrader`
  on `startTowns`, the scene note's kinds.

**Asked of others**
- **Rules**: an event when a raid ends (`raidEnded { id, loss }`). The interface hears the loss now by wrapping
  `empire.raidOver` (`raid.ts`, restored on dispose): it works, but an event is the honest seam.
- **Towns** (all of `towns.md`'s asks are met): `openTrader` passed to `startTowns`; deals only through `towns.deal(i)`;
  a town's card reads `WorldPlan.towns`, `empire.towns()` and `BAND_CLOTH`; "Sail there" does what `__lc.towns.sail(id)`
  does (the helm toward its berth); her card stands beside `drawnTrader(stage)`. The "A town of survivors" toast is
  left as yours.
- **`touched(play)`**: the Defence owner's wiring survived the merges (`src/app/lights.ts`: one capture listener each
  for pointerdown, keydown and wheel on the window, so once per input); nothing else calls it. Its listeners are
  never removed when the empire is put away (the orchestrator's to judge at the join).

**Checks**: `npm run typecheck`; eslint on every file touched; `npx vitest run src/ui/lights tools/translate
src/ui/actions.test.ts src/life/lights/towns` (all pass; `src/app/lights.test.ts`'s "broken save" timed out once
under load and passes alone). Five browser runs (`.context/interface/look.mjs`, seed 3 `chapter=4`): three at
1440×900, two at 390×844 with touch. Pictures `.context/interface/run5-*.png` and `run2-*.png` (desktop) and `run4-*.png` (phone).

**Not done**
- On a phone there is no hover: Mend's price is not shown before the tap (the gate's refusal still names the gold).
- On the phone's map a town's card can stand over the raid's mark when both are up at once.
- The trader's call can only be waited for (45 s of play after chapter 4 begins): there is no dev handle to bring
  her early.

---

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
