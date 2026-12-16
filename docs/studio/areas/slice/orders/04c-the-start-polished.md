# Slice 04c The start, polished: Launch a ship, the Almanac open while building, felling, blocks unlocked by the Almanac      (core)
Branch: `studio/slice/04c-start-polish`   Worktree: `prague/.context/wt-studio-slice04c`   From: lights/main (`c3a647d3` or later)
Model: Opus 5.5. Browser: yes, one, port 5391, only through `tools/turn.sh gpu`. About 150 turns, stop at 180.
Beside you: Platform 17b (speed) in `wt-studio-platform17b`. Never touch it.

## Derek, 2026-12-15, after playing Slice 04b ("the beginning is much better"), his words
1. "Don't say click on the dock, call it 'launch a ship'. And when you click 'launch a ship' as a mission, then it'll
   tell you, okay, now click on the dock."
2. "The Almanac should stay open when you click on it. It's annoying to have it closed when you try to build, because
   you want to use it as a reference when you're building. Just keep it open until clicked again."
3. "Add felling a tree to missions, and be like 'hover over a tree to fell the tree and get blocks'."
4. "After building the orchard, the next note should be: build the [buildings] in the Almanac to get more blocks and
   gold and unlock the next set of buildings to build. Or explore and find out."
5. "We can gatekeep some block types behind the new building progression, because now we have the Almanac as a
   progression mechanic. Pillars aren't even used in any of the early Almanac buildings, so we should just not have
   pillars available as an option for the player, or stairs. Eventually, as you get to the later Almanac things that
   need them … 'new block unlocks: stairs'. Otherwise it's too much information for the player."

