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

Pictures are in `.context/home-05c/` of `wt-studio-almanac` (not in git). All taken on the built game (`vite build`, preview on 5318), 1440 × 900 at 1x unless said, and each opened before it is described here.

**What holds, and what proves it**

- The first roof is never a Discovery, on any ground. `first-shape.rules.ts` holds every Discovery of the rules back until the third Block is spent (`FIRST_FINDS = 3`), so the first roof costs its Block and pays nothing. Test: `home/first-shape/first-roof.test.ts`, fifty landings (seeds 1 to 50: roof by the fire, count 5, nothing found, no almanac) and "a first roof on a height" (seeds 23 and 7 with the roof given the Lookout cottage's role: pays nothing, a reopened save is still 5, the Tall house alone is the second Block's Discovery, the Lookout cottage is told with the third Block, the count equals 6 − 3 + what was told). Seen: `c-one-note-1/7/12/23.png`, `ready=second-block` opens with 5 Blocks, no almanac button, nothing discovered.
- One note at a time. While the guide's note is up the Empire's layer carries `lc-guide-says` and Free build's brush tip is not drawn; when the guide is silent the tip is as before. Free build never has the class. Seen: `c-one-note.png` (seed 7) and the three others: the guide's note alone.
- A recipe is a drawing of the thing. Each of the three to try next shows the game's own picture of the finished building (the picture "Found" uses), under it its Blocks in the game's colours (House red roof on cream wall, Tower stone and blue, Marble white, garden, plaza and grass as their ground, a tree as a tree, a fence or wall as a low board), the kinds with the tray's own icons and how many, and "+2 Blocks" with the Block's icon. Not found yet on the Found page: the same drawing in pencil alone, its name in pencil. Seen: `c-almanac.png` (seed 1), `c-almanac-7.png`, `c-almanac-12.png`. Tests: `ui/lights/almanac.test.ts` (colours per kind, kinds counted, what it pays, pages).
- It opens beside the town. One sheet, 387 px (26.9% of 1440; 37.8% of 1024), on the side away from the fire so the fire stays in sight (left on seeds 1 and 7, right on 12), the town live behind, nothing clipped, the Found page not scrolling at either size. Esc, the button, and a tap outside each close it, and the tap outside builds nothing (logged by `s-flow.mjs` on seed 7). Seen: `c-beside.png` (1440 × 900), `c-beside-1024.png` (1024 × 700).
- A tap on a drawing pencils its plot. Seen start to end on seed 7 for two recipes: Park (`c-tap.png`, `c-plot.png`, `c-made.png`; also as `c-*-park.png`): the sheet closes, the plot is pencilled by the houses with "Park" on the chip, sixteen gardens and two trees in the plot make the Discovery, told +3 Blocks (9 to 12), "Park" written on the ground. Plinth and statue (`c-tap-plinth.png`, `c-plot-plinth.png`, `c-made-plinth.png`, `c-made2-plinth.png`): the plaza by the houses was told as a Shop (+2), the Marble made the Plinth (+3), 9 to 13.
- Every Discovery is told. `ui/lights/almanac.told.test.ts` walks every recipe the first town can be offered (no special piece, before gold: 74 of them, and the two first shapes): each has its drawing, its Blocks to draw, a number of 2 or more, its own name, and when found the pencil line runs right round it, its name is on the ground and as many Blocks fly as the sheet said. Writing it found two recipes (Paddock, Walled garden) with nothing to draw, since they are only fences: fences and walls are now pieces of a recipe.
- Found on the way and fixed: every ground tile of a recipe read as plain floor (`pencil.ts`), two names written on each other when two Discoveries came together (`names.ts`), an empty card drawn as a dot where the almanac button will be (`almanac.css`).

**What is weak**

