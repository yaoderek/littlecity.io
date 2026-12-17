# Sea 28 A shipyard that just works: one yard, grown in place, never lost      (core)
Branch: `studio/sea/28-yard`   Worktree: `prague/.context/wt-studio-sea28`   From: lights/main (latest)   Port 5392.
Model: Opus 5.5. No hard turn cap; high quality bar; commit as you go. Beside you: Fighting 18, Fighting 19, Home 13; a
World order will soon reshape the home landing into a wide flat harbour with a C-shaped bay (World 12): make the yard's
placement rules work on any shore, not tuned to today's coast. Never touch other worktrees.

## Derek, 2026-12-16 (his words)
"The shipyard mechanics are still just really frustrating and annoying. Building up shipyards and figuring out how to do
it, and the tutorial is broken: I'll build a shipyard and as I'm upgrading it, it'll tell me to build a new one, in a new
place. It's so annoying. Make this actually normal and intuitive to build and upgrade shipyards."

## What the player gets
1. **A shipyard is a thing that stays.** Once her first slip (Sea 24's four Docks) is recognised, that yard exists for good
   with its own id and place, whatever she builds beside it: adding the next tier's pieces, Docks touching it, a pier
   along it, houses near it never "unmake" it or make the game think it is a new yard. Only taking up its own slip pieces
   removes it (and then it says so). Fix the root: today recognition re-reads the block pattern every time and can lose
   or re-split the yard (Sea 24's own Ask 4: a shore dock built before the long slip swallows the slip).
2. **Upgrades happen in place, shown in place.** "Grow your shipyard" always means this yard: the next tier's pale squares
   are drawn against it (where they fit beside it), the guide's hand and the mission point there, and the shipyard card
   says the same; never a ghost somewhere else, never "build a shipyard" again while one stands. If the next tier does not
   fit beside it (cramped shore), say so plainly and offer the nearest spot that does fit beside it, or let a tier piece go
   anywhere touching the yard.
3. **One click per tier where possible**: placing a tier piece with the right piece in hand on the pale squares fills them
   (Slice 04f made pale squares take the click as drawn; extend: dragging or one click lays the whole tier's squares if she
   can pay), so growing a yard is a couple of clicks, not a puzzle of exact shapes.
4. **The shipyard card** shows the yard's tier as a simple ladder (5 steps, the current one ticked, the next one's pieces
   and what it unlocks, a "Show me" button that frames the camera on the pale squares, the one allowed camera move since it
   is her click).
5. Old saves need not be kept (must open without throwing). Two yards may exist if she builds a second slip on purpose;
   the guide speaks only of the one she has.

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, `FIRST-PRINCIPLES.md`; Sea 24's order and Result (tiers), Slice 04f's
(pale squares take the click), Sea 06 (the four-part yard); `src/empire/lights/sea/yard.ts`, `src/ui/lights/shipyard.ts`,
`src/ui/lights/guide/yard-plan.ts`, `half-hour.ts`.

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Lines in nine languages. Tests that play every
order of building a yard up to tier 5 on seeds 7 and 12 (including a shore dock first, Docks touching it, a house beside
it) and assert one yard throughout, its tier rising, and the guide never asking for a new yard. Scenes `ready=yard-small`,
`yard-grow`, `yard-grown` updated; a new `ready=yard-ladder` (the card's ladder). Pictures from the built game at 1440 ×
900 of each tier being added, in `.context/sea-28/`, opened. Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the Result.
