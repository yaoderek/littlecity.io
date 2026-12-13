# 06a the first three lighthouses: their rules, lines, scenes and tests            (core)
Model: Opus   Branch: studio/lighthouses/06a-the-first-three-rules   From: lights/main at 5aaf192f or later
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-lh6a
Starts: now (03 has merged). May run beside every other order: it adds new folders only. Browser: no.

This is the half of order 06 (`06-the-first-three.md`, read it first) that needs no browser. The drawing
(`<name>.show.ts`) and the pictures stay with 06, after 05.

## What the player gets
The first three lighthouses are three different things to win, by the rules: Firstlight she only reaches
and pays for; The Dry Lamp wants four casks of oil carried out; The Fallen Tower wants forty blocks. Each
gives its own gift, once.

## Done when
Three folders under `src/life/lights/lighthouses/`, each of `<name>.rules.ts`, `<name>.lines.ts`,
`<name>.scene.ts`, `<name>.test.ts`, and no other file changed (but see "A piece as a gift" below):
- **`firstlight/`**: claims number 1 (`ctx.claimLighthouse`, order 03's Result has the shape). 900 gold,
  nothing carried, no guard. Gift: the keeper's store, 24 blocks (`why: 'lighthouse'`).
  Scene `firstlight`: seed 7, `from: 'voyage'`, 1,000 gold, the fitted boat lying off number 1 (within 6
  columns, hull afloat, the way `src/life/lights/sea/dark.scene.ts` places her with `fitted` and
  `seaSpot`; the helm not taken, so the relight offer shows).
- **`dry-lamp/`**: claims number 2. 1,400 gold and 4 casks of oil. Gift: one Lighthouse piece in her tray.
  Scene `dry-lamp`: number 1 lit, 1,700 gold, 2 casks carried up and 2 aboard, lying off number 2.
- **`fallen-tower/`**: claims number 3. 2,000 gold and 40 blocks. Gift: one Flag in her tray.
  Scene `fallen-tower`: numbers 1 and 2 lit, 2,200 gold, 30 blocks carried up and 10 aboard, lying off
  number 3.
- In all three scenes what is already lit, carried up or aboard is **written into the save the scene
  starts from** (`relit`, `chain.given`, `chain.aboard`, `chain.begun`), never paid for, so the scene holds
  whatever the prices become. A lighthouse lit that way has not given its gift, and must not give it.
- **Gold and carried counts are read from `CHAIN`** (`src/empire/lights/lighthouses/tuning.ts`:
  `CHAIN.gold[n - 1]`, `CHAIN.carried[n]`) so the director's later re-pricing is one file; the gifts' sizes
  are each folder's own `export const` at the top of its rules file.
- **Lines** (`defineLines('<name>', …)`, nine languages, in the folder): its gift named once, in the way
  a one-time reward reads today ("The keeper's store: 24 blocks", "From the lamp room: a Lighthouse
  piece", "Under the fallen stones: a Flag"). Nothing shows them yet (05 shows a gift); export them so 05
  and 06 can. The lighthouses' names are order 04's (`chain.lines.ts`): do not write them here.
- **Each `<name>.test.ts`** runs its rules through `createEmpire(seed, saved, now, [rules])` the way
  `src/empire/lights/lighthouses/price.test.ts` does: dead; contested where it has something carried;
  lit; the gold taken last and whole; its gift given once, and not again from a save where it is already
  lit; a missing or broken bag never throws. And opens its scene the way
  `src/life/lights/sea/scenes.test.ts` does: the boat afloat within 6 columns of its lighthouse,
  `relightBlock(id)` answering what the scene promises (`null` for firstlight with 1,000 gold; `'owed'`
  for the other two until what is aboard is carried up, then `null`).
- Targeted tests pass (`src/life/lights/lighthouses`, `src/empire/lights/lighthouses`,
  `src/life/lights/sea/scenes.test.ts`, `src/app`), typecheck and eslint clean on your files, the Free
  build line unchanged.

## A piece as a gift
Find how a one-time piece reaches her tray today (`held(p)` and `SpecialPiece` in
`src/empire/lights/shared/context.ts`, the ledger in `shared/ledger.ts`, how the Flag or the first
Lighthouse piece is given at a chapter). If a rule can already give one, use it. If not, add **one**
function to the shared context for it (the smallest that works, with a test beside the ledger's), and name
it in the Result. If a Flag held before chapter 5 will not found a town, still give it, and say in the
Result what happens when she tries to place it.

## Yours to touch
`src/life/lights/lighthouses/firstlight/**`, `dry-lamp/**`, `fallen-tower/**` (no `.show.ts`). At most
the one shared function above.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/lighthouses.md` above the Log. This area's orders 03
(its Result: every call you need) and 06. `src/life/lights/sea/met/driftwood/` (a folder found by file
name). `src/empire/lights/README.md`.

## Not in this order
Any drawing, any picture, the browser. The pill, the map, the names (04). Loading and carrying on screen
(05). Lighthouses 4 to 10. The chain's own rules: if one is wrong, say so in the Result and work round it.

## Result   (the builder fills this in, then stops)
