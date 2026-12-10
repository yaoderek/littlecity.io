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

---

# Stage 1 — Chapters 1 and 2 (Landfall, Staying)

Trunk: `lights/main` (worktree `wt-lights`). Each owner: branch `lights/1-<owner>`,
worktree `wt-lights-1-<owner>`.

## Who owns what

| Owner | Owns | May also edit |
|---|---|---|
| Rules | `src/empire/lights/**` (pure rules and their tests), `src/empire/lights-api.ts` | may READ and copy from the retired `src/empire/{empire,appraise,growers,orders,tuning,requests,sim}.ts`; must not import them |
| Town | `src/life/lights/**`, `src/parts/lights/**` | `src/life/town/**`, `src/life/people/**` (small, marked) |
| Interface | `src/ui/lights/**`, the wiring in `src/app/lights.ts` and the Empire parts of `src/app/main.ts` and `src/ui/interface.ts`, `tray.ts`, `pieces.ts` | |
| Jobs | `src/empire/jobs/**` (fishing re-pointed, felling new) | `src/life/boats/**`, the fisher's and trees' life files (small, marked) |

**Retired, do not import or extend** (the lattice build; removed at this stage's
join): `src/empire/session/**`, `src/empire/sea/**`, `src/empire/{empire,state,api,chart,ships,rank,raids,purse,census,codec,store}.ts`,
`src/life/empire/**` except as a source to copy drawing code from,
`src/ui/empire/**` except as a source to copy from, `src/render/sea/` region
stitching, `src/fly/across.ts`.

## Where they meet: `src/empire/lights-api.ts` (the Rules owner writes it first)

The Rules owner's first commit, message exactly `Stage 1: the rules' first cut`,
publishes this file and a working `createEmpire(...)` behind it; the others
merge `lights/1-rules` for it and until then work against the sketch below
with a small fake of their own.

```ts
export type Want = 'food' | 'green' | 'fun' | 'pride' | 'safety';
export type SpecialPiece = 'stall' | 'fountain' | 'windmill' | 'lighthouse' | 'cannon' | 'flag' | 'monument';

export interface Producer {
  key: string;                // stable: kind@anchor cell
  kind: string;               // 'stall' | 'shop' | 'inn' | 'pier' | 'windmill' | 'wheat' | …
  at: CellKey;                // where its gold rises
  rate: number;               // gold per second now, happiness included
  staffed: boolean;
}
export interface Ripe { key: string; at: CellKey; kind: string; golden: boolean }
export interface Gathering { id: number; key: string; kind: string; gold: number; stops: readonly CellKey[] }

export interface EmpireEvents {
  earned: { at: CellKey; gold: number };            // a coin rises from a building (already counted)
  blocks: { at: CellKey | null; n: number; why: 'discovery' | 'felling' | 'salvage' | 'bought' | 'wreck' };
  discovered: { entry: string; at: CellKey; gold: number; blocks: number };
  settlers: { n: number };                           // a boat brings n people
  chapter: { n: number };                            // a chapter's goal was met; n is the new chapter
  ripe: { key: string };
  away: { hours: number; gold: number; by: readonly { at: CellKey; gold: number }[] };
  changed: null;                                     // anything the HUD shows
}

export interface Empire {
  // read by the interface and the town
  readonly gold: number;
  readonly rate: number;                             // gold per second
  readonly blocks: number;
  readonly people: number;
  readonly homes: number;
  readonly happiness: number;                        // 0–100
  readonly wants: Readonly<Record<Want, number | null>>; // 0–1; null: not yet counted
  readonly lowestWant: Want | null;
  readonly chapter: number;
  readonly goal: { line: string; done: number; of: number };
  producers(): readonly Producer[];
  ripe(): readonly Ripe[];
  suggestions(): readonly { entry: string }[];       // three almanac buildings that could be made now
  specials(): readonly { piece: SpecialPiece; price: number }[];   // on the tray this chapter
  blockPrice(n: number): number;
  on<E extends keyof EmpireEvents>(e: E, fn: (p: EmpireEvents[E]) => void): () => void;

