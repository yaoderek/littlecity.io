# Slice 04e The bread chain: field, windmill, bakery, bread at the stall      (core)
Branch: `studio/slice/04e-bread`   Worktree: `prague/.context/wt-studio-slice04e`   From: lights/main (latest)   Port 5391.
Model: Opus 5.5. No hard turn cap; high quality bar; commit as you go. Beside you: World 10, Platform 20, Fighting 14;
never touch their worktrees.

## Derek, 2026-12-16 (his words)
"Add the windmill and farm mechanics. Make the field pretty cheap: your default size is a batch of four [squares] for the
field and it only costs one block to place. That way you can place more farms and fields. Otherwise blocks are unequal,
because a house is a block too." And: the same progression mechanics as the early game everywhere (Missions, tuckable
hints, the hand, unlocks, gold and blocks), one plain step at a time.

## What the player gets
1. **The Field**: placed four squares (two by two) at a time by default, **1 Block for the four** (Derek's call; the
   Slice 04d agent asked, the answer is yes). Wheat grows on it and is harvested by itself, as the orchard's apples are.
2. **The Windmill**: priced in Blocks or a small gold sum she can reach soon after the orchard sells (today 90 gold: tune
   it to the start's pace), turns wheat into flour; its sails turn.
3. **The Bakery**: a building she places (today it is a shop the game picks for itself: make it a piece or an Almanac
   building she can build plainly), turns flour into bread; the stall sells bread, worth more than apples.
4. **Guided like the orchard**: after the orchard sells (or offered beside it), a Mission "Bake bread for your stall" and
   its hints, one at a time: "Plant a field: four squares for one Block", "Build a windmill beside it", "Build a bakery",
   each with the pencilled ghost of where it fits and the tutorial hand on its piece; the stall's coin rises when bread
   sells. Uses the Empire's own goods and chains (`src/empire/lights/home/goods.ts`, `chains.ts`).
5. Reachable in the first ten to fifteen minutes; does not hold up the ship (the mend, dock, set sail, shipyard stay as
   they are; bread is a second earner, not a gate).

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, the Results of Slices 04b, 04c, 04d (`04d` says what was begun: the
Garden lays four squares by default); `src/empire/lights/home/*`, `src/ui/lights/guide/*`, the tray.

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Every line in nine languages. Prepared scenes
`ready=bread-field`, `ready=bread-mill`, `ready=bread-sold`. Pictures from the built game at 1440 × 900 in
`.context/slice-04e/`, opened. Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after each
unit, no attribution. Write the Result: the chain, prices, the pace on seed 7, scenes, pictures, what is not done, Asks.

## Result (2026-12-16, branch `studio/slice/04e-bread`)

Done. The bread chain can be built, is guided like the orchard, and was seen in the built game on seed 7 from the first
hint to bread selling.

**The chain as a player meets it** (after the orchard sells, while the mend's gold comes in)
1. **Mission "Bake bread for your stall".** The Missions row shows 4 Blocks and a loaf. The hint reads "Bake bread for
   your stall. First plant a field: four squares for one Block. Pick the Garden." The Garden comes to the bar as any
   new block does ("New block: Garden"). The hand points at the Nature tab and then at the Garden. The field's four
   squares are pale on the ground near her stall.
   - With the Garden in hand: "Lay the Garden on the pale squares: four squares for one Block."
   - Short of Blocks: "That needs 1 more Blocks…", with the hand on the Blocks count.
2. **"Build a windmill beside your field: it grinds the wheat. Pick the Mill."** The Mill sits on the bar at 2 Blocks,
   with its one square pale beside the field. Once it stands, the field turns to wheat and is found as a Wheat field.
3. **"Build a bakery: a House right beside the windmill. Pick the House."**, then "Set the House on the pale square
   beside the windmill: it bakes the flour into bread." It is found and told as **"Bakery"** (+2 Blocks, +8 gold).
4. **"Your stall sells bread now. A loaf pays more than an apple."** This is said once, as a read note. The felling
   and the mend come next, as before.

**How it is built**
- **Field: 1 Block for four Garden squares** (Derek's call). This is the new content `src/life/lights/home/bread/`
  (`bread.rules.ts`):
  - It wraps `allows`, so new Garden squares are refused when the Blocks are short.
  - It counts only the squares her own hand laid, charges them in `s.lost.blocks` and gives them back when they are
    taken up. The world's and scenes' gardens are never charged.
  - An undo that lays Garden back is asked too (`gate.ts editsToReach`).
- **Windmill: 2 Blocks, never gold** (it was 90 gold). This is `IN_BLOCKS` in `home/tuning.ts`, used by
  `priceInBlocks` and `buySpecial`, the Stall's own path.
- **Offered:** the Wheat field, Windmill and Bakery are offered once an orchard stands (`offer.ts`), so the Mill is on
  the bar when she is asked for it.
- **Bakery:** a Mill house (R-H03, a house right beside a windmill) is a bakery producer in an Empire (`gold.ts`).
  - L51 picks it as the bread chain's bakery before any shop. This is guarded by `inEmpire()`, so Free build never sees
    it. The miller's sacks go to it and the baker's loaves go to the stall.
  - `names.ts` tells the Mill house as "Bakery" in Empire.
- **Where the chain goes:** `src/ui/lights/guide/bread-plan.ts` picks the spot.
  - The layout is a 2 × 2 field, the Windmill touching it, and the House past the Windmill, all on one level.
  - It stays clear of her stall, the stall's counter and the fire.
  - The bakery touches no other house.
  - A field (or mill) she has already built is kept in the plan. It is nearest the stall and in sight first.
  - The guide draws each part's squares with the shipyard's pale squares.

**Prices:** field 1 Block per four squares, Windmill 2 Blocks, bakery 1 Block (a House): 4 Blocks in all. Discoveries
give back about as much: on seed 7 the Wheat field pays 2 Blocks and the Bakery 2 Blocks and 8 gold.

**Pace on seed 7** (`bread-chain.test.ts`, the `breadTown` path as a player would build it)
- The orchard's first sale comes at 223 s of play. Income is then 0.38 gold/s (the stall 0.23).
- With the chain standing, income is 0.81 gold/s (the stall 0.28; the rest is the bakery, mill and field working).
  So bread roughly doubles the early income and brings the mend's 150 gold sooner.
- The chain needs 4 Blocks. She holds about 4 when the orchard is found (04b), and each part's Discovery pays Blocks
  back. In the built game the whole chain took three clicks.
- Bread is never a gate:
  - Its steps are asked only while the mend's gold is short.
  - Once the gold for the mend is there, the mend leads.
  - After the mend, the dock and the ship steps lead. The Missions row stays, and a tap on it says the part wanted.

**Scenes** (`src/life/lights/home/bread/`, all opened in the built game)
- `?empire=new&ready=bread-field`: the field step, four pale squares, the hand on the Nature tab.
- `?empire=new&ready=bread-mill`: the field laid, the Mill step, its square pale, 2 Blocks held.
- `?empire=new&ready=bread-sold`: the whole chain standing and the "sells bread" note.

**Pictures** (built game, 1440 × 900 at 1x, in this worktree's `.context/slice-04e/`; I opened each)
- Field: `field-note.png`, `field-in-hand.png`, `field-hover.png`, `field-laid.png` (1 Block → 0, then the mill
  step).
- Mill and bakery: `mill-note.png`, `mill-hover.png`, `mill-set.png` (the field turned to wheat),
  `bakery-in-hand.png`, `bakery-found.png` ("New building unlocked! Bakery +2 Blocks +8 gold", 0.8 gold/s),
  `bakery-set.png`.
- Sold: `sold-note.png`, `sold-later.png`.
- Close up: `close-1.png`, `close-2.png`, `close-3.png`. They show the wheat field, the sails turning, the sacks at the
  mill, and the Mill house with its cart and sack.
- The scripts are `shoot.mjs` with `field.mjs`, `mill.mjs`, `sold.mjs` and `close.mjs`. They use vite preview on
  port 5391.

**Tests** (targeted, all passing unless noted)
- New: `bread/bread.test.ts` (the field's Block, refusal, refund, world gardens, save, the Windmill in Blocks),
  `bread/bread-chain.test.ts` (the chain on seed 7 and the three scenes opened as the address opens them), and
  `guide/bread-plan.test.ts`.
- Changed: `guide/half-hour.test.ts`, with a new bread case: one step at a time, never over the mend or the dock.
- Also run: `guide/*`, `gate`, `tray`, `words`, `reach`, `empire/lights/home/*`, `ready/start`, `scene`,
  `guide-kept`, `i18n/content`, `tools/free-graph`, `life/town`, `work/carry`.
- Typecheck is clean, and eslint is clean on every changed file.
- The Free digest is still `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, taken after the L51 change.
- Two files fail, and neither failure comes from this order:
  - `ready/work.test.ts` (seed 1 `chains` framing) also fails with the trunk's `gold.ts` and L51 put back (checked).
  - `home/scenes/first-sale.test.ts` expects chapter 2, but the scene is at chapter 3, and its sky phases are off. It
    touches nothing here.
- `perf:edit` was not run. The guide's plan is looked for only when the town changes. The field's rules look once per
  new world. Neither runs per frame.

**Not done, and judgement calls**
- **The bakery is a Mill house** (a House right beside the Windmill), not a new piece or Almanac entry. It is the
  plainest act and every existing system already carries it.
  - In Empire it is told as "Bakery" everywhere `discoveryName` is used.
  - Its Almanac entry's how-line is still Free build's "Put a house right beside a windmill.", which matches the hint.
- Loaves on the stall's counter (L51's baker) did not show in the close-up pictures. The rules' loaves link to the
  stall and its gold are confirmed. The baker's trays were not seen.
- The Garden button has no Block price under it, as the House has none. The hint and the Missions row say "four
  squares for one Block".
- If she erases a built field, the field step is already taught and is not asked again. The Missions row still opens
  it.

**Asks**
1. **Rules/Pieces owner:** `src/rules/life/L51.bread.rule.ts` gained an `inEmpire()`-guarded first choice (a Mill house
   bakes), and `home/gold.ts` counts a Mill house as a bakery. The Free digest is unchanged.
2. **Interface owner:** two small edits.
   - `src/ui/lights/gate.ts` `editsToReach` now includes new Garden squares, so undo is priced.
   - `src/ui/lights/index.ts` brings the Garden to the bar when the guide calls `bread-field`.
3. **Director:** fix or retire the stale `first-sale.test.ts` and `work.test.ts` (seed 1) cases. Neither is mine.
4. **Director, for Derek:** is a Mill house as the bakery plain enough, or does he want a bakery piece of its own?
