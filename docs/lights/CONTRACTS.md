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

# Stage 3 — Chapter 4: Not alone

Trunk `lights/main`. Owners: branch `lights/3-<owner>`, worktree `wt-lights-3-<owner>`. The Rules owner starts
first (from `lights/2-rules`, before Stage 2's join); the others start from the joined trunk.

| Owner | Owns |
|---|---|
| Rules | `src/empire/lights/**`, `src/empire/lights-api.ts`: towns' standing and what trade pays; the trader's calls and deals; when raiders come and what a raid costs; Mend's price; the Cannon piece; powers bought and counted; chapter 4's goal |
| Towns | `src/world/big/**` (survivor towns in the generator and the `WorldPlan`), `src/life/lights/towns/**` (the town alive in its own clearing, its banner, its trader's boat sailing, mooring and loading), the clearing that is theirs in `src/empire/light.ts` |
| Defence | `src/life/lights/raid/**` (raiders out of the mist, using the base game's `src/life/raid/**`, `src/life/cannon/**` and `src/life/mischief/**`), no rebuilding by itself in Empire, Mend paid for, the Cannon and its crew, manning a gun (`src/empire/jobs/gun.ts`), powers spent, the fire brigade |
| Interface | `src/ui/lights/**`: the trader's card, a town's card on the map (banner, standing, gift), the Powers drawer with counts and prices, Mend's price at the cursor, the raid's warning, chapter 4's goal line |

Where they meet:

- **`WorldPlan.towns`** (Towns, in the generator): each `{ id, name, x, z, landmass, seed, makes: Good, wants: Good }`
  (`Good` is a `ChainLink['good']` other than `ship`). The first lies within a skiff's reach of home (the 25–30%
  band), on a landmass of its own, with a landing a boat can reach; two more lie further out for later stages.
  A town is grown by the base game's town maker from its `seed`, about 30–60 house blocks, with a pier.
- **Their clearing** (Towns, in `src/empire/light.ts`): a town stands in a clearing of its own light (reach 12)
  that is always clear of mist once the player has seen it, and is **not** the player's: `mayBuild` refuses
  there with "This is their town." Nothing of the player's counts there. (An ally's light joins the player's in
  Stage 5; leave the seam: one flag on the light.)
- **Towns, to the rules** (`Empire`, additions by the Rules owner):
  - `setTowns(towns)` once at boot (not saved, like finds); `towns()` gives each
    `{ id, met, standing, stance: 'wary' | 'neutral' | 'friendly', route, visitDue }`; standing is 0–100 and
    starts at 30 (neutral from 25, friendly from 50).
  - `meet(id)`: the player's boat or light first reaches the town (event `met`), +5 standing.
  - **The trader's boat.** Once chapter 4 has begun (a beacon relit), the first town's boat sets out for the
    player's shore whether or not it has been met: `visitDue` counts play seconds down (first call 45 s), event
    `trader { town, deals }` when she lands; she waits 120 s of play, then leaves (event `traderLeft`), and comes
    again every 4 minutes of play. Each call brings **two deals** drawn from the town's seed:
    *they sell* blocks (a lot of 10–20 at about 60% of `blockPrice`) and *they buy* a load of what the player's
    town makes (a staffed producer of a kind they want: fish from a pier, loaves from a bakery, and so on; if the
    town has none, a load of fish the player catches by hand: one fishing job). `deal(town, index)` does one:
    for a bought load it answers with a `Gathering` (people carry crates from the producer to the trader's
    boat; the gold arrives when the last crate is aboard). Each deal done: +8 standing, event `traded`.
  - `gift(id, gold)`: +1 standing per 25 gold, at most +10 a day.
  - **Friendly** (standing 50): a route opens by itself: the town's trader now pays a steady rate while she
    sails (a `Producer` of kind `route`, its coin rising at the player's pier or landing), and the town warns of
    raids (below).
- **Raiders** (Rules decide when and how big; Defence plays it):
  - `raidDue`: play seconds until the next raid, or null. The first comes 90 s of play after the first deal
    (so chapter 4's goal reads in order); after that at most one in 12 minutes of play. **Only while playing**:
    the shell reports `touched(play)` on any input; a raid sets out only if the game was touched in the last
    120 s of play; an idle game is never attacked; a raid under way plays out (Review Focus 1).
  - Event `raid { id, ships, raiders, from: { x, z }, warned }` when the sails leave the mist (60 s from shore
    if a friendly town warned, 25 s if not): 1–3 longships, one raider per 8 people (2–12).
  - Defence reports the end: `raidOver(id, { repelled, burnt, stolen })`; the rules take the stolen gold (the
    raiders carry off at most 10% of the treasury, 150 at most; the first raid 40 at most), count the ruins and
    answer what was lost. A raid counts as **seen off** when no building burnt out.
  - **Nothing rebuilds by itself in Empire.** A ruin earns nothing, houses nobody and weighs on the safety
    want. `mendPrice(squares)` gives `{ blocks, gold }` (one block per three damaged squares, or gold at 80% of
    those blocks' price); `payMend(squares, with)` pays. Defence turns the base game's rebuilding off in Empire
    and makes Mend ask first; Interface shows the price at the cursor.
  - **The Cannon** joins the tray in chapter 4 (a special piece with a rising price). The base game's crews
    fire it at raiders' ships by themselves; the player may man it (a gun job: aim, press to fire).
  - **Powers**: `powers()` gives `{ power: 'lightning' | 'bomb' | 'big-one', price, held }`; `buyPower(power)`;
    `usePower(power)` spends one held (false if none). The Hand and the Mallet stay free. A power dropped on
    the player's own town does what it does.
- **Chapter 4's goal**: a trade made with a survivor town, and a raid seen off or mended after (two parts).
  Then chapter 5's goal line appears and nothing else of chapter 5 exists yet.
- **What the player must see** (Gate 3): smoke on the horizon before the town is met; her boat coming in and
  mooring; crates carried aboard; the banner changing colour; sails out of the mist with a bell; raiders
  ashore with torches; a gun firing and a longship sinking; a burnt house standing as a ruin until Mend is
  paid; a bought lightning strike on a raider.

# Round A — what discovery round A changes (chapters 1 and 2)

From `docs/lights/discovery-a.md` (read it: each item below names its proposal or mend there, and the report's
rule stands unless changed here). Three owners; branches `lights/a-<owner>`, worktrees `wt-lights-a-<owner>`,
cut from `lights/a-base` (trunk + Stage 2's finds + Stage 3's rules).

| Owner | Owns |
|---|---|
| Rules | `src/empire/lights/**`, `src/empire/lights-api.ts` (on `lights/3-rules`, as before) |
| Work | `src/life/lights/gold.system.ts`, `ripe.system.ts`, `mood.system.ts`, `discovery.system.ts`, new `src/life/lights/work/**`: everything seen of producers, workers, bubbles, coins and big days |
| Shore | `src/life/lights/landfall.system.ts`, `settlers.system.ts`, `flag.system.ts`, `beach.ts`, new `src/life/lights/shore/**`, the hands and jobs in `src/empire/jobs/**`, `src/ui/lights/**`: the landing, its fire, the first night, the boats, the flag, the tray and cards |

**Rules** (interface first, as one commit `Round A: the rules' first cut`):

1. *Mend 1.* A discovery's prize is priced from what the player's own building cost in blocks; a thing made
   only of free ground pays the least prize (2 blocks, 8 gold).
2. *Mend 3.* No taper on jobs. Felling pays 2 blocks (3 for a perfect go); a felled tree is gone until it
   grows back (6 minutes of play). Fishing pays 4–12 gold by the catch, the first fish of a town day 10 at
   least. The world is the limit.
3. *Proposal 3, Hands wanted.* Staffing by walk: each worker lives in a house and takes the unstaffed producer
   with the shortest walk from their own door (dearest on a tie, never past 40 steps). `Producer.worker` is
   that door, or null: shut.
4. *Mend 5.* The price of a bought block eases back one step for each minute of play without buying, never
   below the first price.
5. *Mend 6.* A green or a playing field serves the 20 people nearest it, not the town. (Interface shows only
   the face, no number, below 20 people.)
6. *Mend 7.* A shop or inn on a plaza with a stall earns half as much again; the Stall is the best earner for
   its price in chapter 2.
7. *Proposal 10, Swelling bubbles.* As written; `Ripe.size` 0–3 (plain, plump, heavy, bursting); a barn
   gathers at plump; `Gathering.crew` 1–4 by size.
8. *Proposal 1, Build up the fire.* `fire: { level, reach, price }` (price null at the top); `feedFire()`
   pays and answers the landing's new great `Light`: 60, 160, 360 gold for reach 13, 16, 19. Saved. (The same
   verb on a relit beacon comes later: leave the seam.)
9. *Proposal 11, Show them once.* As written: woodcutter after three trees felled by hand (+1 block per 120 s
   at a tree in the light near their home: event `blocks` with why `woodcutter`), rock fisher after three
   fish (a `fisher` producer feeding the nearest stall within 40 steps, +0.12/s), gatherer after five bubbles
   tapped (gathers plump bubbles within 12 columns). Each is one of the town's workers. Event
   `taught { trade, home }`. After it, that job by hand pays double for its first five goes of a town day.
10. *Proposal 5, Keep the fire in.* As written: `night` stays 90 s; `glow` 1 → 0.2 in three steps of 30 s;
    `spars` (5 at landfall); `feedSpar()` makes the fire bright and answers the next of the five grants (a
    barrel +10 gold; a fourth survivor; a sea chest +2 blocks; the far light that answers; the ship's cat);
    `feedBlock()` burns one block: bright all night. Never to embers: +2 blocks at dawn (event `fireHeld`).
11. *Proposal 4, Big days pay.* As written, on the play clock: event `bigDay { kind: 'market' | 'wedding' |
    'show' | 'supper', at, lasts }` and `bigDays()` for what is on now; the multipliers are the rules'.
12. *Proposal 7(a).* `people` goes up when the settlers step ashore: event `boat { n, landsIn: 12 }` when the
    sail should show, then `settlers` as now when she lands.

**Work** (seen in the town): shut buildings and the "Hands wanted" board, a new worker walking from her door to
the nearest shut building and its shutters opening, nobody drawn working where the rules say unstaffed
(3); bubbles in four sizes and pickers by `crew` (7); the woodcutter's round, the rock fisher carrying to the
stall, the gatherer (9); the town's market day, wedding, show and harvest supper started by the rules'
`bigDay` and double-size coins from the stalls while the market is on (11); *Proposal 14, Coins say what
sold*; *Mend 10*: on return each roof gives up its coins in turn over five seconds.

**Shore**: *Mend 2*: the hand over the settler fishing from the landing's rocks; the fire in four sizes, a
tap on it showing its price, the mist drawing back as it is fed (8); the first night: the fire burning down,
five spars to tap, a settler carrying each to the fire, the five small scenes at the edge of the light (10);
the skiff's sail showing 12 s out, landing in the light on the beach nearest the newest empty home, each
settler counted as they step onto the sand (12); *Mend 11*: the view eases to the flag once, the build ghost
and the hands are put away while the banner runs up, and it is planted where roofs do not hide it; *Mend 12*:
a click on a ripe grower's ground gathers, whatever piece is in hand; *Mend 13*; the happiness face without
its number below 20 people (5); *Proposal 8, Pencil on the ground* last, if there is time.

Not in this round: Sacks at the door (Stage 4), The tide gives back, The morning boat (Stage 4's discovery
round), Who's aboard (b) and (c), and the two mini-games redone (Timber!, The net): waiting on Derek.

**Round A, added 2026-12-09 from Derek's play:**
- *Coins.* Every coin is 0.71× its Stage 1 size. Steady income raises no coin (the count ticks); coins only for
  one-time pay. `earned` carries `why`. Proposal 14 and market-day double coins are cancelled.
- *The sky is never scripted.* Time of day, seasons and weather run by themselves from the first frame in
  every chapter (the base game's signals). A new game opens 30 s before dusk, clear, late in summer. The
  shell feeds the rules `sky(part, progress)`; the first night is the sky's first night (105 s); chapter 1
  ends when a house stands and the first dawn has come, in either order. Owners: Shore (shell, landing),
  Rules.

# Stage 4 — Chapter 5: The town works

Trunk `lights/main`. Owners: branch `lights/4-<owner>`, worktree `wt-lights-4-<owner>`. The Rules owner starts
first; the others start from the trunk once Stage 3 is joined. Gate 4: a town that hums: goods flowing, the rate
climbing, the player's hands free. Every owner leaves a prepared scene (`docs/lights/HOW-TO-WORK.md`).

Standing notes from Derek that bind this stage: steady income is silent (no coin, no repeating reward effect);
the town itself shows what earns; nothing new is drawn bigger than what exists; the sky, seasons and weather
are never scripted; a preview opens prepared.

| Owner | Owns |
|---|---|
| Rules | `src/empire/lights/**`, `src/empire/lights-api.ts`: chains by carrying; the sawpit and quarry; ships and the shipyard's menu; trade routes; a second town by Flag; chapter 5's goal |
| Work | `src/life/lights/work/**` and the town systems it owns: every chain seen end to end; loads waiting where they jam; handcarts; sawyers and quarrymen; every producer's shut and open look |
| Ships | new `src/life/lights/ships/**`, `src/ui/lights/shipyard.ts`: the shipyard's menu, a ship built on the slip where it can be watched, the launch, cogs plying their routes on the sea and on the map |
| Pieces | the sawpit and the quarry as recognised buildings of Empire (rules and parts), the Flag and Monument special pieces' art; never recognised in Free build |

Where they meet:

- **Chains by carrying** (discovery A, "Sacks at the door"; Rules). A link's share is loads carried over loads
  made: a source makes a load every 40 s; a carrier's round trip is 2 × steps ÷ 0.8 + 6 s; a walk that is path
  or plaza all the way goes by handcart, three loads a trip; a seller sells a load per 30 s and the rest wait.
  Still worked out from the plan (the same while away). `ChainLink` gains `cart: boolean`, `made`, `carried`
  (loads a minute) and `Producer` gains `waiting` (0–6 loads stacked at its door, or at a seller's counter).
  The numbers must keep a compact town near what it earns today and make a sprawling one visibly worse.
- **Every producer of design 7.2** earning and chaining as its table says, each with a shut look (Work).
  **Sawpit** (beside trees) and **quarry** (on rock) make blocks slowly, not gold: `blocks` event with why
  `sawpit` / `quarry` at the building; their look and recognition are the Pieces owner's, Empire only.
- **Seen** (Work): sacks and baskets carried along each working link; a handcart on a paved one; up to six
  loads stacked where they wait; a bare counter where nothing arrives; sawyers at the pit and a growing stack
  of planks; quarrymen and cut stone. No coins for any of it.
- **The shipyard** (Rules, Ships): the base game's shipyard, recognised as now. `ships()` lists the player's
  ships `{ id, kind: 'skiff' | 'cog' | 'galleon', state: 'building' | 'idle' | 'route', progress, route }`;
  `yards()` the shipyards and what each can build with prices in gold; `buildShip(yard, kind)` pays and starts
  it; building runs on clock time, also while away (a cog 4 minutes, a galleon 12); event `launched`.
  `sendTrader(ship, town)` puts an idle cog on a route to a friendly town: a `route` producer at the player's
  quay or pier whose rate grows with the town's standing; `recall(ship)`. Tapping a shipyard opens its small
  menu (Ships, in the manner of the trader's card); the hull grows on the slip plank by plank and is launched
  down it; the cog is seen sailing her route and is marked on the map.
- **A second town by Flag** (Rules): the Flag special piece, planted on lit land more than 40 columns from
  any flag, founds a town: people and happiness are counted per town (the HUD shows the empire's), workers
  staff only their own town's producers, boats land settlers at the town with empty homes. The landing is the
  first town.
- **Time away** grows from 2 hours to 8 with a town hall and warehouses (Rules: say which recognised
  buildings count).
- **Chapter 5's goal**: 80 people, happiness 60, a shipyard, a ship launched (four parts). Then chapter 6's
  line appears and nothing else of chapter 6 exists yet. Pacing: chapter 5 takes 40–70 minutes of play over
  two or three sittings; never stuck; time away must be worth coming back for.
- **Not in this stage**: the mini-games (waiting on Derek); warships and soldiers (Stage 5).

**From Derek's play, 2026-12-09 22:54 (binds Voyage and Look from now on):**
- *The boat is WASD.* W forward, S slow and back, A and D steer; no sail trim; arrows too; full speed 2.6
  columns a second; the wind is only a look.
- *Exploring carves the mist for good.* Everything within 16 columns of the boat's path is explored and stays
  so. Three states, drawn so each is unmistakable: yours (full colour, the sharp build border), explored (a
  thin veil: sea and land in their own colours, paler; not buildable), unexplored (the full mist).
- *Bubbles* are half their Round A size (a plain one about 36 px at the landing's zoom).

# Stage 5a — Chapter 6, first half: Across the water, and the Red Sails

Trunk `lights/main`. Owners: branch `lights/5-<owner>`, worktree `wt-lights-5-<owner>`. The Rules owner starts
first. Design sections 10, 11 and 12 stand; this half builds bridges, an ally, soldiers and warships, and the
first of the three nations end to end. Gate 5a: the player is attacked by the Red Sails, beats them off, sails
a small fleet to their fort, wins a sea fight at the flagship's helm, lands, and relights the fort's beacon:
their part of the world clears. Every owner leaves prepared scenes.

Derek's standing notes bind this stage: fights are hands-on and at the helm the mouse looks and clicks act
(a click on the water fires the guns that bear: the seam `onHelmClick`); the worst an enemy does is burn the
town, nothing rebuilds by itself, Mend costs blocks or gold; a nation attacks only while the game is being
played; powers are bought with gold; steady income is silent; everything small, cosy and in the game's own
hand, even war (no gore: struck ships founder and their crews swim; beaten soldiers run or sit down).

| Owner | Owns |
|---|---|
| Rules | `src/empire/lights/**`: bridges' price; an ally town; the barracks and squads; warships and their guns; the Red Sails (notice, assaults, the fort's strength, what winning and losing do); chapter 6's goal |
| Nations | `src/world/big/**` (the Red Sails' broken coast, palisade forts and harbour in the generator), new `src/life/lights/nations/**` (their look, their ships and crews, their fort alive) |
| Battle | new `src/life/lights/battle/**`, `src/empire/jobs/flagship.ts`: the fleet sailing with the flagship, the sea fight, the landing and the fight to the fort, the player's squads ashore |
| Interface | `src/ui/lights/**`: the barracks' menu, "Send the fleet" on a fort's card, ships' orders on the map, the fight's few signs, the result |

Where they meet:

- **Bridges** (Rules): Path, Plaza or Arch laid over water inside the player's light makes a bridge, free up
  to six squares in a span and gold beyond; a bridge carries the player's light's reach across as land does,
  so the near islands can be built on. People, carriers and raiders walk it.
- **An ally** (Rules; Towns' seam): a survivor town at standing 80 can be asked to join (its card: "Ask them
  to join", once a route has run for ten minutes of play): its light becomes the player's (the `Light.town`
  flag dropped), its buildings count as the player's, its people as a home town.
- **Barracks and squads** (Rules; Pieces' recipe pattern for the building: a long House beside a fenced
  yard, Empire only): `barracks()` and its menu; `train(barracks)` pays gold and takes eight people of that
  town for a squad after two minutes of clock time; squads drill in the yard, defend their town in a raid
  by themselves, and board ships (a cog carries one, a galleon three).
- **Warships** (Rules): a cog carries one gun, a galleon six a side; `fleet()` the ships told to sail "with
  the flagship"; `flagship` the one the player steers (any ship; the settlers' boat cannot fight).
- **The Red Sails** (Rules; Nations): they notice the player when the player's light or an explored swath
  comes within 40 columns of their waters; from then, while the game is being played and at most once in
  twenty minutes, an assault sets out: 3–5 longships, sized so the town's own guns and squads save about half
  and the player's hands the rest; their sails show on the map from the moment they leave. `assaultOver`
  takes the loss once. Their fort has a strength in ships and a garrison; a beaten assault weakens it for
  thirty minutes.
- **Going to them** (Battle; Interface): the fort's card on the map: "Send the fleet": the ships with the
  flagship gather off the player's pier and sail; the player takes the flagship's helm (WASD; drag looks; a
  click fires the broadside that bears on the point clicked, with a short reload; E boards a ship alongside
  that has struck). Their ships come out; the rest of the player's fleet fights beside the flagship by
  itself. Ships are sunk, set afire or strike. Then the landing: boats put the squads ashore, they fight to
  the fort under their banner (the player may fire the flagship's guns at the palisade from the water, or
  use powers); at the fort's beacon, "Relight": the Red Sails' whole part of the world clears as a great
  light of reach 60, their attacks stop for good, the fort and harbour are the player's, captive towns are
  freed (friendly at once). Losing: the survivors sail home; lost ships and squads are gone; nothing else.
- **Chapter 6's goal** (this half): a bridge built, a squad trained, the Red Sails beaten (three parts; the
  other two nations are Stage 5b).
