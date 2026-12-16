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