- The sheet says "+2 Blocks" and a build inside the pencilled plot within the time pays 3 (the rules' pencil bonus, ×1.5). The flying Blocks are the true number; the sheet shows the plain prize. A question for the director: show the bonus on the chip, or leave it a pleasant surprise.
- The first shapes' pictures (`public/guide/first/*.webp`) show a small house in a wide frame, and the Plinth's pencil outline is pale.
- At 1024 × 700 the sheet lies over the compass and home card while it is open.
- The Lookout cottage's plot is pencilled beside a house, where a house alone on a height cannot be made as drawn; and on seed 1 the scene's Park plot fell partly under the tray (15 of 16 tiles reachable), so the Park was made on seed 7.
- `ready=almanac` on seed 12 has no Orchard (7 Blocks): the scene's orchard did not fit there.
- The goal line "The roof is up. Night is coming: see it through by the fire" stays up in the almanac scene in broad day (seen in `c-made.png`).
- Phones were not looked at. Night ("the chip dims") was not looked at.

**Not done**

- The walk on seed 1 from a new Empire to the third Discovery. Two scripted tries from `ready=second-block&seed=1` (`s-walk.mjs`) set down no second house: the scene opens without the House in hand, the guide said "Pick up the House again", and the taps after picking it built nothing. What was seen instead, in pieces: at the first roof she is told "Try a Block beside the house, or on top." and nothing else (5 Blocks, no almanac, no tip); from the afternoon scene the sheet offers Park, Lookout cottage, Plinth and statue at "+2 Blocks" each, and the two flows above. The step between (the second and third Block by hand in the built game) is proved by tests only, not seen.
- The morning boat's line (05b's Result was not on the trunk).
- `npm run perf:edit` was not run (`names.ts` does a few rectangle checks per frame per name showing; the guide's `point()` one class toggle).

**Tests run on the last state**

- `src/ui/lights` and `src/life/lights/discovery*`: 15 files, 175 passed, 2 failed. The two failures are both in `src/ui/lights/lights.e2e.test.ts` ("the opening", wide screen and phone, `/?empire=new&seed=7`): `start.goal` is null at line 50. Not checked against the trunk, so it is not known whether this branch broke it; nothing here touches the goal line on purpose. To settle first when this is merged.
- `src/ui/lights/almanac.test.ts` and `almanac.told.test.ts` alone: 86 passed.
- `src/life/lights/home`: NOT run on the last state. `first-roof.test.ts` (7 tests) and `second-block.test.ts` passed at the first commit (7fecc783) and the rules they test have not changed since; a run of the whole folder at the end went past four minutes and was stopped.
- `tsc --noEmit -p .`: clean. eslint on this order's files: clean.
- Free build: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

**Changes outside my list** (each the smallest that works)

- `src/ui/lights/index.ts`: the almanac is given the fire's place on screen (`fire` option, `firePoint` of `shore/fire`).
- `public/guide/first/beside.webp`, `top.webp`: the Long house and Tall house drawn by the guide tool from two temporary entries. Trap: `npm run guide` does not remake them.

**Traps**

- `first-shape.rules.ts` wraps `ctx.discover` from a content rule. It holds on every look, but it is a core function wrapped from outside.
- The scenes no longer write the count: `second-block.scene.ts` and `almanac.scene.ts` build through the rules (`roofAt`, `setHouse`, `firstRoof`, `afternoon`), so their Blocks are whatever the rules pay.
- The lines `almanac.blocks` and `almanac.sell` are gone; `almanac.pay` ("+{n} Blocks", counted) takes their place in nine languages.
- A `RecipePiece` may now carry `side` (a fence or wall on a square's east or south side).
- The fifty-landings test takes about three minutes; run it on its own.

**Asks**

- Rules (Home's `discover()` owner): take the hold "nothing is found before the third Block is spent" into `discover()` itself and drop the wrap.
- Opening (04b) or whoever owns the goal line: the night line should not stand in the afternoon scene.
- Director: the pencil-bonus number above; and whether the Lookout cottage should be offered before she has a height by her town.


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

## Director's notes (after the merge)
- Seen by me in the built preview at `ada7480b` (`.context/director/trunk-almanac-7.png`,
  `trunk-second-7.png`, `walk-7-*.png`): the sheet beside the town with its small drawings;
  `ready=second-block` with 5 Blocks and one note; the second and third Block set down by real clicks
  (5 to 7 with the first Discovery and the almanac's button, then 8). The walk the agent could not script
  works by hand. Merged as it stands.
- The two failing tests in `src/ui/lights/lights.e2e.test.ts` fail on the trunk without this branch: the
  test is older than the opening (order 04) and no gate of mine ever ran the browser tests. Order 05d
  brings it up to date.
- Ruled: the sheet keeps "+2 Blocks" (what the thing pays anywhere); the chip on a pencilled plot says
  what building it there pays, "+3 Blocks" (05d). The Lookout cottage is offered only when a height lies
  by her town: Home 06, with the hold "nothing is found before the third Block is spent" taken into
  `discover()` itself.
- Left for cards: the first shapes' small picture in a wide frame, the Plinth's pale outline, the sheet
  over the compass card at 1024 × 700, a plot falling under the tray on seed 1, no Orchard in
  `ready=almanac` on seed 12.
