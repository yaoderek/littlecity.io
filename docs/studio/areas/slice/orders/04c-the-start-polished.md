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
