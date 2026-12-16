# Slice 04d The start tuned: Almanac in the column, cheaper pieces, the axe, the seasons, farms      (core)
Branch: `studio/slice/04d-start-tuned`   Worktree: `prague/.context/wt-studio-slice04d`   From: lights/main (`54e1a8aa` or later)   Port 5391.

## Derek, 2026-12-16, after playing the start (his words; pictures in `.context/slice-04d/derek-*.png`)
1. "Have the Almanac either above or below the Missions, it's annoying where it is right now." (`derek-almanac-placement.png`:
   the sheet floats left of the Missions, over the town.)
2. "Stalls should only cost 1 block. It's ridiculous they cost 2."
3. "For cutting down trees: instead of hover to click, [put an Axe] in Tools, like [the other tools] act, and when you click
   on a tree with an axe, it will just do the cutting down thing. Much more intuitive; update the tutorial to reflect this."
4. "Option for Gun shouldn't show until the shipyard has been built." (`derek-gun-label-early.png`: the "Gun · 250 gold"
   tag by her pier.)
5. "Reduce dock cost so that you can build the starter dock for free or near-free: the first two [Docks] are free, the
   last needs to wait like 1 second [of income]. That way you can also get to the shipyard faster; right now it's too
   expensive."
6. "After building the dock, the next piece of advice should be: Set sail and get exploring!"
7. "Somewhere on one of the bars: Autumn, Year 1 or Winter, Year 1, to keep track of the seasons. A nice environmental
   detail I really want." (The Empire already has seasons/time of day somewhere: find what drives the look and show it.)
8. "Add the windmill and farm mechanics. Make the field pretty cheap: your default size is a batch of four [squares] for
   the field and it only costs one Block to place, so you can place more farms and fields. Otherwise blocks are unequal,
   because a house is a block too." So the second way for the stall (Slice 04 left it out: no bakery piece): wheat field
   (four squares a Block) → windmill → bread for the stall, as plain and guided as the orchard.

## What the player gets
1. The Almanac's sheet lives in the right-hand column, directly above or below the Missions card (your call which reads
   better), same width as the column or a little wider, never over the town's middle; the Missions stay readable.
2. The Stall costs 1 Block (keep the first-half-hour Blocks in balance: say the new numbers).
3. **The Axe** in the Tools drawer, a tool like the others: with it in hand the cursor is an axe over a tree she may fell,
   a click fells it (the existing felling, watched, Blocks in). The hover-to-fell icon goes. "Fell a tree" mission and
   its hint teach the Axe ("Pick the Axe in Tools, then click a tree"), the hand pointing at Tools then the Axe.
4. The Gun's tag and offer appear only once a shipyard stands.
5. Docks: the first two of hers free, then the price low enough that the third is about one second of her income at that
   point; the yard's dock pieces cheap enough that the shipyard is reached sooner (tune with Sea 24, who is making the
   first shipyard small: price per Dock is yours).
6. After her dock: the mission and hint "Set sail and get exploring!" (take the helm; done when she has sailed out some
   way or found something), then the shipyard mission.
7. "Autumn, Year 1" (the season and the year the game is in) in small type by the gold count or the Missions title, in
   the bars' manner, nine languages.
