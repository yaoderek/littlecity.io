# 06 the first three lighthouses, each through the slot                             (core)
Model: Fable   Branch: studio/lighthouses/06-the-first-three   From: lights/main once 05 has merged
Starts: after 05. Browser: yes. The director may deal it as three cards instead (one folder each; no folder
touches a shared file, so they build side by side and take the browser in turn).
The rules, lines, scenes and tests of the three folders are order 06a (no browser, started early): this
order is then each folder's `<name>.show.ts` and its two pictures.

## What the player gets
Her first three evenings at sea are three different lighthouses. Firstlight she only has to reach. The Dry
Lamp stands on a rock and must be filled with oil she carries out. The Fallen Tower she rebuilds course by
course from her own blocks, and it gives her the ground and the Flag for a second town.

## Done when
Three folders under `src/life/lights/lighthouses/`, each of `<name>.rules.ts`, `<name>.show.ts`,
`<name>.lines.ts` (nine languages), `<name>.scene.ts`, `<name>.test.ts`, and no other file changed but the
README's one line naming `firstlight` as the folder to copy. Each seen in the built game at 1440 × 900 with
two pictures in `.context/lighthouses-06/`:
- **`firstlight`**: number 1, 400 gold, nothing carried, no guard. Gift: the keeper's store, 24 blocks.
  It draws a keeper's hut and a stack of blocks beside the tower: shuttered and dark when dead; lit, the
  window warm, the keeper at the door, the stack gone home.
  Scene `ready=firstlight`: seed 7, `from: 'voyage'`, 1,000 gold, lying off number 1. (In all three
  scenes what is already lit or carried up is written into the save the scene starts from, not paid for.)
  `firstlight-dead.png`: the dark tower and shut hut, the pill "Relight Firstlight · 400 gold".
  `firstlight-lit.png`: all four gifts in one picture: the sea round it bright, its ground in colour with
  the build bar open on it, "The keeper's store: 24 blocks" shown, the beam resting on number 2.
- **`dry-lamp`**: number 2, 600 gold and 4 casks of oil carried. Gift: a Lighthouse piece, in her tray.
  It draws a bare tower on its rock with a tall glass lamp that fills amber in four bands, one a cask.
  Scene `ready=dry-lamp`: number 1 lit, 1,700 gold, 2 casks carried up and 2 aboard, lying off number 2.
  `dry-lamp-half.png`: the lamp half full, the pill "Carry up 2 casks".
  `dry-lamp-lit.png`: lit, the lamp full, the Lighthouse piece in the tray.
- **`fallen-tower`**: number 3, 900 gold and 40 blocks carried. Gift: a Flag. It draws a stump among fallen stones under a scaffold; a course rises for each 10 blocks
  carried up, the lamp set on the fourth.
  Scene `ready=fallen-tower`: numbers 1 and 2 lit, 2,200 gold, 30 blocks carried up and 10 aboard, lying
  off number 3. `fallen-tower-three.png`: three courses standing, the pill "Carry up 10 blocks".
  `fallen-tower-lit.png`: the whole tower lit, its ground in colour, and the Flag planted on it as a second
  town. If a Flag held before chapter 5 will not found a town there, keep the gift, show the Flag in the
  tray instead, and say so in the Result.
- **Each test** runs its rules through `createEmpire(seed, saved, now, [rules])`: dead, contested where it
  has something carried, lit; the gold taken last; its gift given once and not again from a save where it
  is already lit; a missing or broken bag never throws.
- Each tower is told from the other two and from a plain one at 20 columns, in each of its states.
  Targeted tests pass; free-build digest unchanged.

## Yours to touch
`src/life/lights/lighthouses/firstlight/**`, `src/life/lights/lighthouses/dry-lamp/**`,
`src/life/lights/lighthouses/fallen-tower/**`; one line of `src/life/lights/lighthouses/README.md`.

## Read
The brief's top (`docs/studio/areas/lighthouses.md`), `src/life/lights/lighthouses/README.md`,
`src/life/lights/sea/met/driftwood/` (a folder of the five files).

## Not in this order
Any shared file: if a folder cannot be built without one, stop and say which in the Result. Lighthouses 4
to 10 and the Great one (cards, as Fighting's and Neighbours' cores land). New carried things.

## Result   (the builder fills this in, then stops)

## Director's notes (2026-12-13, before the start, after 05b)

Deal this as three cards, one folder each, in this order: `dry-lamp`, `fallen-tower`, `firstlight`. Each
card is its folder's `.show.ts`, its two pictures, and the lines below that fall in its folder. About 60
turns a card. Read 05b's Result and Director's notes and its pictures in
`../wt-studio-price2/.context/lighthouses-05b/` first.

- **The watch smoke is a thin wisp** (the `dry-lamp` card): a third as wide as now, its top no higher
  than the lamp, the tower plain beside it from above and from the helm, no rings at night. Say the
  helm's frame cost off a contested lighthouse before and after.
- **The rower in sight** (the `dry-lamp` card): on a carry he is never behind the stage's corner lantern
  from the usual side.
- **The blocks said, not counted** (the `fallen-tower` card): the ring reads "10 of 20 blocks carried up"
  (nine languages), the pile is three or four big pale blocks, one a quarter, and the stage is not a heap
  of grey slabs from the helm at 20 columns.
