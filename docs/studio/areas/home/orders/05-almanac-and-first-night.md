# 05 the second Block, the almanac, and a first night worth sitting through         (core)
Model: Fable   Branch: studio/home/05-almanac-and-first-night   From: lights/main once 04 has merged
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-home5   Port: 5315
Starts: after 04. May run beside 03. Browser: yes; this order is judged by eye.

## What the player gets
With one roof up, the player tries a second Block against it and the house becomes something with a name:
blocks combine. The almanac opens as a paper spread of drawings to think about what to build next. Then
the first night comes, warm and lit by the fire, with something to do or to watch the whole way through.

## Done when
- **The second Block.** The hand holds a Block, the note says "Try a Block beside the house, or on top",
  and both squares are marked. Whatever is made is the first Discovery: a pencil line runs once round the
  new building, its name writes itself on the ground beside it for four seconds, and its Blocks fly to
  the count as block cards. No burst of stars, no coins (02 made it pay Blocks only).
- **The almanac, the Empire's own** (`src/ui/lights/almanac.ts`; Free build's guide in `src/ui/guide.ts`
  is not touched). Its button appears with the first Discovery and the note points at it once. It opens
  as a spread of paper over the middle of the town, at most 60% of the screen's width, the town still seen
  round it; a tap outside or Esc closes it and the view does not move.
  - Left page, **three to try next**, from the rules: each building drawn large as its Blocks in the
    order they are set down (a drawing; no sentence over six words), and under it what it gives, as a
    picture and a word: "apples", "a place to sell", "Blocks".
  - Right page: everything found, small and in colour; what is offered but not found, in grey pencil.
    Buildings whose idea has not come are not shown at all.
  - A tap on a drawing pencils that building's plot on the ground where it fits, with its name on the
    chip (today the chip shows three small pictures and no word).
  - "The town asks" card is removed: its three suggestions are the left page. One voice says what to do
    next: the note.
- **The first night is warm.** The Empire's own night look: deep indigo and plum, the fire throwing a pool
  of amber eight columns wide over ground, faces and walls, lit windows spilling amber on the grass. No
  flat navy, no grey-violet morning haze. The pencilled plot's chip is dim at night: the fire is the
  brightest thing on screen. Free build's night is unchanged (two pictures, before and after).
- **The night asks for something throughout.** At dusk one note: feed the fire. Every spar wears its hand
  (02). Each spar burnt makes the flame taller and the pool wider at once, and brings its thing out of
  the dark as now. After the third spar a lantern shows far out on the water: a boat is coming. The
  builder watches one whole first night on seed 7 and one on another seed and lists, by the second, what
  the player could do or newly see: no stretch over 20 seconds with neither.
- **The guide, steps two to four.** In order: the second Block, the almanac, the night. The read-only
  notes "Each piece costs one Block", "Blocks are all you build with" and "An idea is pencilled" are cut;
  between two things to do there is at most one note to read. If night falls before the almanac has been
  opened, the night's note comes first and the almanac's waits for morning.
- **Scenes.** `ready=second-block` (the roof up, a Block in hand), `ready=almanac` (the spread open on a
  town of three Discoveries), `ready=night` (as now, on the new rules). Pictures in `.context/home-05/`:
  `05-second-block.png` (two marked squares), `05-discovery.png` (the name on the ground, block cards in
  flight), `05-almanac.png`, `05-dusk.png`, `05-night.png` (the pool of firelight, hands on the spars, two
  carriers), `05-lantern.png` (the boat's light on the water), `05-morning.png` (a clear warm morning).
- New lines in nine languages in `*.lines.ts` files found by name. Free build's digest unchanged.

## Director's notes (2026-12-13, after 04 merged)
- A new Empire now opens on the storm, then the hand-over at dawn (`?empire=new&seed=1`; `&opening=0`
  skips the storm; `ready=landfall` opens on the hand-over). Start every look from there, not from the old
  `chapter=` shortcuts.
- **The count read 7 after the first roof** (6 washed up, one spent). Find why before anything else. If
  the roof itself is a Discovery that pays Blocks, the player must see them come (the block cards of this
  order) and the note must not say "Each piece costs one Block" over a count that went up; if it is a
  fault, mend it in the rules and say so in the Result.
- **The first roof's window** should look warm as its two people go in (`holdLit`, 04): 04 could not show
  it in daylight. If a lit window cannot read by day, have smoke start from the chimney at that moment
  instead, and say which.
- **`ready=night` and every older scene still open on the old landing**; a Platform order (06) is moving
  them. Do not edit `src/app/lights-ready.ts`, `src/app/ready/**` or `src/world/big/**`: make your three
  scenes as scene files of your own, and if `ready=night` must change, name it as an Ask.
- Home 03b merged: a home no walk reaches stays empty (`unreached()`); nothing of yours should need it.
- Not yours: the storm's drawing and the strand (a later order by eye, and Platform 06).

## Yours to touch
`src/ui/lights/almanac.ts` and its CSS (new), `src/ui/lights/{cards,pencil,names,index}.ts`,
`src/ui/lights/guide/**`, `src/life/lights/discovery.system.ts`, `src/life/lights/shore/**`,
`src/life/lights/doorlight.system.ts`, the Empire's night values in `src/render/grade.ts` (the Empire's
only), scene files under `src/life/lights/home/scenes/`.

