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

## Result (2026-12-16)

**Done.** A shipyard is now a thing that stays. Each tier is grown in place, one click a tier. The guide speaks only of
the yard she has.

**The root fix** (`src/empire/lights/sea/yard.ts` `seeYards`, kept in the save as `state.sea.yards`)
- Once a slip of four Docks is first seen (`findPieceYards`, unchanged), the yard is kept as a `KeptYard`: its key and
  its slip's frame. The key uses the same formula as before, so ships keep their yard.
- On every look, the yard is read where it stands:
  - The slip is read from its own rows.
  - Each part is found where it was found before, else in its usual place (`yardLayout`), else at any place touching
    the yard where that piece stands whole.
- Nothing built beside the yard can unmake it or make a second one. Two bugs that did this are gone:
  - Laying one Dock of the fifth row (a dock past the slip's end) unmade the yard.
  - Building the quay before the long slip (Sea 24 Ask 4) swallowed the slip.
- Docks that belong to a kept yard still count as Docks when a new slip is looked for. A quay's end is never read as a
  slip.
- Taking up one Dock of the slip leaves the yard at tier 0. Its square is offered to put back, and no ship is offered
  meanwhile. Taking up all four removes the yard, and the guide says "Your shipyard is gone: its slip was taken up."
- A second slip built on purpose is a second yard. The guide and Missions speak only of the first.
- Old saves open as before: their yards are found again by their blocks. A broken `yards` list is read as empty.

**Where the next part goes**
- In its usual place when it fits.
- Otherwise, the nearest place beside the yard that fits (`grow.moved`). The card says so beside "Show me".
- If nothing beside the yard fits (`grow.cramped`), the card and the guide say plainly: clear the trees or buildings
  beside it.
- This works on any shore, not tuned to today's coast. On seed 12 the tall house goes beside the yard because its usual
  place is taken.

**One click per tier.** With the right piece in hand, a click on one pale square lays the whole part, as one undo step:
- The work is in `guide.partRun`, `lightsUi.partRun` and about 10 lines in `src/ui/interface.ts` `use()`.
- Blocks short: what she can pay for goes down.
- The part is laid in one colour, so its Houses stand as one house.
- The note with the piece in hand says: "Click a pale square: the whole part goes down at once."

**The guide and Missions** (`half-hour.ts`, `todo.ts`)
- `yard-part` ("Build a shipyard") is asked only while no yard is kept.
- New `yard-next` step: her yard's next part at any tier, or the Dock to put back.
- New `yard-gone` step: says once that the yard was taken up.
- `yard-grow` (the small house) stays as it was.
- Missions' "Grow your shipyard" now stays until the top tier, costing the Blocks still needed. A tap on it shows the
  next part's squares.
- The yard step that a tap shows leaves once the yard is whole.

**The card** (`shipyard.ts` / `.css`)
- Above the ladder: only the ships the yard builds now.
- The ladder: five tiers, each the part built onto the yard and the ship it opens. Tiers that stand are ticked; the next
  one is inked; the later ones are faint.
- Under the ladder: how the next part is built and what it opens, and "Show me". It closes the card, pins the guide's
  note and hand on the part, and turns the view smoothly to the pale squares. That is the one camera move, and it comes
  from her click.
- At the top tier, every tier is ticked and the card says "Your shipyard is as big as it grows: it builds every ship."

**Drawing** (`ships/piece-geo.ts`, `yard.system.ts`)
- The yard is drawn from the rules' own pieces (`Yard.pieces`), no longer re-read from the blocks.
- A part added redraws the pieces and keeps the board, the wrights and the hull. Before, a quay added later got no crane
  until the slip changed length.
- The kit's crates also keep off every kept yard's pieces (`sea/start.ts`).

**Lines.** 15 new keys in `src/ui/lights/yard.lines.ts`, all nine languages: `grow-long/quay/loft`, `put`, `mend`,
`cramped`, `moved`, `gone`, `show`, `top`, and `rung-1` to `rung-5`.

**Scenes**
- Updated: `yard-small` (the ladder; falls back to a two-tier site, so it opens on seed 12), `yard-grow` (comment for the
  one-click note), `yard-grown` (the ladder).
- New: `?empire=new&ready=yard-ladder`. The card on a yard of two tiers with a skiff, the slip of six next, and "Show
  me".

**Pictures** (built game, `vite build` + `vite preview` on 5392, 1440 × 900; script `prague/.context/sea-28/grow.mjs`)
- In `prague/.context/sea-28/`, opened. Each run goes card → Show me → piece in hand → one click → built, for every tier
  1 → 5, on the same key throughout:
  - `s7-t{1..5}-card.png`, `s7-t{1..4}-show-me.png`, `s7-t{1..4}-in-hand.png`, `s7-t{2..5}-built.png` (seed 7, from
    `yard-small`).
  - `s12-*` (seed 12, from `yard-small`; its tall house is moved).
  - `ladder12-*` (seed 12, from `yard-ladder`).
- Best to look at:
  - `s7-t1-card.png` (the ladder)
  - `s7-t1-show-me.png` (view, note and hand on the squares)
  - `s7-t2-built.png` (one click, one house)
  - `ladder12-t4-card.png` (moved, beside Show me)
  - `s7-t5-card.png` (the top)
- `s12-t4-card.png` is from before the card was made taller: Show me is cut off there. `ladder12-t4-card.png` shows it
  fixed.
- Older `s7-*` shots from the first run were overwritten by the second run (after the colour fix).

**Tests**
- New:
  - `sea/kept-yard.test.ts`: block by block in four facings; every order of the four parts; Docks touching and a house
    beside; moved; cramped; a slip Dock taken up, then all four; a second yard; a broken save.
  - `ships/scenes/orders.test.ts`: seeds 7 and 12, by real edits through the Stage. The guided order, then five other
    orders (a shore dock first, loft first, the reverse, Docks touching and a house beside). It asserts one yard
    throughout, the same key, the tier never falling and ending at 5, and `yard-part` never wanted.
  - Cases in `guide/half-hour.test.ts`, `shipyard.test.ts` and `ships/scenes/tiers.test.ts` (`yard-ladder`, seed 12).
- Run, all passing:
  - the new tests
  - `sea/yard`, `ui/lights/guide/*`, `ui/lights/shipyard`, `life/lights/ships/*`
  - `app/ready/half-hour/start-fixed`, `stage4`, `i18n/content`, `tools/free-graph`
- Typecheck and eslint are clean on the changed files. The Free digest is still `78d81893…`.
- `sea/upgrades.test.ts` "her upgrades go down with her" fails, and failed the same on the base commit: not mine.
- `perf:edit` was not run: the heavy pool was full all session. Per look, each kept yard checks a few fixed places and
  stops once all its parts stand where they were. Only when a part is missing does it search the places touching the
  yard (bounding box ±5). `findPieceYards` runs as before.

**Not done**
- No dragging: one click lays the part.
- A short slip built against another Dock (say, beside her pier) is still not a new yard (Sea 24's rule). The guide's
  squares never ask for that.
- A long slip laid elsewhere beside the yard (cramped shore) counts for the tier but is not drawn as a second set of
  ways.

**Files outside Sea's own:** each change is small.
- `src/ui/interface.ts` (the one-click run)
- `src/ui/lights/index.ts` (`partRun`, `showYard`)
- `src/ui/lights/guide/index.ts` and `steps.ts` (`yardNow` reads her first kept yard; `yardGone`; `partRun`;
  `showYard`; the pin)
- `src/app/main.ts` (one line, `showMe`)
- `src/empire/lights/shared/look.ts`, `context.ts` and `lights-api.ts` (`Yard.pieces`, `grow.moved` and `cramped`)

**Asks**
1. Interface owner: please look over the one-click run in `interface.ts` `use()` (`lightsUi.partRun`). It is Empire only
   (Free build has no `lightsUi`), and the digest is unchanged.
2. Slice owner: `yard-next` and `yard-gone` are new guide steps. The Missions row "Grow your shipyard" now lasts to tier
   5. Check that it sits well with the later Missions.
3. Chapter 5's goal line (Sea 24 Ask 1) still describes the old four-part yard.
