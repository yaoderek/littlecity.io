# 02 the chain: ten lighthouses and the Great one, placed and ruled                (core)
Model: Fable   Branch: studio/lighthouses/02-the-chain   From: lights/main once the Lighthouses survey has merged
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