## Read
`docs/studio/areas/home.md` (top). `docs/studio/HOW-TO-WORK.md`. Order 04's Result.

## Not in this order
People by the fire at night (08, the fire circle). Settlers, the Orchard, the Stall, the Flag (06). Sound.
Build the night's look and the second Block first; if at turn 110 the almanac's right page is not begun,
ship the left page alone and say so in the Result.

## Result   (the builder fills this in, then stops)

Pictures are in `.context/home-05/` of this worktree, all from the built game at 1440 × 900 unless said. Scenes open on the old landing (seed 7), as the Director's note says they still do.

### Done

- **The second Block.** The note says "Try a Block beside the house, or on top." and both squares are marked, the one on the roof paler so it reads over tiles (`05-second-block.png`). Either one is the first Discovery, the Long house or the Tall house: a pencil line round the building's foot, its name written on the ground for four seconds, its Blocks flying to the count as block cards, no stars and no coins (`05-discovery.png`; `src/life/lights/discovery.test.ts`, `src/life/lights/home/first-shape/first-shape.test.ts`). The next plot's pencil now waits 4.8 s so the Discovery has the ground to itself.
- **The almanac.** `src/ui/lights/almanac.ts`: the button comes with the first Discovery and the note points at it ("Your first Discovery. It is kept here.", in `05-discovery.png`). A paper spread 720 px wide (half the screen), closed by a tap outside or Esc, the view not moved. Left page three to try next drawn as their Blocks with what each gives; right page what is found in colour and what is offered in grey (`05-almanac.png`; `src/ui/lights/almanac.test.ts`). The town asks card is removed; the goal's line now opens the almanac.
- **The night's look.** The Empire's own night in `src/render/grade.ts` behind `useEmpireNight`, indigo and violet-plum, with the fire's pool of amber over ground, walls, wreck and people, and amber at the lit windows (`05-night.png`; `src/life/lights/shore/night.test.ts`).
- **The night asks.** One note at nightfall, a hand on every spar, the pool wider with each spar, and after the third spar a lantern and the note "A lantern on the water. A boat is coming." (`05-lantern.png`).
- **The guide.** Steps `second`, `almanac`, `night`, `lantern`; the three read-only notes are cut; the almanac's note waits for morning if night falls first (`src/ui/lights/guide/steps.test.ts`).
- **Scenes.** `ready=second-block` and `ready=almanac`, opened as the shell opens them in `src/life/lights/home/scenes/second-block.test.ts` (seeds 7 and 1).
- **Lines** in nine languages: `first-steps.lines.ts`, `almanac.lines.ts`, `first-shape.lines.ts`. Free build's digest prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`. `npm run perf:edit`: within budget (all 41.60 / 46.10).
- **The count of 7.** Not a counting fault: the first roof stood alone on the island's highest ground, which the rules take as a Discovery by its site (Lookout cottage, 2 Blocks): 6 − 1 + 2 = 7.

**A whole first night, read from the page every 2 s by a script (not watched frame by frame), spars tapped at 8, 27, 45 and 71 s.** Seed 7: 3 s the note and five hands; 9 s tap; 19 s spar burnt, +1 Block, the note about the dark; 27 s tap; 37 s burnt; 45 s tap; 55 s burnt, +2 Blocks, the lantern; 57 s the lantern's note; 71 s tap; 79 s burnt; 105 s dawn, +2 Blocks, chapter 2. Seed 3: 2 s note and hands; 8 s tap; 12 s burnt, +1 Block; 27 s tap; 37 s burnt; 45 s tap; 57 s burnt, +2 Blocks, lantern and note; 71 s tap; 81 s burnt; 105 s dawn. A spar's hand was offered from the first seconds to the dawn on both, so there was always something to do; the longest stretch with nothing new to see was 24 s (81 s to 105 s).

