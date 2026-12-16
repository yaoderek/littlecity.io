# Slice 04f The start fixed: the yard's house, the orchard told plainly, felling by right-click, bubbles on hover, a blue boat      (core)
Branch: `studio/slice/04f-start-fixed`   Worktree: `prague/.context/wt-studio-slice04f`   From: lights/main (latest)   Port 5391.

## Derek, 2026-12-16, after playing the night's build (his words)
1. "The step after [building the shipyard], we have to place a house immediately next to the shipyard. You're only able
   to place houses one square away from the shipyard and not directly. If you click on that square for the house, it'll
   open the shipyard instead of placing a house."
2. "The tutorial step to build an orchard isn't super clear: the fact that you need to place the trees one square apart
   for it to count as an orchard." And: "it highlights the Nature tab on the building bar so you can click into it, but
   it doesn't highlight the tree. So once you click into the Nature tab, it's not clear that you need to put a tree."
3. "The axe mechanic is really broken. It's confusing how it's right-click to delete when you can just right-click delete
   most trees anyway. It's confusing if there really is a purpose to it. It doesn't seem like there is one."
4. "Make collecting the bubbles, from the orchard and stuff, a hover instead of a click."
5. "Your boat should be blue." The bakery stays a house next to the windmill (his yes).

## What the player gets
1. **The yard's house goes right beside the yard.** With a piece in hand, a click on the yard's squares (or any building
   that opens a card on click) places the piece, never opens the card; the card opens on a click with nothing in hand
   (or the Auto tool). Placing the "Grow your shipyard" house on the pale squares directly beside the slip works on seed
   7 and 12 (`ready=yard-grow`). Check the same for the dock card, the stall, every card-opening building.
2. **The orchard told plainly.** The hint says how: "Plant trees one square apart on the pale squares: four make an
   orchard." The pencilled plot shows each tree's own square (spaced as the orchard needs) and the next one pulsing; once
   the Nature tab is open the hand moves to the Tree and rings it; with the Tree in hand, to the next square.
3. **Felling is right-click on a tree**: right-click a tree fells it (the existing felling, watched) and pays its Block,
   as the Axe did; the Axe tool goes from Tools. The "Fell a tree" mission and hint say "Right-click a tree to fell it for a
   Block", the hand on the nearest tree. Right-click on any other piece removes it as today.
4. **Bubbles collected on hover**: the harvest/goods bubbles (orchard apples, the wheat, any "ready to gather" bubble)
   collect when the pointer passes over them, with the coin/Block rising as today; no click needed. Touch: a tap still
   works.
5. **The Hope is blue**: her hull painted the game's blue (the band and trim in a lighter blue or cream), the wreck before
   the mend a faded blue to match (`src/parts/lights/hope.ts`).