8. Farms: the Field places four squares for one Block by default (the brush's size 4 as its default in Empire); a windmill
   and a bakery chain that turns wheat into bread the stall sells, guided like the orchard ("Your stall wants bread: a
   field, a windmill, a bakery" or the orchard). Use the Empire's existing goods/chains (`src/empire/lights/home/`).

## Yours to touch
`src/ui/lights/guide/*`, `src/ui/lights/almanac.ts` and css, `src/ui/lights/index.ts`, the tray/tools (`src/ui/lights/tray.ts`,
the Tools drawer), `src/empire/lights/home/*` (prices, goods, offers), `src/empire/lights/sea/tuning.ts` (dock gold only).
Not the shipyard's form or card (Sea 24), not ships or the sea (Sea 25, Look 01).

## Every order of this batch
Model: Opus 5.5. About 150 turns, stop at 180. Read `docs/studio/HOW-TO-WORK.md` and `STUDIO.md` §3 first. Browser only
through `tools/turn.sh gpu` (two at a time across agents: wait your turn), one short run at 1440 × 900. Free build
unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`,
and `tools/free-graph.test.ts` passes (no Empire code in the Free game). Every player line through `t()` / `*.lines.ts`
in nine languages, same change. Empire old saves need not be kept (must open without throwing). Targeted tests only;
typecheck via `tools/turn.sh heavy npm run -s typecheck`. Prepared `ready=` scenes for what you change, pictures from the
built game in `.context/<order>/`, opened before saying a thing is in. Commit after each unit, no attribution lines.
Four other agents run beside you (Slice 04d, Sea 24, Sea 25, Look 01, Platform 19, each in `prague/.context/wt-studio-*`);
never touch their worktrees. If you must edit a file the order gives another, keep it small and say so in the Result.
Write the Result at the end of the order: what changed, scenes, pictures, what is not done, tests, Asks.

## Result (2026-12-16, branch `studio/slice/04d-start-tuned`)

Seven of Derek's eight notes are in, and so is the director's added note: the Almanac grows with her economy. Each one
was seen in the built game on seed 7. Farms (note 8) are only begun. See "Not done".

**What changed**
1. **The Almanac sits in the right-hand column, directly under the Missions.** When the Missions are not shown, it
   sits under its button instead.
   - It is 312 px wide (the Missions are 264) and its right edge lines up with the column's.
   - The three tries are drawn a little smaller to fit.
   - On a screen with less than 300 px free under the Missions, it stands beside the column as before
     (`almanac.ts` `place`).
2. **Every Stall costs 1 Block, never gold** (`BEFORE_GOLD.stallBlocks` 1, `home/rules.ts`). Blocks in the first half
   hour: two houses (2), a Stall (1, was 2) and the orchard's trees (1 each). The dock's Blocks are unchanged.
3. **The Axe is in the Tools drawer**, after Erase, from the start.
   - With the Axe in hand, the pointer is an axe. Over a tree she may fell, the axe is raised to chop.
   - A click on that tree sends somebody to fell it (the felling she already had; the Block comes in). A click
     anywhere else says "Click a tree".
   - The timber bubble that came up when hovering over a tree is gone.
   - "Fell a tree": the hint says "Pick the Axe in Tools, then click a tree to fell it for a Block." The hand points
     at the Tools tab, then at the Axe. With the Axe in hand, the hint says "Click a tree…" and the arrow is on the
     nearest tree.
   - The Axe's picture and cursors are drawn in `src/ui/lights/axe.ts`; Free build's icons are untouched.
4. **The Gun's tag ("Gun · 250 gold") shows only once a shipyard stands.** Seen absent in `set-sail` and present in
   `yard`.
5. **Docks: her first two are free, then 1 gold each.** In the first half hour she earns 0.4 to 0.7 gold/s, so the
   third Dock is about 2 seconds of income.
   - The pier of three costs 1 gold.
   - A four-part yard's 20 Docks cost 20 gold (was 200). Sea 24's small yard costs a few gold.
   - The Dock shows no price on the bar while it is free, then the coin and 1.
   - The Missions row says "Build her a dock · 1 gold".
   - The rule is `docksGold(n)` in `sea/tuning.ts`. The Empire has a new optional `dockPrice()`.
6. **After her dock: "Set sail and get exploring! Take the helm of your boat."** This replaces "Click your dock" and
   "Launch a ship".
   - The hand points at her wheel ("Take the helm").
   - The Missions lead with "Set sail and get exploring!". It is done once she has sailed 14 columns from where she
     took the helm, or found something while at the helm. Then the shipyard comes.
7. **"Summer, Year 1" sits at the right end of the Missions title**, in the title's own small italic. The season is
   the sky's own. The year is counted from play time: a new Empire starts late in Summer of Year 1, and each spring
   begins the next year (`season.ts`, nine languages).
8. **Farms (begun only):** in Empire the Garden (wheat grows on it by a Mill) is picked up two by two, so it lays four
   squares at once. This needs a one-line hook in `interface.ts`: `startLength`.
9. **The Almanac grows with her economy** (the director's added note; `home/discover.ts` `suggest` with an
   `Economy`).
   - **Work.** A building's work is its Blocks plus a third of a Block for each free square, such as a path square.
     So the Plinth (4), the Country lane (6) and the Market cross (11) no longer count as 1.
   - **What it leads with.** It shows buildings whose work is close to a target size. The target is 4 at the start
     and grows by 1 with each building found.
   - **The limit.** It shows nothing larger than 4, plus the buildings found, plus half of what she could spend
     within two minutes.
   - **Affordable first.** Buildings she can pay for come first: her Blocks, two minutes of her gold, and any special
     piece in them held or within reach.
   - **New block kinds one at a time.** Buildings made only of kinds already on her bar come first. Of the three
     tries, at most one brings a new kind, and that one brings only one. On the yard scene, "New block: Fence"
     arrived alone.
   - The Dug river is dug with the land tools, so it counts as more work.

**What she sees in the Almanac on seed 7** (built game):
- **At the start** (`almanac-step`): Tall house, Stilt house, Townhouse.
- **After the orchard** (`orchard-sold`): Tall house, Cliff house, Stilt house.
- **After the shipyard** (`yard`, 5,000 gold): Paddock, Dug river and barge, Row house.

**Scenes**
- New: `?empire=new&ready=set-sail`. Her boat is mended at her new dock, the note says "Set sail…", and the hand is
  at her wheel.
- Changed:
  - `fell-tree` now teaches the Axe.
  - `yard-guide` now counts `set-sail` as taught.
- Also opened: `almanac-step`, `orchard-sold`, `yard`, `dock-guide`, `mend-mission`.

**Pictures** (built game, 1440 × 900 at 1x, in this worktree's `.context/slice-04d/`; I looked at each):
- The Almanac: `almanac-start.png`, `almanac-after-orchard.png`, `almanac-after-shipyard.png`. The last also shows the
  Gun's tag and "New block: Fence".
- The Axe: `fell-hint.png`, `axe-in-tools.png`, `axe-over-tree.png`, `axe-felled.png`.
  - The cursor does not show in screenshots. The script read it from the page: the raised-axe cursor over the tree.
  - After the click, one person had been sent to fell it.
- `set-sail.png`
- `dock-free.png` (the Dock with no price)
- `stall-one-block.png`
- The script is `.context/slice-04d/shots.mjs`. It runs vite preview on port 5391.

**Tests**
- New: `sea/dock-gold.test.ts`, `home/almanac-grows.test.ts`, `ui/lights/season.test.ts`.
- Changed: `guide/half-hour.test.ts`, `guide/todo.test.ts`, `home/ideas.test.ts`, `discover.test.ts` and
  `ui/lights/tools.test.ts`.
- All 236 targeted tests pass, across 27 files: guide, ready/start, scene, guide-kept, i18n content, free-graph,
  tools, spar-hand, season, dock-gold, home, discover, gun, length and words.
- Typecheck and eslint are clean on every changed file. The Free digest is still `78d81893…`.
- `perf:edit` is over budget on every line, including resolve, which this change does not touch. 04c found the same
  on the trunk on this busy machine. What I touched runs on a look (the dock count) or is less work per frame (tree
  hovering now runs only with the Axe in hand).

**Not done, and judgement calls**
- **Farms (note 8) are only begun**: Garden lays four squares by default, nothing more. What is left:
  - The Garden squares are still free. Derek's "one Block for four" would make them dearer than they are now; I kept
    them free and ask below.
  - There is no guided bread chain yet: "Your stall wants bread: a field, a windmill, a bakery".
  - The rules already chain wheat field (four or more Garden squares within two of a Mill), then Mill, then bakery,
    then loaves at the Stall. But a bakery is a shop the bread rule (L51) picks, and the Mill costs 90 gold. Making it
    as plain as the orchard needs its own order: a pencilled field plot by a Mill, and a clear "bakery" piece or rule.
- **The Axe's guide** does not move the hand from the Tools tab to the Axe on the same frame. Opening Tools shows the
  interface's own "Nothing in hand" line for a moment, then the note and the hand return on the Axe.
- **`start.fell`** ("Hover over a tree…") is no longer said. It is left in `start.lines.ts`, as are `half.dock-click`
  and `half.log-click`.
- **The new Almanac order still offers buildings that want a place**: the Stilt house wants water and the Cliff house
  a cliff. Seed 7's terraces have both, but they are not as plain as a Tall house.

**Asks**
1. **Interface owner**, three small shared edits, none of which change Free build:
   - `src/ui/pieces.ts`: the `EmpireToolId` `'axe'` in Empire's Tools only, with `isToolId('axe')`.
   - `src/ui/interface.ts`, one line: `heldLength` asks `lightsUi.startLength`.
   - `src/empire/lights-api.ts`: optional `dockPrice()`, optional `played`, and `suggestions({ isNew })`.
2. **Sea owner**: `src/empire/lights/sea/rules.ts` now charges `docksGold(n)`, with her first two Docks free, and
   keeps the Dock count in the `dock-gold` bag.
3. **Fighting owner**: `gun.show.ts` hides the long gun's tag until `yards().length > 0`. It is display only; the rules'
   `unfit` is unchanged.
4. **Sea 24**: the "Set sail" step now sits between her dock and your yard steps. `yardAsked` reads `sailed(f)` where
   it read `clicked(f)`, and `yard-guide.scene.ts` teaches `set-sail`. Expect small merge conflicts in
   `half-hour.ts`, `todo.ts` and that scene.
5. **Director, for Derek**:
   - Should Garden squares cost 1 Block per four, as he said? They are free now.
   - Who builds the guided bread chain (above)?
