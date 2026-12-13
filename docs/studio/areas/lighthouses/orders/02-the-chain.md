# 02 the chain: ten lighthouses and the Great one, placed and ruled                (core)
Model: Opus   Branch: studio/lighthouses/02-the-chain   From: lights/main once the Lighthouses survey has merged
Starts: now. Alone in this area (03 and 04 both start from it). Browser: no.

## What the player gets
The sea holds ten dead lighthouses and the Great one where there was a single beacon, each within reach of
one before it, leading out through every part of the map. Each has its own price, the beam always has a
next one to rest on, and from the fourth on there are two to choose between. Her old town still loads with
what she had lit still lit.

## Done when
**1. Placed.** New pure file `src/world/big/lighthouses.ts`: `placeLighthouses(seed, plan, height)` answers
`WorldLighthouse[]` (`{ n, id, x, z, landmass, kind: 'headland' | 'rock' | 'mole' | 'fort' | 'great', off }`,
`n` 1 to 10 and 11 for the Great one, `off` an open-sea column within 5 to lie off). `generateEmpireWorld`
calls it last (after `settleNations`), keeps the answer as `plan.lighthouses`, and appends numbers 2 to 5, 7
to 10 and the Great one to `plan.finds` as finds of kind `beacon` (ids `beacon-2` … `beacon-10`, `great`),
so everything that reads a dead beacon today reads them. Nothing placed earlier moves: a test holds seeds 7,
11 and 23 to today's landmasses, towns, nation and finds. The rule:
- *A stand* is a dry column whose 3 × 3 is dry and all of one landmass, 14 or more from the map's edge,
  with 3 or more open-sea columns (water 3 or more from any land, `distanceToLand` in `finds.ts`) within 5,
  15 or more from any town's middle, 8 or more from a ruin, outside every settled nation's waters.
  *A landmass's headlands* are, in each of eight directions from its middle, the stand with the most water
  within 4.2 columns (add `rand(seed, 'lighthouse', x + z * size) * 0.04` to break ties).
- *The pick* for number `n`, reach `r`, and a list of wishes (each a test of a landmass; never home's
  landmass, the capital's, or a settled nation's fort's): for each wish in turn, and for `apart` 45, then 35,
  then 25: of the headlands of the landmasses that pass, within `r` of home's fire or of a lighthouse
  numbered below `n`, and `apart` or more from the fire and from every lighthouse placed so far, take the
  one whose nearest of those is farthest. The first that yields one wins. If none does: any stand on any
  landmass within `r`, the farthest from the rest.
- *In this order.* 1: the find `beacon`, where it is. 6: the Red Sails' fort (`plan.nations`), id
  `fort:red-sails`, kind `fort`, not a find. 5: of the towns after the first, the one farthest from the
  fire; the stand nearest its berth (the 15 from its own middle not asked), kind `mole`. The Great one: the
  capital landmass's headland farthest from the fire. Then by the pick: 2 (`r` 70; wishes: wilds or
  survivors band with no town and an islet or under 150 in area; wilds or survivors with no town; any),
  kind `rock`. 3 (70; the same but not an islet and 150 or more; then as 2). 4 (105; share 0.3 to 0.65, no
  town, an islet; the same, any size; any), kind `rock`. 7 (105; Iron Fleet band, not an islet; Iron Fleet
  band; share 0.5 or more). 8 (105; as 7 but first a landmass other than 7's). 9 (105; Grey Court band, not
  an islet, not the Grey Court landmass nearest the capital; Grey Court, not an islet; Grey Court; share 0.5
  or more). 10 (105; that landmass nearest the capital; then as 9). With no Red Sails fort or no second
  town, that number is placed by the pick (105; share 0.5 to 0.65; any) as a plain find.