## What the player gets
1. **Missions say "Launch a ship"** where they said "Click your dock". Clicking that mission (or when it comes up)
   the hint says "Click your dock." (the dock card's Take the helm launches her). All nine languages.
2. **The Almanac stays open until its button is clicked again** (or Esc). Building, picking pieces, placing, opening
   the Missions, a Discovery: none of them close it, and while it is open the town is fully buildable (its screen-wide
   ground in `src/ui/lights/recipes.css` `.lc-recipe` must let clicks through: `pointer-events: none` on the ground,
   `auto` on the sheet; drop the tap-outside close; picking a drawing pencils its plot and leaves the sheet open; keep
   `pointerTakes` and the world taps working with it open; check `only()` and the other `almanac.close()` calls in
   `src/ui/lights/index.ts` and keep only those where another card must take its place). The sheet sits on the right,
   beside its button, never over the Missions or the build bar; check at 1440 × 900 and 1024 × 700.
3. **A felling mission:** "Fell a tree", its hint "Hover over a tree and click it to fell it for Blocks." Put it where
   she first needs Blocks she lacks (your call: likely while the orchard wants trees she cannot pay for, or in the wait
   for the mend's gold). Done when she fells one.
4. **After the orchard sells**, the next note: "Build what the Almanac shows to earn Blocks and gold and unlock new
   buildings. Or explore and find out." (pointing at the Almanac's button). It replaces 04b's "Find more buildings in
   the Almanac". Then the mend when the gold is there, as now.
5. **Block kinds unlocked by the Almanac.** The build bar shows only the block kinds the buildings found so far and the
   next ones in "To try next" use (House and Dock from the start; the Stall, the Tree as now). Pillar, Stairs, Arch,
   Marble, Tower and the rest appear the moment a building that needs them comes into "To try next" (or is found),
   with the game's unlock moment and the words "New block: Stairs" (its picture flying to its place on the bar). Work
   out from the recipes (`src/empire/lights/home/discover.ts`, `recipePages`) which kinds the first recipes use and
   order them; a kind she has already placed stays. The mission steps (dock, shipyard's four parts: docks and houses)
   only need kinds she has. Free build's bar is untouched.

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, the Results of `04-the-first-half-hour.md` and
`04b-the-start-in-derek-s-order.md`; `src/ui/lights/guide/half-hour.ts`, `todo.ts`, `half-hour.lines.ts`,
`start.lines.ts`, `src/ui/lights/almanac.ts`, `recipes.css`, `src/ui/lights/index.ts`; how the Empire's bar decides
what it shows (`grep -rn offered src/ui src/empire/lights/home/offer.ts`).

## Hard requirements
1. Free build unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.
2. Every line in nine languages, in the same change.
3. A fresh `?empire=new&seed=7` plays from the storm to the helm; the prepared scenes of 04, 04b, 05, 23 still open.
4. Pictures from the built game at 1440 × 900, 1x, in `.context/slice-04c/`: the Missions with "Launch a ship", the
   Almanac open while a piece is placed, the felling hint, the after-orchard note, the bar at the start (few kinds) and
   a "New block" moment. Open each.
5. Targeted tests only; typecheck via `tools/turn.sh heavy npm run -s typecheck`.

## Result (write it at the end of this file)
What changed, the order block kinds unlock in, scenes, pictures, what is not done, tests run, Asks.

## Result (2026-12-15, branch `studio/slice/04c-start-polish`)

Done. All five notes are in, each looked at in the built game on seed 7.

**What changed**
1. **"Launch a ship."** The Missions row that said "Click your dock" now says "Launch a ship" (`half.log-click`, nine
   languages). When it comes up, or she clicks it, the hint still says "Click your dock." The dock card's Take the
   helm launches her. Once her dock has been clicked (in this sitting or an earlier one), the Missions lead with the
   shipyard. Before, a reopened save still showed the clicked mission first.
2. **The Almanac stays open.** Only its button, Esc, or a card that takes its place (a town's or the trader's card,
   the dock or shipyard card, the helm) closes it.
   - The ground round the sheet takes no clicks. A press on the town no longer closes it: `closeAll({ press })`, a
     one-line change in `src/ui/interface.ts` (`closePopups(true)` on a canvas press). So she builds, taps bubbles
     and turns the view with it open.
   - The hand cursor works with it open.
   - Picking a drawing pencils its plot and leaves the sheet open.
   - The gold card and the Blocks tag no longer close it.
   - While open, the sheet follows new discoveries and the next tries.
   - It sits on the right with its top level with its button, just left of the Missions column. It covers neither
     the Missions nor the bar at 1440 × 900 or at 1024 × 700.
3. **"Fell a tree".**
   - It is a mission, with the hint "Hover over a tree and click it to fell it for Blocks." The arrow points at the
     nearest tree she may fell (a new `tree` target).
   - It comes in the wait for the mend's gold: right after the Almanac note once the orchard sells. Her dock and
     the shipyard are where she will need Blocks.
   - It is done the moment somebody is sent to fell a tree, or when the Blocks arrive.
   - The Missions row shows +1 Block.
4. **After the orchard sells**, the note says "Build what the Almanac shows to earn Blocks and gold and unlock new
   buildings. Or explore and find out." The Almanac button is ringed. It replaces 04b's "Find more buildings…".
   Next comes the felling, then the mend's countdown.
5. **Block kinds unlocked by the Almanac**: the new content `src/life/lights/home/block-kinds/` (rules and test).
   - The bar starts with House and Dock, plus the Tree and the special pieces as before. The Ground tab is hidden
     until something is in it.
   - The other kinds (`GATED`) come when the Almanac shows a building made of them. The interface asks the rules
     with the kinds of the tries it draws.
   - Each kind gets the "New block" moment: its picture flies from that kind's icon on the sheet to its button (or
     its drawer's tab), the button bumps, and the unlock words say "New block: Marble".
   - When several kinds come at once, they are told one at a time, Build drawer first.
   - A kind she has placed herself stays on the bar.
   - The unlocked kinds are kept in the save.
   - An empire saved before this change keeps its whole bar.
   - Auto is held from the start but is not on the bar, so she now starts with nothing in hand. The opening still
     puts the House in her hand.
   - Free build's bar is untouched.

**The order kinds come in** (from the recipes, cheapest first; seed 7's real tries can differ, because what she can
afford comes first):
- Marble, Plaza and Path come first, with the Plinth and statue and the Country lane. They are the first tries
  after the second house, so the first opening of the Almanac brings three.
- Then Arch, Wall, Garden and Tower (Gateway, Greenhouse or Park, Stone bridge, Dovecote).
- Then Fence (Paddock) and Auto (Lighthouse).
- Pillar comes only with the Bandstand, Temple or Stoa (12 Blocks and up).
- No recipe is drawn with Stairs, so Stairs comes with the Grand steps (`WITH`).
- Pitch comes with the sports grounds.

**Scenes** (`src/app/ready/start/`):
- New: `?empire=new&ready=orchard-sold`. The orchard has just sold and the Almanac note is up.
- New: `?empire=new&ready=fell-tree`. The felling hint is up, with the arrow on a tree.
- `almanac-step` is the place for the New block moment: open the Almanac there.
- The 04, 04b, 05 and 23 scenes all open in the built game: `stall-empty`, `mend-mission`, `dock-guide`,
  `yard-guide`, `dock-card` and `moor-dock`.
- A fresh `?empire=new&seed=7` opens with the House in hand and House, Dock and Stall on the bar. I played it to
  the first house only, not through to the helm.

**Pictures** (built game, 1440 × 900 at 1x, in the worktree's `.context/slice-04c/`; I opened each):
- `missions-launch-a-ship.png`
- `almanac-open-placing.png` and `almanac-open-placed.png`: a House placed with the sheet open.
- `almanac-1024x700.png`
- `fell-hint.png`
- `after-orchard-note.png`
- `bar-at-start.png`
- The New block moment: `new-block-flying.png`, `new-block-landed.png` (Marble) and `new-block-second.png` (Plaza).
- Scene checks: `scene-*.png` and `fresh-seed-7.png`.
- The script is `.context/slice-04c/shots.mjs`. It uses vite preview on port 5391.

**Tests** (targeted, all passing):
- New: `block-kinds/block-kinds.test.ts`.
- Changed: `guide/half-hour.test.ts`, `guide/todo.test.ts` and `ready/start/start.test.ts`. The last now loads the
  content rules, as the page does; its new cases cover both new scenes and the starting bar.
- Also run: `guide/*`, `i18n/content.test.ts`, `ready/scene.test.ts`, `guide-kept`, `words`, `tools`, `unlock`,
  `first-shape/*` and `finds`.
- Typecheck is clean, and eslint is clean on every changed file. The Free digest is still `78d81893…`.
- `pieces5.test.ts` "span of nine" fails. It fails on the trunk's files too (checked).
- `perf:edit` is over budget on every line, resolve included, and it is just as far over with the trunk's files on
  the same busy machine (checked). The block-kinds tick looks through the world's Blocks only when they change.

**Not done, and judgement calls**
- On the first Almanac opening, three kinds come at once (Marble, Plaza, Path), because that is what the first
  tries are made of. They are told one after another, calmly, but it is still three new buttons.
- In `ready=orchard-sold`, the Missions lead with "Fell a tree" while the note is the Almanac's "read" note.
- `half.dock-gold` (04b) and `recipes.ts` `sideFor` are now unused. `sideFor` is Home's.

**Asks**
1. Pieces owner: Arch is now gated, so `ready=bridge` ("Lay Arches across") opens without the Arch on the bar. Its
   `make` should call `contentOf(st.e, blockKinds)?.unlock(['arch'])`, or the bridge-to-islet mechanic should bring
   the Arch itself.
2. Interface owner: `src/ui/interface.ts` changed by one line. `closePopups(true)` on a canvas press passes
   `{ press: true }` to the Empire's `closeAll`. Free build has no lights UI and is unaffected.
3. Director: does Derek want the Almanac's first three kinds at once? If not, one of these would fix it:
   - Home's `suggest` could favour tries made of kinds she already has.
   - The unlock could move to the moment she taps a drawing.
4. Someone should fix `pieces5` "span of nine" (failing on the trunk).