  // done by the player, through the interface or the town
  allows(edits: readonly Edit[]): { ok: true; edits: readonly Edit[] } | { ok: false; why: 'blocks' | 'special' };
  buyBlocks(n: number): boolean;
  buySpecial(piece: SpecialPiece): boolean;
  gather(key: string, by: 'tap' | 'job' | 'auto'): Gathering | null;
  carried(id: number, stop: number): void;           // the town reports each stop; pay arrives at the last
  jobPaid(job: string, quality: number, at: CellKey): { gold: number; blocks: number };

  // fed by the shell
  see(world: World, shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask): void;
  tick(now: number, play: number): void;
  snapshot(): unknown;                               // saved with the world
}
export function createEmpire(seed: number, saved: unknown | null, now: number): Empire;
```

The town reaches it with `empireOf(stage)` (`src/empire/stage.ts`, kept:
the interface owner attaches it in the shell). Mist is the Light owner's
`mayBuild`; `allows` answers only blocks and special pieces.

## The first fifteen minutes this stage must give (design 4, 7, 9)

Landfall at dusk on the lit clearing with 8 blocks from the wreck; a house and
a fire; night passes; settlers come by boat; fish from the rocks and fell a
tree (the two mini-games) for gold and blocks; a stall; discoveries paying
blocks and gold; gold rising from buildings with the rate beside the count;
people and the happiness face; The town asks naming the goal, three things to
discover and the lowest want; 12 people, a stall earning and the flag raised
ends chapter 2. Away for an hour: the gold showers in on return.

---

# Stage 2 — Chapter 3: Into the mist

Trunk `lights/main`. Owners: branch `lights/2-<owner>`, worktree `wt-lights-2-<owner>`.

| Owner | Owns |
|---|---|
| Rules | `src/empire/lights/**`, `src/empire/lights-api.ts`: chapter 3's goal and what it brings; the Lighthouse as a bought great light with a rising price; what each find pays; mending ruins; a lost light |
| Voyage | `src/world/big/**` (the finds in the generator and the `WorldPlan`), `src/empire/voyage/**` (pure: the boat's state, sailing, seeing, landing, relighting), `src/life/lights/sea/**` (the boat and what is seen at sea), the helm in `src/empire/jobs/helm.ts` |
| Finds | `src/life/lights/finds/**`, `src/parts/lights/**` (wrecks, ruins, dead and relit beacons, the good timber, as drawn and tapped), `src/ui/lights/**` (the map's marks, a find's small card, the bell and the name) |

Where they meet:

- **`WorldPlan.finds`** (Voyage, in the generator): each find `{ id, kind: 'wreck' | 'ruin' | 'beacon' | 'timber' | 'shoal' | 'fragment', x, z, landmass }`, placed by band (design 5, 8): a dead beacon on a headland of the landmass nearest home within a skiff's reach; two wrecks on reefs between; ruins on the first wild landmasses; the home landmass's good timber and ruined hut.
- **The boat** (Voyage): the settlers' boat lies wrecked until chapter 3 begins; repairing it costs blocks (Rules: `repairBoat()`), after which the player can take the helm from a wheel bubble over it. On one world the boat's position is plain world columns. As she sails, `field.look(x, z)` marks what she sees. She cannot pass through land or docks. Leaving the helm leaves her where she is; `H` still goes home.
- **Finds, to the rules** (`Empire`, additions by the Rules owner): `found(id)` when first seen (the bell, the map mark); `salvage(id)` for a wreck or the timber (pays blocks and gold once); `relight(id)` for a dead beacon reached by the boat (costs gold; returns the great `Light` the shell adds to the field); `mend(id)` for a ruin once it is lit (free; the building becomes the player's and counts as a discovery of its kind).
- **The Lighthouse** (Rules): on the tray from chapter 3 as a special piece; a great light of reach 22 once built (the Light owner's `lightsOf` already treats it so); its price rises with each one bought.
- **Chapter 3's goal**: the boat repaired and a dead beacon relit. Then chapter 4's goal line appears and nothing else of chapter 4 exists yet.
