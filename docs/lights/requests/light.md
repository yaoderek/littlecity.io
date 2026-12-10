# Light (branch `lights/0-light`)

## Running note

**Done** (all in `src/empire/light.ts`, tests in `src/empire/light.test.ts`, 28 passing):
the clear and seen masks (`maskOf`, `LightField`), a town's lights (`lightsOf`), seeing (`seeFrom`,
`seeNear`, `LightField.look`), a lost light, the gate (`mayBuild`, `MIST_REFUSAL` in all nine languages).

**Numbers** (this Mac, Node, best of 15–40 runs): a full 256 mask with 400 lights (8 great) **1.2–1.6 ms**;
one edit after it (a hut added or taken away) **0.03 ms**; a great light lost or relit, with the huts it
tethers, **0.06 ms**.

**Next**: nothing owed. `tools/translate/lines.test.ts` still misses two lines that are not mine
(`src/app/main.ts` 212/214, the Engine's "This land is already yours." / "This land is yours now: build
on it."): the Engine owner's to translate or delete with the territories.

## What the Engine (`empire/oneworld`) calls, and when

```ts
import { maskOf, lightsOf, mayBuild, FIRE_REACH, BEACON_REACH, greatLighthouseReach, BOAT_SIGHT } from '@/empire/light';
```

- **On load** (or a new empire): `const seen = saved ?? new Uint8Array(size * size)`;
  `field = maskOf(size, lightsOf(world, shape, great), seen)`. `great` is the lights the engine knows
  of and the resolver does not: the landing's fire `{ id: 'fire', x, z, great: true, reach: FIRE_REACH }`,
  each relit beacon (`BEACON_REACH`), the Great Lighthouse (`greatLighthouseReach(size)`), each with a
  stable id. `seen` is written in place: **save that array** with the empire (seen never goes back).
- **After every edit** (once the new shape plan is resolved): `field.setLights(lightsOf(world, shape, great))`.
  It diffs by id and touches only what changed; it returns true (and `field.version` moves) only if an
  answer changed. Then hand the mask to the view (below). Same after a beacon is relit or the fire moves.
- **The boat**, as it sails (each step or a few times a second): `field.look(x, z)` (14 columns).
- **The gate**: where the game asks "may the player build here", after `canApply` says yes, ask
  `mayBuild(field, edit)`; a refusal carries `reason: MIST_REFUSAL`, shown through the game's own
  refusal ghost (`say()` translates it). It passes the town's own damage (`setRuin`) always, and a
  `repair` on a burnt Lighthouse's own column (so it can be relit).
- A burnt Lighthouse (any block at damage stage 2+) comes out of `lightsOf` as a great light with
  `asleep: true`: it lights nothing and tethers nothing; its land and the huts it alone tethered go
  back under mist. Mended, the same land comes back exactly. Buildings under mist are untouched: what
  else sleeps there (people, rate) is the Rules' to read from `field.clear(x, z)`.

## What the Look (`empire/calm`) receives

`view.setMist(field)` (a `LightField` has `size`, `bytes`, `version`), or `null` in Free build.
`bytes` is row-major, `x + z * size`, `size × size`: **0** unknown (parchment, cloud), **1** seen (pencil
through the mist), **2** clear (as it is). Re-upload only when `version` changed since the last frame.
Clear land is always seen, so a column only ever goes 0 → 1 → 2 and 2 → 1 (a light lost), never back to 0.

## How design 6 was read where it was not exact

- **Distances** are Euclidean, in columns, from the light's point to the column's (x, z). A small light
  is tethered when its own point is within 45 of a great light's point (not of its lit land). So a chain
  of huts reaches at most 45 + 5 from the last great light.
- **A building's light** stands at its footprint's middle (the mean of its distinct columns, so a 2 × 2
  house's light is at a half column).
- **"Buildings people live or work in"** = the kind table's `building` kinds: house, tower, windmill,
  marble; a lighthouse is a great light instead. Marble laid as **grand steps, a quay wall, a plinth
  or a terrace** (its role) is not a building and gives no light.
- **A ruin** = any block of the structure at damage stage 2 or more (the same test the resolver uses for
  a house nobody lives in, minus the scaffolding: a building being mended back from stage 1 still lights).
- **The landing's fire** has no number in the design: `FIRE_REACH = 16` (a relit beacon's), a
  suggestion for the Engine to change.
- **The Great Lighthouse** "everything within 60% of the map": reach `0.6 × size` from where it stands.
- **"Within 8 of clear land"** is within 8 of a clear column; clear land is itself seen.
- **Mending in the mist**: design 6 forbids it, but a burnt Lighthouse puts its own column under mist, so
  `repair` is allowed on a sleeping great light's own column, and nowhere else in the mist.
- **Edges** (fence and wall pieces) touch two columns: both must be clear.
