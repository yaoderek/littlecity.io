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

### Done (every item of "Done when", each with a passing test)
- **`firstlight/`** claims 1: `CHAIN.gold[0]`, nothing carried, no guard. Gift: `KEEPERS_STORE = 24` blocks
  (`why: 'lighthouse'`, at its column). Scene `firstlight`: seed 7, from `voyage`, fitted, 1,000 gold, afloat within
  6 columns of number 1, the helm not taken (no `up`): `relightBlock` is `null`, and the relight goes through.
- **`dry-lamp/`** claims 2: `CHAIN.gold[1]`, `CHAIN.carried[2]` (4 oil). Gift: `LAMP_ROOM = 1` Lighthouse piece in her
  tray. Scene `dry-lamp`: number 1 lit, 1,700 gold, 2 casks up (contested), 2 aboard: `'owed'`, then `carryUp`, then `null`.
- **`fallen-tower/`** claims 3: `CHAIN.gold[2]`, `CHAIN.carried[3]` (40 blocks). Gift: `UNDER_THE_STONES = 1` Flag in
  her tray. Scene `fallen-tower`: 1 and 2 lit, 2,200 gold, 30 blocks up, 10 aboard: `'owed'`, then `carryUp`, then `null`.
- The three scenes share one helper, `lieOff(kit, { n, gold, lit?, given?, aboard? })`, exported from
  `firstlight/firstlight.scene.ts`. It writes `gold`, `seen`, `relit`, `chain.begun/given/aboard` into the save the
  scene starts from, never paid for. Then it puts the relit lights in the field, as the boot gives them back, and
  lays her nearest the lighthouse with the hull fitting, bow to it where it fits. The scene tests check that a
  lighthouse lit this way gives no gift.
- **Lines**: `firstlight.gift` (counted: "The keeper's store: {n} blocks"), `dry-lamp.gift` ("From the lamp room: a
  Lighthouse piece") and `fallen-tower.gift` ("Under the fallen stones: a Flag"), in nine languages. The piece names
  match the locale files (Phare, Leuchtturm, Drapeau…). Nothing shows them yet.
- **Tests run** (through `turn.sh heavy`):
  - The three folders: 18 tests.
  - `src/empire/lights/lighthouses`, `src/empire/lights/shared` (with the new `ledger.test.ts`) and
    `src/life/lights/sea/scenes.test.ts`: 50 in all.
  - `src/app` and `src/i18n/content.test.ts`: 114.
  - All pass. Typecheck is clean and eslint is clean on my files.
  - The Free build line is still `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

### The one shared function (a piece as a gift)
No rule could give a piece: chapter gifts and buying write `s.owned` inside Platform's files. I added
**`ctx.givePiece(p: SpecialPiece, n = 1): void`** (declared in `shared/context.ts`, built in `shared/ledger.ts`).
It adds `n` to `s.owned[p]` and emits `changed`. Junk (n < 1, NaN, an unknown piece) gives nothing. It does not
touch `bought`, so the next one's price is not raised. `specials()` lists a piece held before its chapter, so it is
in her tray. Its test is `shared/ledger.test.ts`.

### A Flag before chapter 5
The Flag is given and held, and the tray shows it, since `specials()` lists anything held. Founding a town is
not gated by chapter: `shared/look.ts` founds one for any Flag planted more than `FLAG_TOWN.apart` (40) columns
from every town. On seed 7 number 3 lies about 68 columns from the fire, so a Flag planted on its lit ground
should found a second town in chapter 3 or 4. I have not checked this in the browser, and I have not checked
whether the build bar hides the Flag before chapter 5. Order 06 should check both.

### Not done (by the order: 06's)
The `.show.ts` drawings, the pictures, and anything in the browser.

### The names other areas call
- Rules' `api` through `contentOf(empire, rules)`:
  - Firstlight's is the `LighthouseHandle` (`place`, `state()`, `given()`, `begin()`).
  - The Dry Lamp's adds `casks`; the Fallen Tower's adds `blocks`.
- Each rules file exports `N` and its gift's size: `KEEPERS_STORE`, `LAMP_ROOM`, `UNDER_THE_STONES`.
- The scenes export `UP` / `ABOARD`; firstlight's exports `OFF` (6) and `lieOff`.
- `ctx.givePiece(p, n?)`.

### Traps
- Scene tests that open the save on an empire that never ran `see()` count the home Flag as still held:
  `ctx.spent` is null until the world is seen. Compare tray counts before and after; never compare to a fixed number.
- `lieOff` replaces `st.e` (`st.fresh`), as `grant` does. A scene that kept the old empire across it would read stale state.

### Asks
- Platform: name `ctx.givePiece` in `src/empire/lights/README.md`'s contracts list ("content gives a one-time piece
  with `givePiece`"). That file is not in my list.