## Every order of this batch
Model: Opus 5.5. No hard turn cap; high quality bar; commit after each unit, no attribution lines. Read
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3 and `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu`, at
1440 × 900. Free build unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`; `tools/free-graph.test.ts` passes. Every player line through `t()` /
`*.lines.ts` in nine languages, same change. Empire old saves need not be kept (must open without throwing). Targeted
tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Prepared `ready=` scenes for what you change; pictures
from the built game in `.context/<order>/`, opened before saying a thing is in. Other agents run beside you in
`prague/.context/wt-studio-*`: never touch their worktrees; small edits to their files only when needed, said in the Result.
Write the Result at the end of the order: what changed, scenes, pictures, what is not done, tests, Asks.

## Result (2026-12-16, branch `studio/slice/04f-start-fixed`)

All five of Derek's notes and the director's added dock note are in. Each was played in the built game (`vite build` +
`vite preview` on 5391, 1440 × 900 at 1x) on seed 7, and the yard's house on seed 12 as well.

**What changed**
1. **The yard's house goes right beside the yard.**
   - **Cards.** With a piece in hand, a click never opens a building's card. These targets are now marked `card: true`
     (`src/life/lights/taps.ts`): the shipyard, a dock with her ship, a ship, and the trader. They open only with
     nothing in hand or with Auto. The stall has no card. A met town still opens its card as before: it is never built
     on.
   - **A second cause, found in play.** A tree beside the shed's square caught the ray: the pick treats every block as
     its whole cell, so the House went in front of the tree. A square half hidden behind the first House put the next
     one on top of it.
   - **The fixes, in Empire only.** A click on a pale square the guide draws for the piece in hand places the piece
     on that square, as it is drawn (`guide.markedAt`, `lights.placeAt`). This covers the yard's parts, the bread
     chain's and the orchard's. When a piece is being placed, the side of a tree is looked past (`pickCell`'s
     `through`). Erasing and Free build pick as before.
   - **Seen.** Seed 7: four clicks on the four squares give tier 2, "Grow your shipyard" ticked and no card. Seed 12:
     the same. With nothing in hand, the yard's card opens.
2. **The orchard told plainly.**
   - The hint: "Your stall has nothing to sell. Plant an orchard: six Trees, one square apart, on the pale squares.
     Pick the Tree." With the Tree in hand: "Plant Trees one square apart on the pale squares: six make an orchard."
     This is in `guide/orchard.lines.ts`, nine languages.
   - **Six, not four.** Four would need a change to `ORCHARD_MIN` in `orchards.fact.ts`, which is shared with Free
     build, so the order's "four" is not used.
   - **The plot.** Every tree's own square is pale, two apart. The next one breathes with the arrow over it. The
     others are held still and paler (`data-square="plot"`).
   - **The ring.** The guide tries a selector list in its own order, so "the Tree, or the Nature tab" now rings the
     Tree once the drawer shows it.
   - **The note stays up.** "Nothing in hand" is no longer said while a guide note is up (`quietHand`). It used to hide
     the note and the hand just as they moved to the Tree.
   - **Seen.** Six clicks on the squares made the orchard, and the "more" note followed.
3. **Felling is right-click on a tree.**
   - Whatever is in hand, nothing included, a right-click on a tree she may fell sends somebody, who fells it (the
     existing felling, watched). Its Block comes as before.
   - A tree already being felled is left alone. A tree out of her people's reach, and anything that is not a tree,
     is erased as today.
   - When the pick lands on the ground just behind a crown, the nearest tree within 26 px of the pointer is felled.
   - **The Axe is gone** from Tools, the tray, `pieces.ts`, `axe.ts` and `axe.lines.ts`.
   - "Fell a tree": "Right-click a tree to fell it for a Block." (`fell.lines.ts`, nine languages), with the arrow on
     the nearest tree.
   - **Seen.** One right-click sent a feller.
4. **Bubbles are gathered on hover.** A ripe bubble (`gather: true`) is gathered when the pointer passes over it, or
   within 6 px of its edge, with the coin rising as before (`gatherAt`, called from `hover`). A tap still gathers, and a
   bubble still takes a click with a piece in hand. In the `ripe` scene one pass gathered two bubbles: gold went from 24
   to 35.
5. **The Hope is blue.**
   - Her topsides are the blue of the blue roofs (`RAMPS.roof[1]`), with a cream sheer strake and the red boot stripe.
   - The wreck is a faded blue (`#93a3c4`) with a dulled cream strake.
   - From above, her wooden inside shows most. The blue reads on her side and transom (`crop-hope.png`).
