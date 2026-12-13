# 05 the price seen: load, carry up, contested, the gift                            (core)
Model: Fable   Branch: studio/lighthouses/05-the-price-seen   From: lights/main once 03 and 04 have merged
Starts: after 03 and 04. Alone in this area. Browser: yes (one short run).

## What the player gets
At home's pier she loads what a lighthouse wants, sees it on her deck, sails it out and watches it carried
up. A lighthouse part paid looks part paid from far off. When it catches, what it gives her is shown once.
Every later lighthouse draws itself through the same door.

## Done when
Seen in the built game at 1440 × 900 in the prepared scene **`?empire=new&ready=price`**
(`src/life/lights/lighthouses/price.scene.ts`: seed 7, `from: 'voyage'`, number 1 lit and 2 of number 2's 4
casks carried up, both written into the save it starts from; 2,000 gold, 30 blocks; the boat moored at
home's pier with nothing aboard),
with these pictures in `.context/lighthouses-05/`:
- **`pier.png`: loading.** While a lighthouse that is pointed out still wants oil or blocks, that thing
  stands on the pier by the boat (casks; a pile of blocks). A click loads one boatload (`load(what)`); the
  pill reads "Load 2 casks of oil · 100 gold" or "Load 10 blocks". Nothing owed, nothing on the pier.
- **`deck.png`: aboard.** The two casks stand on her deck, seen from the helm, number 2 pencilled ahead.
- **`contested.png`: part paid, from 20 columns.** Number 2 with lanterns lit at its foot, a thin smoke,
  and what has been carried up standing there to be counted by eye (two casks; blocks in courses). Beside
  `dead.png` and `lit.png` of a plain lighthouse from the same distance, the three cannot be confused.
- **`carry.png`: carrying up.** Lying off it the pill reads "Carry up 2 casks"; the rower takes them
  ashore and sets them down (`carryUp(id)`), the way the relight's row ashore plays today.
- **`relight.png` and `gift.png`.** All carried, the pill reads "Relight The Dry Lamp · 600 gold". Relit,
  its gift is named once on screen the way a one-time reward is shown today ("From its store: 12 blocks"
  for a plain one), never again on a later visit or after loading the save.
- **The slot's screen half.** A lighthouse's `<name>.show.ts` can draw its own tower and its own way of
  showing the price being paid for its number, told its state and what has been given each time they
  change; the plain drawing above steps aside for that number and for no other. Proved in a test with a
  drawing defined in the test.
- **`src/life/lights/lighthouses/README.md`:** ten lines on adding a lighthouse (the five files, the
  claim, what the chain gives, what it must make true, its scene's name and its two pictures).
- New lines in nine languages in `src/life/lights/lighthouses/price.lines.ts`. A test holds the scene's
  set-up. Targeted tests pass; free-build digest unchanged.

## Yours to touch
New files in `src/life/lights/lighthouses/` (`plain.show.ts`, `price.show.ts`, `price.lines.ts`,
`price.scene.ts`, `README.md`, tests); the carry-up flow beside the relight flow in
`src/empire/voyage/voyage.ts`; the pill in `src/life/lights/sea/start.ts`; the casks and block pile in
`src/parts/lights/finds.ts`; the dead and lit beacon in `src/life/lights/finds/finds.system.ts` only where
the plain drawing must step in or aside.

## Read
The brief's top (`docs/studio/areas/lighthouses.md`), this area's order 03 (its Result: the calls),
`docs/studio/areas/sea/orders/04-fit-out-act-landfall.md` (its Result: crates on the pier, acts, how the
relight plays).

## Not in this order
Any lighthouse's own folder (06). Guards, fights, a town's wants. New kinds of carried thing. Sea's hold.

## Result   (the builder fills this in, then stops)

**Builder, 2026-12-13. Code and tests: commit `6c12da2c` (the scene and its test: `a875ab94`).** Pictures are in
`.context/lighthouses-05/` of this worktree (git-ignored), taken in the built game at 1440 × 900, seed 7, with
`.context/lighthouses-05/shoot.mjs`.

**Done, and seen**
- `pier.png` (`ready=price`): two casks stand on the pier's end with the tag "Load 2 casks of oil · 100 gold"; one
  click loads the boatload (gold 2,000 to 1,900, aboard 2) and the pier is bare. Good. `pier-loading.png`: the
  casks fly about three columns over open water to her, since she lies off the pier; it reads as a toss, not a carry.
- `deck.png`: the two casks stand before her mast seen from the helm, the Dry Lamp's dark shape ahead. Good.
- `contested.png`, `dead.png`, `lit.png` from 20 columns by day, `contested-night.png`, `dead-night.png`,
  `lit-night.png` by night (each with a `-crop.png`): dead is a bare dark tower in the amber cloud with gulls;
  contested has a plank stage on legs beside the tower with two countable casks, three lit lanterns banded
  amber and pale, a watch fire and a line of small puffs rising; lit glows warm with its halo. The three cannot
  be confused, by day or by night. Not as good as it should be: the smoke is drawn as small opaque puffs and
  reads as a dotted line more than as smoke, pale mauve under the mist's tint at that distance; by night the
  casks are dark shapes that are hard to count, the lanterns carry the picture.
- `carry.png` (`ready=price`, after loading and being put off number 2) and `dry-lamp-carry.png`: the pill reads
  "Carry up 2 casks"; the rower rows ashore the relight's way (`p-carry-row.png`, `p-carry-up.png`), the casks
  ride with him and stand on the stage after (aboard 2 to 0, four casks on the stage in `relight.png`).
- `relight.png`, `dry-lamp-relight.png`: "Relight The Dry Lamp · 600 gold" with four casks standing; relit, gold
  down 600. `gift.png`, `dry-lamp-gift.png`: "From the lamp room: a Lighthouse piece" over the lit tower, the
  piece in her tray. `firstlight-gift.png`: "The keeper's store: 24 blocks" with block cards rising, blocks 12 to 36.
  The cards are large and overlap the tower.
- `dry-lamp-contested.png`: the same contested foot in `ready=dry-lamp` from 20 columns.
- The slot's screen half: `slot.ts` (`drawLighthouse`, `drawingOf`, `ownTower`, `tell`), proved in `slot.test.ts`
  with a drawing defined in the test: the plain drawing is told to take its things away at that number and
  draws the others; a second claim throws; given back, the plain one takes it up again.
- `README.md`, ten lines. Nine languages in `price.lines.ts`. The scene's set-up is held by `price.scene.test.ts`.

**Not done, or done and not seen**
- Blocks were never seen in the built game: "Load 10 blocks", the pile on the pier and deck, the courses at a
  foot and "Carry up 10 blocks" are built, and the layout is tested (`price.test.ts`), but no prepared scene has
  a pointed-out lighthouse that wants blocks. The same for the plain gift line "From its store: 12 blocks"
  (tested in `gift.test.ts`; all three lighthouses in the scenes have their own gift line).
- "Never again after loading the save" is held by a test at the rules (`gift.test.ts`: one `lighthouseGift`, none
  from the loaded save), not by reloading the built game. The show names a gift only on that event.
- A tower drawn by a lighthouse's own show (`tower: true`) was not seen: no lighthouse has one yet. The finds'
  tower steps aside by `ownTower(n)`; only the slot is tested, not the finds' drawing.
- The rower still carries the relight's lantern and goes in at the door on a carry; the casks appear on the stage
  when he arrives. A cask in his arms and a walk to the stage is the sea's (`boat.system.ts`).

**Tests run** (files named): `slot.test.ts`, `price.test.ts`, `gift.test.ts`, `price.scene.test.ts`,
`src/empire/voyage/voyage.test.ts` (two new carry tests): 51 passed in 5 files. `src/i18n/content.test.ts`: 49 passed. `tsc --noEmit` clean; eslint clean on the 16 changed files. Free build:
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

**Traps**
- Soft meshes (the MIST pattern: `smokePuffMesh`, `firelightMesh`) do not show from the helm at 20 columns, by day
  or night; opaque meshes and `PATTERN.glow` do. Hence the drawn puffs.
- The sea's far shape (`sea/horizon.ts`, 13 to 22 columns) paints a translucent purple tower over a dead or
  contested lighthouse and over anything standing in front of its foot. The stage is set a column aside for that.
- The Dry Lamp's rock is stepped (heights 5, 4, 3, 1): things laid on the ground at its foot are hidden behind
  the next step. Hence the level stage on legs.
- The pill appears about 10 s after a carry click (the rower walks and rows back first).
- A voyage carry is a `Relighting` errand with `carry` set, so `boat.system.ts` plays it unchanged.
- The carry pill is placed by the same `away` rule as the relight pill in `sea/start.ts` (`host.hidden()` hides it).

**Asks**
- Sea: do not draw the far shape over a contested lighthouse (or stop it at the foot).
- Sea: on a carry the rower takes a cask and sets it down on the stage (`footLay(...).stage`), no lantern, no door.
- Sea: `SeaShow.pier` has no height; `ActWorld['voyage']` does not name `offersCarry` / `carryUp` (cast in
  `carry.ts`); a `carry.act.ts` in `sea/acts/` would replace the prepend in `start.ts`.
- Sea: the lit number 1 is labelled "The Mole Light" from the helm while its pill says "Relight Firstlight".
- Rules: a `given(id)` on the Empire, so `plain.show.ts` need not read `snapshot().chain.given`.
- Render: a soft smoke that shows from the helm at 20 columns, to replace the drawn puffs.
- Fighting: the "Gun · 250 gold" tag sits over the boat at her berth (`pier.png`).
- Director: a prepared scene with a lighthouse that wants blocks (number 3 pointed out), to see the block half.

## Director's notes (2026-12-13, before the start)
Written before much of the trunk it now starts from. What has changed:
- **Port 5318. About 140 turns.** Worktree `wt-studio-price`. Home 06a2 is working in `src/ui/lights/**`,
  `src/life/lights/shore/**`, `src/life/lights/home/**` and the guide: stay out of those.
- **06a has merged**: `firstlight/`, `dry-lamp/` and `fallen-tower/` exist with their rules, gift lines
  (`firstlight.gift`, `dry-lamp.gift`, `fallen-tower.gift`: "Nothing shows them yet") and scenes
  (`ready=firstlight`, `ready=dry-lamp`, `ready=fallen-tower`), built with `lieOff` in
  `firstlight/firstlight.scene.ts`. So: `ready=price` is built with `lieOff` where it fits; the gift shown
  once says the lighthouse's own gift line when it has one and the plain line when it has none; and
  `contested.png`, `carry.png`, `relight.png`, `gift.png` are also taken in `ready=dry-lamp`, and
  `gift.png` once more in `ready=firstlight` (24 blocks, the first gift she ever gets).
- **She lies on open water** (Sea 03d, `homeBerth`), not against the pier: what waits to be loaded stands
  on the pier's end nearest her berth, and loading is a click on it from the town's view.
- **Words at sea** go through the sea's pill and `show.say` / `sayAtSea` as Sea 10 left them (its Result
  in `docs/studio/areas/sea/orders/10-the-helm-in-a-fight.md`); nothing new is drawn over the sea
  (Platform 07's rule), and a pill hidden by `host.hidden()` is not shown by force.
- **The mist is warm now** (Sea 03b, 03e): the far cloud is cream to amber by day, deep amber over the
  dark. `dead.png`, `contested.png` and `lit.png` from 20 columns are judged against that cloud, by day
  and once by night: lanterns and smoke must read on amber, not on the old grey.
- Never run a test command with no file named. Scene tests can take 60 s beside other agents: run a
  timed-out one again alone before believing it.

## Director's notes (after the merge)
- Merged whole at `11be63e1`. Seen by me on the preview: the casks and "Load 2 casks of oil · 100 gold" on
  the pier's end in `ready=price`; "Carry up 2 casks", the stage, the casks and the lanterns from the helm
  in `ready=dry-lamp`. The relight and the gift I took from the builder's pictures.
- Not seen by anyone, so not told to Derek as in: the block half, the plain gift line, a reload after a gift.
- The Asks are order 05b (the second pass), with a scene that wants blocks. The Gun tag over the boat at
  her berth went to Fighting 05b. `given(id)` on the Empire goes with Lighthouses 06.