### Not done, or weaker than asked

- **The morning is not fixed.** `05-morning.png`, taken 8 s into dawn, is still grey-violet with the pool still lit. Later dawn was not looked at. "No grey-violet morning haze" is not met.
- **The lantern is weak.** On seed 7 it sits at the far top-left edge, partly under the interface's buttons, and reads as an amber glow on the water, not a lantern. No boat is drawn. On seed 3 it lit but no picture was taken, so whether it was in view is not known. And the morning's note then says "No empty homes, so no boat comes. Add House blocks.", which contradicts it.
- **`05-dusk.png` is not dusk.** `ready=night` opens with night already fallen; it is the night's first seconds. Dusk itself was not looked at.
- **Two carriers** are not in `05-night.png` (one at most). The flame growing taller per spar is the landing's (not mine) and was not judged apart; "brings its thing out of the dark" is only the count going up.
- **The almanac, by eye.** In `05-almanac.png` the spread hides the town of three (the view is centred on the roof). The drawings are plain beige cubes with faint numbers. All three shown give "Blocks"; the apples and place-to-sell rows were not seen in a picture. A tap on a drawing pencilling its plot, the name on the chip, and the chip dim at night are written and typechecked but were never looked at in the game.
- **The right page's "offered"** is only the rules' three suggestions plus an unfound first shape; the interface has no wider list.
- **Free build's two pictures are of different towns** (`05-free-night-before.png` from the dev server shows a town of 64, `05-free-night-after.png` from the built game an empty island), so they compare by colour only: sea, land and sky read the same. The proof is the test that the grade is equal with the switch off.
- **`second-block` on seed 7's old landing** opens with 7 Blocks and the almanac button already there: the roof by the fire is on the highest ground, so it is a Lookout cottage.
- **The first roof's warm window or chimney smoke:** not done.
- **With the card went** the chapter goal's bar, the "First:" line and the lowest want line.
- The walk from a new Empire on seed 1 (roof, second Block, Discovery, almanac) was looked at on the dev server only. Typecheck and eslint pass on the last commit; of the tests, only `night.test.ts` was rerun after the lantern's place search was widened.

### Names other areas call

`useEmpireNight(on)`, `empireNightOn()` (grade); `firePoolOn(stage)`, `darkOn(stage)`, `poolReach`, `poolStrength`, `sparsBurnt` (shore/firepool.system); `doorPoolsOn(stage)`; `lanternOn(stage)`, `lanternWanted`, `lanternPlace`; `pencilEntry(stage, entry)`, `AFTER_DISCOVERY`; `recipePieces(entry)`; `labelsOn(stage)`, `lineAt(age)`, `NAME_FOR`; `createAlmanac`, `almanacPages`, `drawBlocks`; `discoveryName(entry)`; `SHAPE_ENTRY`, `shapeOfEntry`, `PAY`, api `found()`; `roofPiece(st)`, `firstRoof(st)`, `orchardPlace(st)`; `[data-ui="almanac-open"]`, `[data-ui="almanac"]`, `[data-ui="firelight"]`, `[data-ui="lantern"]`, `polygon[data-square="top"]`.

### Traps

- Unit tests do not load content rules: call `await loadContentRules()` or `contentOf(e, firstShape)` is undefined.
- The first shapes are not in the save's `discovered`; their entries `first-shape.beside` and `first-shape.top` are line keys, not almanac entries.
- Firelight and the lantern are page elements blended over the canvas, siblings of it; a capture of the canvas alone will not show them.
- `asks` in `src/ui/lights/index.ts` is now the almanac. Free build's guide button is hidden in an Empire by CSS.
- A lone house on the island's highest ground is a Lookout cottage and pays 2 Blocks.

### Asks

1. Renderer: a real warm local light. `src/ui/lights/firelight.ts` is a stand-in and outside this order's list.
2. Rules' owner: accept or redo `src/life/lights/home/first-shape/` (a content rule I added, outside the list); a second House Block made no Discovery in the rules.
3. Rules and Ships: a first boat that really follows the lantern, or new words for "No empty homes, so no boat comes".
4. Landfall's owner: the flame taller with each spar, and the thing each spar brings seen coming out of the dark.
5. Platform 06: move `ready=night` to the new landing; my two scenes start from it.
6. Shell: a proper switch for Free build's guide button in an Empire in place of my CSS.
7. Whoever owns the brush's tip: it shows behind the guide's note ("…smaller square of them" in `05-second-block.png`).
8. A follow-up for the morning's colour, the lantern's place and drawing, and the almanac's drawings in colour.
