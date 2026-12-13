# 05 the second Block, the almanac, and a first night worth sitting through         (core)
Model: Fable   Branch: studio/home/05-almanac-and-first-night   From: lights/main once 04 has merged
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
