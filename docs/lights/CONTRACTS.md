# The Lights: contracts (Stage 0)

One world. Its size is data (`World.size`, 48 by default; Empire's is 256 or
what the engine owner settles). Coordinates are the grid's own: column
`(x, z)`, level `y`. There is no other coordinate space.

## Who owns what in Stage 0

| Owner | Branch | Owns |
|---|---|---|
| Engine | `empire/oneworld` | `src/core/grid.ts` and what reads the size, `src/resolve/**`, `src/world/big/**` (and `src/townmaker/oneworld.ts`), `src/app/**`, `src/empire/store.ts`, the `?empire=1` shell |
| Look | `empire/calm` | `src/render/**` |
| Light | `lights/0-light` | `src/empire/light.ts`, `src/empire/lights-api.ts`, the build gate |

## Where they meet

**The world** (Engine): `generateEmpireWorld(seed): { world, terrain, plan }`
where `plan` (`WorldPlan`) names, for the design's bands (section 5): the
landing clearing (its fire's column), each landmass with its band and what it
holds (empty, wreck, ruins, dead beacon, survivor town, a nation's fort, the
capital), in plain data that later stages read. Stage 0 needs only the
landing, the landmasses and their bands; finds and towns may be placeholders.

**The masks** (Light), pure, in `src/empire/light.ts`:

```ts
export interface Light { x: number; z: number; great: boolean; reach: number; id: string }
export interface LightMask {
  /** A light reaches this column: it may be built on. */
  clear(x: number, z: number): boolean;
  /** Seen once (by the boat, or within 8 of clear land): its shape shows through the mist. */
  seen(x: number, z: number): boolean;
  /** Changes whenever either answer may have: the view redraws the mist only then. */
  readonly version: number;
  /** Row-major bytes for the view to upload: 0 unknown, 1 seen, 2 clear; size × size. */
  readonly bytes: Uint8Array;
}
export function lightsOf(world: World, shape: ShapePlan, great: readonly Light[]): Light[];
export function maskOf(size: number, lights: readonly Light[], seen: Uint8Array): LightMask;
```

Rules (design 6): a great light is the landing's fire, a Lighthouse (22), a
relit beacon (16), the Great Lighthouse; a small light is any structure people
live or work in (not fences, walls, paths, docks, stairs, bridges), reach 5,
and only within 45 columns of a great light.

**The gate on edits** (Light, hooked where the Engine's "may the player build
here" mask is asked): a placement on a column that is not `clear` is refused
with the game's refusal ghost and the line "The mist is too thick to build
here: bring a light closer." Erasing and tools on clear land are as in Free
build. Blocks are free in Stage 0 (stock comes in Stage 1).

**The view** (Look) takes the mask through an additive call,
`view.setMist(mask: { size: number; bytes: Uint8Array; version: number } | null)`,
and draws: clear land and sea as they are; mist as one still, soft gradient
over everything else (nothing floating, nothing animated but a very slow
drift); seen things in pencil through it; a soft ring at the light's edge; and
on the flat map at far zoom, clear in colour, seen in pencil, unknown as
parchment under cloud. `null` (Free build) draws no mist at all.

**The shell** (Engine): `?empire=1` opens the saved empire or makes one
(`?empire=new&seed=N` for a throwaway): the big world, the landing lit, the
mask kept up to date after every edit, the rebuilt controls, fly mode, the
boat seeing as it sails (the existing helm may be reused as it is on one
world), saving in the empire's own database. None of the lattice code is
imported by the shell.