- *Held on seeds 1 to 40 by a test:* ten and the Great one on every seed; 2 and 3 within 70 of the fire or
  a lower number, 4 to 10 within 105; the Great one within 105 of one of the ten and farther from the fire
  than all of them; no two nearer than 25. (Number 1 is today's beacon: up to 71 from the fire, not moved.)
  The survey's trial placed seed 7 at: 1 (117, 131), 2 (124, 67), 3 (79, 187), 4 (167, 80), 5 (145, 113),
  6 (186, 112), 7 (225, 73), 8 (37, 206), 9 (125, 225), 10 (226, 150), the Great one (211, 206). Yours may
  differ by a few columns (the mole); print yours in the Result. The trial left seed 36 with nine.

**2. Ruled.** New area `src/empire/lights/lighthouses/` (`rules.ts`, `state.ts`, `tuning.ts`, tests at that
folder's top level), installed in `empire.ts` after neighbours and before content, its contracts declared in
`shared/context.ts`, its player-facing calls added to `src/empire/lights-api.ts` (add only):
- `setLighthouses(list)` beside `setFinds` (one line each in `src/app/lights.ts`, `src/app/lights-ready.ts`
  and `src/empire/lights/testing.ts`). With none set, every find of kind `beacon` is a lighthouse, numbered
  in the order given, so today's tests keep their meaning.
- `lighthouses()`: each `{ n, id, x, z, kind, off, state, gold }`. `state` is `'lit'` when its id is in
  `s.relit`, or for kind `fort` when that nation is beaten; `'contested'` when dead and its id is in the
  saved `s.chain.begun`; else `'dead'`.
- `nextLighthouse()` (same shape as today, replacing "nearest to the last lit"): the lowest number among 1
  to 10 not lit; all ten lit, the Great one; the Great one lit, null.
- `farLighthouse()`: null until three of the ten are lit; then the lowest dead number above the next one
  that lies within 105 columns of the fire or of a lit lighthouse; never the Great one.
- `lighthousePrice(id)`: `{ gold }` from `CHAIN.gold = [900, 1400, 2000, 2600, 3400, 0, 5600, 7000, 9000,
  12000]` and `CHAIN.great = 20000`. `beaconPrice` stays and answers the next one's gold. `BEACON.growth`
  goes.
- `relight(id)` (Sea's, same checks and same `relit` event): takes that lighthouse's gold; refuses a `fort`
  (it is lit by beating the nation, as today) and refuses the Great one until all ten are lit. The Great
  one's light clears `greatLighthouseReach(size)` columns of land (154) and its lit water covers the map.
  `src/empire/voyage/voyage.ts` asks the price of the one she lies off, not `beaconPrice`.

**3. Old saves.** The saved part is `s.chain = { begun: string[] }`, read so that a missing or broken part
is an empty one and never throws; the save's version stays 1. Fixtures in
`src/empire/lights/lighthouses/fixtures/`, each loaded by a test on seed 7: a save of today's Empire with
`relit: [{ id: 'beacon', … }]` (number 1 is lit, the next is number 2 at 1,400 gold); one with the Red
Sails beaten (number 6 is lit); one with neither and no `chain`; one whose `chain` is a string.

**4.** Targeted tests pass (`tools/turn.sh heavy npx vitest run --project unit <your files and the ones you
changed>`), the free-build digest is unchanged, and the Result carries seed 7's eleven places.

## Yours to touch
`src/world/big/lighthouses.ts` and its test; `src/world/big/empire-world.ts` (the plan's field, the call,
the appended finds); `src/empire/lights/lighthouses/**`; `src/empire/lights/empire.ts` (the install line);
`src/empire/lights/shared/context.ts` and `shared/state.ts` (the chain's lines); `src/empire/lights-api.ts`
(add only); `src/empire/lights/sea/rules.ts`, `sea/water.ts`, `sea/tuning.ts` (`nextLighthouse`,
`beaconPrice`, `relight`, `BEACON`); `src/empire/voyage/voyage.ts` (the price lines); the three
`setLighthouses` lines; `src/empire/lights/README.md` (the area's row); tests that counted one beacon or
the growing price.

## Read
The brief's top (`docs/studio/areas/lighthouses.md`), `src/world/big/finds.ts` (how the beacon's headland
is tested), `src/empire/lights/README.md` (areas, contracts, install order).

## Not in this order
Anything on screen (04, 05). Carried things, a folder's claim, gifts (03). The Great one's fight. Settling
the Iron Fleet or the Grey Court. Chapters. The relight pill still shows the next one's gold until 04.

## Result   (the builder fills this in, then stops)

**Seed 7's eleven** (`plan.lighthouses`, from `placeLighthouses`; pinned by an inline snapshot in
`src/world/big/lighthouses.test.ts`):

| n | id | kind | x, z | the trial |
|---|---|---|---|---|
| 1 | `beacon` | headland | 117, 131 | same |
| 2 | `beacon-2` | rock | 124, 67 | same |
| 3 | `beacon-3` | headland | 49, 157 | 79, 187 |
| 4 | `beacon-4` | rock | 90, 161 | 167, 80 |
| 5 | `beacon-5` | mole | 149, 112 | 145, 113 (on the berth, which is water) |
| 6 | `fort:red-sails` | fort | 186, 112 | same |
| 7 | `beacon-7` | headland | 87, 225 | 225, 73 |
| 8 | `beacon-8` | headland | 225, 73 | 37, 206 |
| 9 | `beacon-9` | headland | 208, 32 | 125, 225 |
| 10 | `beacon-10` | headland | 227, 153 | 226, 150 |
| 11 | `great` | great | 211, 206 | same |

1, 2, 6 and the Great one match the trial; 5 is four columns off; 10 is three. The rest differ from 3 on.
On landmass 12, two headlands pass 3's first wish: (49, 157), whose nearest to the fire or a placed
lighthouse is 68.0, and the trial's (79, 187) at 67.7. The rule as written takes (49, 157), and that
cascades: 4 then lands on another rock. The trial's 7 and 8 are my 8 and 7, swapped. I tried centring the
octants differently, the home middle as the fire, a box-based owner, open sea that must connect, and
counting holding ruins; none gives (79, 187). I kept the written rule.

**Seed 36:** this rule gives ten and the Great one without the fallback. Seed 36 has no Red Sails fort,
so 6 is placed by the pick as the plain find `beacon-6` at (75, 203) on landmass 13. I could not
reproduce the trial's nine. The fallback is hardened anyway: if every wish and the "any stand within
reach" step fail, it takes the free stand nearest the fire or a lower number, so a number is never left
unplaced.

**Seed 30:** with the rule as written, 5's mole stood 20.9 from number 1. So 5 now skips any stand within
25 of one already placed (its own town still allowed), and if a town has none it moves to the next town
farthest from the fire. Seeds 1 to 40 hold every invariant listed above.

### Done
- Placed: `src/world/big/lighthouses.ts`, called last in `generateEmpireWorld`. It sets `plan.lighthouses`
  and appends `beacon-2`…`beacon-10` and `great` (kind `beacon`) after every other find. Nothing earlier
  moves: lands, towns, nations, the original finds and the terrain hash are pinned on seeds 7, 11 and 23.
  The world tests that counted finds by chapter (`finds.test.ts`, `towns.test.ts`, `nations.test.ts`)
  leave out the chain's ids.
- Ruled: the new area `src/empire/lights/lighthouses/` (`rules.ts`, `state.ts`, `tuning.ts`, `chain.test.ts`,
  `fixtures/`). It is installed last, after neighbours, and its `lighthousesApi` is assembled before `own`.
- Old saves: `s.chain = { begun: string[] }`, read by `readChain`. A missing, string, array or junk value
  reads as `{ begun: [] }`, non-strings are dropped, duplicates are removed, and it never throws. The
  save's version stays 1. Four fixtures on seed 7 are each loaded by a test:
  - `save-beacon-lit`: 1 is lit, the next is `beacon-2` at 1,400.
  - `save-red-sails-beaten`: 6 is lit.
  - `save-neither`: no `chain`.
  - `save-chain-broken`: `chain` is a string.
- Checks:
  - Targeted tests pass:
    - `src/world/big`: 230, plus 44 in `lighthouses.test.ts`, about 60 s.
    - The rules area, voyage, life finds, night, lights-ready and battle: 113 and 338.
  - Typecheck is clean, and eslint is clean on the changed files.
  - `node tools/digest.mjs` is unchanged in full, `empire.` lines included. The free-build line still
    prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

### The names other areas now call
- `Empire` (`src/empire/lights-api.ts`, add only; types `LighthouseKind`, `LighthousePlace`, `Lighthouse`):
  - `setLighthouses(list: LighthousePlace[]): void`. An empty list means none are set, which falls back
    to the beacon finds: `beacon`→1, `beacon-N`→N, `great`→11, others take the next free number in order.
  - `lighthouses(): Lighthouse[]`, each `{ n, id, x, z, kind, off, state: 'lit'|'contested'|'dead', gold }`.
  - `farLighthouse(): { id, x, z } | null`. On seed 7 with 1 to 3 lit, it is `beacon-5`.
  - `lighthousePrice(id): { gold } | null`. The Great one is 20,000 and a fort is 0. A plain number 6
    (with no fort) costs `CHAIN.six` = 4,500; every other number costs `CHAIN.gold[n-1]`.
  - `nextLighthouse()` keeps its shape and is now the lowest unlit of 1 to 10, then the Great one, then null.
  - `beaconPrice` is the next one's gold. It is `BEACON.price` (900) when no lighthouse is known, and 0
    when all are lit.
- World: `WorldPlan.lighthouses: WorldLighthouse[]`, each `{ n, id, x, z, landmass, kind, off }`.
  `placeLighthouses(seed, plan, height, owner?)`.
- Ctx (`shared/context.ts`, a Lighthouses section):
  - `lighthouseList()`, `setLighthouseList(list)`, `lighthouseLit(id)`, `lighthouseNext()`.
  - `lighthouseGold(id)`.
  - `lighthouseRefuses(id)`: `'fort'`, or `'great'` before all ten are lit.
  - `lighthouseReach(id)`: for the Great one, `{ light: greatLighthouseReach(256) = 153.6, water: 363 }`,
    and the water covers the map.
- Tuning: `CHAIN` and `GREAT` in `lighthouses/tuning.ts`, re-exported from `../tuning.ts`.

### Sea's files, changed
- `sea/rules.ts`:
  - `beaconPrice` is the next one's gold.
  - `nextLighthouse` asks `ctx.lighthouseNext()`.
  - `relight` checks `ctx.lighthouseRefuses(id)` first and charges `ctx.lighthouseGold(id) ?? beaconPrice`.
  - `litWater` reach is `ctx.lighthouseReach(id)?.water ?? LIT_WATER`.
- `sea/water.ts`: the old "nearest to the last lit" `nextLighthouse` function is removed.
- `sea/tuning.ts`: `BEACON = { price: 900 }`, and `growth` is gone.
- `voyage/voyage.ts`: `VoyageRules` gains an optional `lighthousePrice?(id)`, and `relight` charges
  `rules.lighthousePrice?.(f.id)?.gold ?? rules.beaconPrice`.

### Touched outside the list (each small, declared)
- `shared/light.ts`: `beaconLight` gives `great` the reach `greatLighthouseReach(CHAIN.map)`.
- `src/app/lights-ready.ts`: in `nearestFind`, kind `beacon` now takes only the id `beacon`. On seed 7,
  `beacon-2` (58.1) is nearer the fire than `beacon` (58.9), so this keeps today's scenes on number 1.
- `src/app/main.ts`: `setFarBeacon` filters to the id `beacon` for the same reason.
- `sea/litwater.test.ts`: the old nearest-to-the-last-lit tests are replaced by one that expects the
  first in order.
- `src/empire/lights/README.md`: the area's row, Sea's calls, and the install order.

### Not done
- Nothing writes `s.chain.begun` yet, so `contested` only comes from a save. Order 03 is meant to write it.

### Behaves differently in prepared scenes
- Any scene with more than one beacon find now prices by number, not by growth. The next one after 1 is
  `beacon-2` at 1,400, where today's growth price would be different.
- With every lighthouse lit, `beaconPrice` reads 0.
- Scenes that sail to "the nearest beacon" still go to number 1 (see `lights-ready.ts` above).
- In `inChapter4` (`testing.ts`), `setLighthouses([])` falls back to the beacon finds as before.

### Asks
- `src/life/lights/sea/start.ts` (lines 158, 168, 280, 330, and 375's relight label) and
  `src/life/lights/finds/finds.ts:251` (`relightPrice: () => e.beaconPrice`) still show the next one's
  price, not the price of the one she lies off. They should call `e.lighthousePrice(id)?.gold`. This
  belongs with 04's pill.
- `src/life/lights/ships/start.ts:151`: its `VoyageRules` has no `lighthousePrice`, so it falls back to
  `beaconPrice`. One line would pass it through.
- Voyage's `offersRelight` still offers the Great one before ten are lit. The rules refuse it at
  `relight`, so nothing breaks, but the offer shows.
