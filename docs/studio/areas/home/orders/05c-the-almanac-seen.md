# 05c the almanac and the first Discovery, seen            (core)
Model: Fable   Branch: studio/home/05c-the-almanac-seen   From: lights/main with Platform 06 merged
Starts: when a browser is free, after Platform 06. May run beside 05b (no shared files). Browser: yes.

## What the player gets
The almanac is a thing she wants to open: each thing to try is a small drawing of the building it will
be, in the game's colours, with what it pays; it opens beside her town, not over it. And the first two
minutes have no stray note under another, and a count of Blocks that adds up.

## What the director saw (order 05's pictures, `.context/home-05/` in `wt-studio-home5`)
- `05-almanac.png`: the spread lies over the middle of the town. "To try next" is three beige cubes on a
  grid with a faint 1 on them; "Blocks" stands beside each with no number. "Found" is better (the Long
  house, the Tall house, the Orchard are little drawings) but the three not yet found are grey smudges.
- `05-second-block.png` and `05-discovery.png`: Free build's brush tip ("…smaller square of them") shows
  behind the guide's note, two notes on one another at the bottom of the screen.
- The count reads 7 after the first roof (6 − 1 + 2): on a height the first roof is silently a Lookout
  cottage worth 2 Blocks, with no line, no name on the ground, nothing.

## Done when
Seen in the built game at 1440 × 900 on the new landing, seeds 1, 7 and 12, pictures in `.context/home-05c/`:
- **A recipe is a drawing of the thing.** Each of the three to try next shows the finished building as the
  game draws it (the same little picture the "Found" side uses once it is found), with under it how to make
  it as Blocks in the game's own colours for each kind (a House Block reads as a House Block, a Tower as a
  Tower, grass as grass), and what it pays: "+2 Blocks", the number always there. Not found yet on the
  facing page: a pencil outline of the same drawing, never a grey smudge. `c-almanac.png`.
- **It opens beside the town.** The spread sits on the side of the screen away from her town's middle
  (the fire stays in sight), no wider than 40% of the screen, with the town still live behind; Esc, the
  button, or a tap outside closes it. At 1440 × 900 and at 1024 × 700 nothing is clipped. `c-beside.png`.
- **A tap on a drawing pencils its plot** on the ground by her town, the name on the chip, and the spread
  closes so she sees it; building it makes the Discovery. Seen, start to end, for two different recipes:
  `c-tap.png`, `c-plot.png`, `c-made.png`. At night the chip dims (order 05 wrote it, never looked).
- **One note at a time.** While the guide's note is up in an Empire, Free build's brush tip is not; when
  the guide has nothing to say the tip shows as before. Free build itself unchanged. `c-one-note.png`.
- **The count adds up.** The first roof is never a Discovery: it costs its Block and pays nothing, on any
  ground. The first Discovery is always the second Block's (Long house or Tall house). A Lookout cottage is
  found later like any other, with its line and its name on the ground. `ready=second-block` opens with 5
  Blocks and no almanac button. A test over 50 seeds: first roof by the fire, count is 5.
- **Every Discovery is told.** No rule pays Blocks without the pencil line, the name on the ground and the
  Blocks flying: a test that walks every recipe on offer in the first town and checks each one's telling.
- The walk from a new Empire to the third Discovery on seed 1, on the built game (order 05 only walked it
  on the dev server): what she was told at each step, in the Result.
- Targeted tests (`src/ui/lights`, `src/life/lights/discovery*`, `src/life/lights/home`), typecheck and
  eslint on your files, the Free build line unchanged.

## Yours to touch
`src/ui/lights/almanac*`, `src/ui/lights/guide/**`, `src/ui/lights/names.ts`, `src/life/lights/discovery.system.ts`,
`src/life/lights/home/first-shape/**`, `src/life/lights/home/scenes/second-block.*` and `almanac.scene.ts`,
`src/life/lights/shore/pencil*`. The brush tip only through the Empire's own switch (say where). Not
`src/life/lights/shore/` beyond `pencil*` (05b's), not `src/life/lights/opening/**` (04b's).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` above its Log. Order 05's Result
(`05-almanac-and-first-night.md`), all of it. Platform 06's Result.

## Not in this order
The night, the morning, the lantern (05b). The storm (04b). New recipes. The chapter card (Platform 07).
If at turn 110 the three drawings are not in a picture, stop the rest and finish that.

## Result   (the builder fills this in, then stops)

## Director's notes (2026-12-13, before the start)
- Platform 07 has merged into the guide's files since this was written: the guide is paused at a helm, in a
  fight and while a film plays, an owed chapter card is said first on being left, and the helm's `reach`
  step is cut. Read its Result (`docs/studio/areas/platform/orders/07-nothing-over-the-sea.md`) before
  touching `src/ui/lights/guide/**`, and keep its tests in `guide/steps.test.ts` green.
- On the new landing, seen by me in the built preview (`.context/director/l3-second-block.png` and
  `l3-almanac.png` in `wt-lights`): `ready=second-block` opens with 7 Blocks and the brush tip
  ("…smaller square of them") behind the guide's note; `ready=almanac` opens with the spread over the wreck
  and the town. Both are this order's. Seed 23's first plot stands on a height above the strand: the
  first-roof count rule must hold there (5 Blocks).
- Home 05b is running in `src/life/lights/shore/**` (all but `pencil*`), `src/ui/lights/firelight.ts` and
  `src/render/**`: keep out of those. It may add one line for the morning boat and ask the guide to say it:
  if its Result is on the trunk when you start, wire that line; if not, leave it.