6. **Docks (the director's note).**
   - **Boats are not tied to docks.** I reproduced it in the old build on seed 7: three Docks right-clicked away. She
     stayed afloat with "Take the helm" over her. A right-click on her did nothing, because a boat is not a block and
     erase cannot reach it.
   - **The dock step never blocks.** The dock step is done for good once her dock stands (`again` dropped; `docked()`:
     a pier stands, or the step is taught, or she has sailed, or she has a yard). "Set sail", the shipyard and the
     Missions' "Build her a dock" read `docked`. A dock taken up asks for nothing, and no square is marked at the old
     spot.
   - **Seen** in `dock-gone`: "Set sail and get exploring!", `takeHelm()` true, the helm taken.

**Scenes**
- New: `?empire=new&ready=dock-gone`. Her dock is taken up and the boat lies afloat. The note says Set sail. Opens on
  seeds 7 and 12.
- Fixed. These had been made stale by 04b–04e:
  - `stall-empty`: it said "Check the Almanac"; now it gives the orchard note.
  - `fell-tree`: it said the bread step; now it gives the felling note.
  - `set-sail` and `yard-grow`: the "sells bread" note no longer comes up over them.
  - `yard-grow` now opens on seed 12. It falls back to a place with room for the slip and the small house only:
    `buildTier(st, tier, room)` in `ships/scenes/tiers.ts`.
- Also used: `ripe`, `mend-mission`.

**Pictures** (this worktree's `.context/slice-04f/`; I opened each)
- Yard:
  - `yard-grow.png` and `yard-grow-built.png` (seed 7)
  - `yard-grow-12.png` and `yard-grow-built-12.png`
  - `yard-card-nothing-in-hand.png`
- Orchard: `orchard-note.png`, `orchard-nature-open.png` (the hand on the Tree), `orchard-tree-in-hand.png`,
  `orchard-one-planted.png`, `orchard-planted.png`.
- Felling: `fell-note.png`, `fell-sent.png`, `fell-felled.png`.
- Bubbles: `bubbles-before.png`, `bubbles-hovered.png` (coins rising).
- The Hope: `hope-mended.png`, `hope-mended-close.png`, `crop-hope.png`, `hope-wreck.png`, `hope-wreck-close.png`.
- Docks: `dock-gone.png`, `dock-gone-helm.png`.
- Before the change: `before-*.png`.
- The script is `shoot.mjs` with the `p*.json` plans and `helpers.js`.

**Tests**
- New:
  - `app/ready/half-hour/start-fixed.test.ts`: `stall-empty`, `fell-tree`, `dock-gone` on seeds 7 and 12 (Set sail,
    then the yard), and `yard-grow` on seed 12.
  - Two cases in `life/lights/taps.test.ts`: a card with a piece in hand, and hover gathering.
  - A dock case in `guide/half-hour.test.ts`: built, then taken up, never asked again.
- Changed: the orchard and felling expectations in `half-hour.test.ts`, and `tools.test.ts` (no Axe).
- Run, 196 tests in 22 files, all passing:
  - `ui/pick`, `i18n/content`, `i18n/i18n`, `app/ready/scene`, `guide-kept`, `tools/free-graph`
  - `taps`, `ripe`, `spar-hand`, `tools`, `words`, `ui/lights/guide/*`
  - `app/ready/start`, `app/ready/half-hour`, `ships/scenes/tiers`, `work/lend`, `home/scenes/hands`, `shipyard`
  - `hands` timed out once under load. It passed on its own in 45 s.
- Typecheck and eslint are clean on every changed file. The Free digest is still `78d81893…`.
- `perf:edit` is over budget on every line, `resolve` included, as 04c, 04d and Sea 24 found on this machine. Nothing
  here runs on an edit. The new per-move and per-frame work is small: one pass over the tap targets on a pointer move,
  as the hand cursor already does, and a list of at most 12 squares per frame.

**Not done, and judgement calls**
- **Six trees, not four** (see 2). Lowering the number would change Free build's rule.
- **Felling out of reach.** A tree out of her people's reach (or right-clicked before the first roof) is still erased
  by a right-click for nothing, as before. It is never felled for a Block there.
- **Hover gathering** is as generous as a click: the bubble's sphere, or within 6 px of it on the screen.
- **The guide's own pale squares** for the first two houses (`second`, `beside`) do not take the click as drawn. Only
  the yard, bread and orchard squares do.
- **The "Gun · 250 gold" tag** still stands on the yard's shed squares on seed 12 (Sea 24's Ask 2). I left it alone.
- **Lines no longer said.** `half.plant`, `start.empty` and `half.empty` are left in their files. The Missions row still
  says `start.log-fell` ("Fell a tree").
- **Commits.** The first commit (`9743e369`) holds most of the units together: the cards, the squares, felling, hover,
  the Hope, the orchard and the dock steps. The later ones are the seed 12 scene, the dock scene and test, and the
  Result.

**Asks**
1. **Interface owner.** Small shared edits, none of which change Free build (digest unchanged):
   - `src/ui/interface.ts`:
     - The right-click asks `lightsUi.fell` first.
     - `look()` takes the guide's marked square (`placeAt`) and looks past tree sides while placing.
     - Erase looks as before.
   - `src/ui/pick.ts`: an optional `through`.
   - `src/ui/pieces.ts`: the Axe is removed.
   - `src/ui/lights/tray.ts`: the Axe's decoration is removed.
2. **Town owner.**
   - `src/life/lights/taps.ts`: `card`, `gather` and `gatherAt`.
   - `ripe.system.ts`: the bubbles are marked `gather`.
   - `ships/start.ts` and `ships/dock.ts`: the cards are marked `card`.
3. **Sea 24 / Ships.** `ships/scenes/tiers.ts` `buildTier` has an optional `room`, and `yard-grow.scene.ts` falls back
   to it. Small edits to their files.
4. **Director, for Derek.** Does he want four trees to make an orchard in Empire? That needs an Empire-only orchard
   rule, since `ORCHARD_MIN` is shared with Free build.
