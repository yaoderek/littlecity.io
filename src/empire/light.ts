// Light and mist (lights design section 6). Owner: Light. Pure: no DOM, no three.js, no clock.
//
// Light is territory. A GREAT light (the landing's fire, a Lighthouse, a relit beacon, the Great
// Lighthouse) clears every column within its reach. A SMALL light (a building people live or work in)
// clears 5 columns round it, but only while it stands within 45 columns of a great light: a town spreads
// freely round each great light, and getting further takes another one. A column is CLEAR when a light
// reaches it (only clear land is built on), SEEN once the boat came within 14 or clear land within 8
// (its shape shows through the mist), and seen never goes back.
//
// Distances are Euclidean, in columns, from the light's point (a footprint's middle, so it may be a half
// column) to a column's own (x, z). The mask keeps, for every column, how many lights reach it, so adding
// or removing one light touches only its own disc (and, for a great light, the small lights it tethers).
// The clear set is always exactly the union of the discs of the lights that are on: it does not depend on
// the order lights came and went, so a lost light restored restores exactly the land it lit.

import { columnIndex, edgeCells, inColumnBounds, keyX, keyZ, NO_CELL, type CellKey } from '@/core/grid';
import { KINDS, isFloorKind } from '@/core/kinds';
import { isWhole, wholeCells } from '@/core/whole';
import type { Role } from '@/core/vocab';
import { phrase } from '@/core/phrase';
import type { Edit, EditResult, Terrain, World } from '@/core/world';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { ruinStage } from '@/world/damage';
import { baseOf } from '@/terrain/land';
import { SLOTS, slotBox } from '@/world/big/chart';
import { cellsOfKind, keptWhile, laidCells, ruinedCells } from '@/world/standing';
import { keptBy, shapeParts } from '@/resolve/parts';

/** How far a small light reaches. */
export const SMALL_REACH = 5;
/** A small light shines only within this many columns of a great light. */
export const TETHER = 45;
/** A placed Lighthouse's reach. */
export const LIGHTHOUSE_REACH = 22;
/** A relit old beacon's reach. */
export const BEACON_REACH = 16;
/**
 * The landing's fire (the design gives no number): the clearing by the cove where the boat ran aground,
 * room for about ten houses and no more, so the rest of the home landmass (about 65 across) is misted
 * and every house opens more of it. The world is shaped for it (SHAPED_FOR in
 * src/world/big/empire-world.ts; its test holds the two equal).
 */
export const FIRE_REACH = 10;
/** The Great Lighthouse lights everything within 60% of the map. */
export const greatLighthouseReach = (size: number): number => 0.6 * size;
/**
 * Towns (Stage 3): a survivor town's own light, round its middle (design 10: "each in a small clearing of its own
 * light"). Its town is built within it (src/world/big/towns.ts holds the two equal).
 */
export const TOWN_REACH = 12;
/**
 * Stage 5a (Pieces): a bridge square's own light. Every square of a bridge (an Arch, or Path or Plaza, over
 * water) is a small light of this reach, tethered as a house's is: a span lights its own way across, the next
 * square can always be laid, and it lights a little of the far shore (the first house there lights more).
 */
export const BRIDGE_REACH = 3;
/** The boat sees this far. */
export const BOAT_SIGHT = 14;
/** Clear land lets the player see this far into the mist. */
export const LAND_SIGHT = 8;

export interface Light {
  x: number;
  z: number;
  great: boolean;
  reach: number;
  /** Unique and stable across edits ('s:<structure>' for a building, 'lh:<structure>' for a Lighthouse). */
  id: string;
  /**
   * A great light that is out (a burnt Lighthouse): it lights nothing and tethers nothing, but its own
   * column may be mended through the mist (`mendable`), or nobody could ever relight it.
   */
  asleep?: boolean;
  /**
   * Towns (Stage 3): a survivor town's own light (the town's id). It clears the mist over that town, but it is
   * theirs, not the player's: it tethers none of the player's small lights, nothing may be built under it
   * ("This is their town."), and nothing of the player's counts there. Stage 5's ally: the light without this
   * flag is the player's (an ally's light joins the player's by dropping it).
   */
  town?: string;
}

export interface LightMask {
  /** The map's size in columns (the mask is size × size). */
  readonly size: number;
  /** A light reaches this column: it may be built on. */
  clear(x: number, z: number): boolean;
  /** Seen once (by the boat, or within 8 of clear land): its shape shows through the mist. */
  seen(x: number, z: number): boolean;
  /** A sleeping great light stands here: it may be repaired though the mist is on it. */
  mendable(x: number, z: number): boolean;
  /**
   * Towns (Stage 3): a survivor town's own light reaches this column: it is theirs (never built on, never the
   * player's). Absent: no towns.
   */
  theirs?(x: number, z: number): boolean;
  /** Changes whenever either answer may have: the view redraws the mist only then. */
  readonly version: number;
  /** Row-major bytes for the view to upload: 0 unknown, 1 seen, 2 clear, 3 seen in an area discovered (Sea 49); size × size. */
  readonly bytes: Uint8Array;
}

const UNKNOWN = 0;
const SEEN = 1;
const CLEAR = 2;
/** (Sea 49) Seen, and in an area she has discovered: no haze lies over it. Kept in the seen array as 2. */
const KNOWN = 3;
const KNOWN_SEEN = 2;
/** What a column no light reaches shows, by what is kept of it. */
const under = (seen: number): number => (seen === KNOWN_SEEN ? KNOWN : seen ? SEEN : UNKNOWN);

const same = (a: Light, b: Light): boolean => a.x === b.x && a.z === b.z && a.great === b.great && a.reach === b.reach && !!a.asleep === !!b.asleep && a.town === b.town;
const within = (a: Light, b: Light, d: number): boolean => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 <= d * d;

/** Calls `fn(index)` for every column of a size × size map within `r` of (x, z). */
function eachInDisc(size: number, x: number, z: number, r: number, fn: (i: number) => void): void {
  if (!(r >= 0)) return;
  const z0 = Math.max(0, Math.ceil(z - r));
  const z1 = Math.min(size - 1, Math.floor(z + r));
  for (let cz = z0; cz <= z1; cz++) {
    const w = Math.sqrt(r * r - (cz - z) * (cz - z));
    const x0 = Math.max(0, Math.ceil(x - w));
    const x1 = Math.min(size - 1, Math.floor(x + w));
    const row = cz * size;
    for (let cx = x0; cx <= x1; cx++) fn(row + cx);
  }
}

/**
 * Marks seen every column within `radius` of (x, z) (the boat: BOAT_SIGHT). Any non-zero byte counts as
 * seen and is left alone, so this may be run on a mask's `bytes` too. Returns how many became seen.
 */
export function seeFrom(seen: Uint8Array, size: number, x: number, z: number, radius: number): number {
  let n = 0;
  eachInDisc(size, x, z, radius, (i) => {
    if (seen[i] === UNKNOWN) {
      seen[i] = SEEN;
      n++;
    }
  });
  return n;
}

/** Calls `fn(x, z)` for every clear column with a side neighbour that is not clear (or the map's edge). */
function eachEdgeColumn(size: number, isClear: (x: number, z: number) => boolean, fn: (x: number, z: number) => void): void {
  for (let z = 0; z < size; z++)
    for (let x = 0; x < size; x++) {
      if (!isClear(x, z)) continue;
      if (x > 0 && z > 0 && x < size - 1 && z < size - 1 && isClear(x - 1, z) && isClear(x + 1, z) && isClear(x, z - 1) && isClear(x, z + 1)) continue;
      fn(x, z);
    }
}

/**
 * Marks seen everything within LAND_SIGHT of clear land (and the clear land itself). The nearest clear
 * column to any column is on the clear land's edge, so only edge columns are looked round. Returns how
 * many became seen.
 */
export function seeNear(seen: Uint8Array, mask: LightMask): number {
  let n = 0;
  eachEdgeColumn(
    mask.size,
    (x, z) => mask.clear(x, z),
    (x, z) => (n += seeFrom(seen, mask.size, x, z, LAND_SIGHT)),
  );
  for (let i = 0; i < mask.size * mask.size; i++)
    if (seen[i] === UNKNOWN && mask.bytes[i] === CLEAR) {
      seen[i] = SEEN;
      n++;
    }
  return n;
}

/** The clear and seen masks of one world, kept up to date as its lights change. */
export class LightField implements LightMask {
  readonly size: number;
  readonly bytes: Uint8Array;
  /** The caller's seen array (1 seen, 2 in an area discovered), written in place: it is what is saved. */
  private readonly seenAt: Uint8Array;
  /** How many lights that are on reach each column. */
  private readonly count: Uint16Array;
  /** Towns (Stage 3): how many survivor towns' lights reach each column (also in `count`). */
  private readonly foreign: Uint16Array;
  private readonly greats = new Map<string, Light>();
  /** Small lights, and whether each is on (tethered to a great light that is awake). */
  private readonly smalls = new Map<string, { light: Light; on: boolean }>();
  /** Column index → how many sleeping great lights stand there. */
  private readonly embers = new Map<number, number>();
  /** (World 24) Columns lit though no lamp reaches them (./wash.ts): 2 lit, 1 near enough to be seen. Null: none yet. */
  private washed: Uint8Array | null = null;
  /** `bytes` with the wash over it. */
  private drawn: Uint8Array | null = null;
  private v = 1;
  private changed = false;

  constructor(size: number, seen: Uint8Array) {
    if (seen.length !== size * size) throw new Error(`a ${size} map's seen mask has ${size * size} columns, not ${seen.length}`);
    this.size = size;
    this.seenAt = seen;
    this.count = new Uint16Array(size * size);
    this.foreign = new Uint16Array(size * size);
    this.bytes = new Uint8Array(size * size);
    for (let i = 0; i < seen.length; i++) this.bytes[i] = under(seen[i]!);
  }

  get version(): number {
    return this.v;
  }

  /** (World 24) What the view draws: `bytes`, and the wash. The rules, the foes and the saved mask read `bytes`. */
  get shown(): Uint8Array {
    return this.drawn ?? this.bytes;
  }
  /** (World 24) Lit by the wash: she may build there. */
  inWash(x: number, z: number): boolean {
    const i = this.index(x, z);
    return i >= 0 && this.washed?.[i] === 2;
  }
  /** (World 24) Lights these columns for good (./wash.ts), and shows what lies within LAND_SIGHT of them. True if any was not yet. */
  wash(columns: readonly number[]): boolean {
    if (!columns.length) return false;
    const { size } = this, w = (this.washed ??= new Uint8Array(size * size));
    this.drawn ??= this.bytes.slice();
    const fresh = columns.filter((i) => w[i] !== 2);
    if (!fresh.length) return false;
    for (const i of fresh) w[i] = 2;
    for (const i of fresh) {
      const x = i % size, z = (i - x) / size;
      this.put(i, this.bytes[i]!);
      if (x > 0 && z > 0 && x < size - 1 && z < size - 1 && w[i - 1] === 2 && w[i + 1] === 2 && w[i - size] === 2 && w[i + size] === 2) continue;
      eachInDisc(size, x, z, LAND_SIGHT, (j) => {
        if (w[j] !== 0) return;
        w[j] = 1;
        this.put(j, this.bytes[j]!);
      });
    }
    this.v++;
    return true;
  }
  /** Every write of `bytes`: the wash lies over it. */
  private put(i: number, b: number): void {
    this.bytes[i] = b;
    if (this.drawn) this.drawn[i] = this.washed![i] === 2 ? CLEAR : b === UNKNOWN && this.washed![i] === 1 ? SEEN : b;
  }

  private index(x: number, z: number): number {
    return x >= 0 && z >= 0 && x < this.size && z < this.size && Number.isInteger(x) && Number.isInteger(z) ? x + z * this.size : -1;
  }
  clear(x: number, z: number): boolean {
    const i = this.index(x, z);
    return i >= 0 && this.count[i]! > 0;
  }
  seen(x: number, z: number): boolean {
    const i = this.index(x, z);
    return i >= 0 && this.seenAt[i] !== 0;
  }
  /** How many lights that are on reach this column (Voyage, Stage 2: a column only the boat's lamp reaches). */
  lightsAt(x: number, z: number): number {
    const i = this.index(x, z);
    return i >= 0 ? this.count[i]! : 0;
  }
  /** Towns (Stage 3): a survivor town's light reaches this column (it is theirs). */
  theirs(x: number, z: number): boolean {
    const i = this.index(x, z);
    return i >= 0 && this.foreign[i]! > 0;
  }
  /** Towns (Stage 3): how many of the player's own lights reach this column (a town's light left out). */
  ownLightsAt(x: number, z: number): number {
    const i = this.index(x, z);
    return i >= 0 ? this.count[i]! - this.foreign[i]! : 0;
  }
  mendable(x: number, z: number): boolean {
    const i = this.index(x, z);
    return i >= 0 && this.embers.has(i);
  }
  /**
   * (Platform 33) Whether a light of the player's that is on reaches any column of the box (x0 to x1, z0 to z1, the last
   * not in it): asked of the lights, not of the columns. `but`: the id of one left out (the boat's).
   */
  reaches(x0: number, z0: number, x1: number, z1: number, but = ''): boolean {
    const near = (l: Light): boolean => {
      if (l.id === but || l.town !== undefined) return false;
      const dx = l.x - Math.max(x0, Math.min(x1 - 1, l.x)), dz = l.z - Math.max(z0, Math.min(z1 - 1, l.z));
      return dx * dx + dz * dz <= l.reach * l.reach;
    };
    for (const g of this.greats.values()) if (!g.asleep && near(g)) return true;
    for (const s of this.smalls.values()) if (s.on && near(s.light)) return true;
    return false;
  }

  private markSeen(i: number): void {
    if (this.seenAt[i] !== 0) return;
    this.seenAt[i] = SEEN;
    if (this.bytes[i] === UNKNOWN) this.put(i, SEEN);
    this.changed = true;
  }

  /** Adds (+1) or takes away (−1) one light's disc; on adding, sees round it. */
  private stamp(l: Light, delta: 1 | -1, see: boolean): void {
    const { size, count, foreign } = this;
    const theirs = l.town !== undefined;
    eachInDisc(size, l.x, l.z, l.reach, (i) => {
      if (theirs) foreign[i] += delta;
      if (delta > 0) {
        if (count[i]++ === 0) {
          this.put(i, CLEAR);
          this.changed = true;
        }
      } else if (--count[i] === 0) {
        // Clear land was always seen: it goes back to mist, its shape still showing.
        this.put(i, this.seenAt[i] === KNOWN_SEEN ? KNOWN : SEEN);
        this.changed = true;
      }
    });
    if (delta > 0 && see) this.seeRoundDisc(l);
  }

  /** Sees within LAND_SIGHT of one light's disc: round its edge columns, and the disc itself. */
  private seeRoundDisc(l: Light): void {
    const { size } = this;
    const r2 = l.reach * l.reach;
    const inDisc = (x: number, z: number): boolean => (x - l.x) ** 2 + (z - l.z) ** 2 <= r2;
    eachInDisc(size, l.x, l.z, l.reach, (i) => {
      this.markSeen(i);
      const x = i % size;
      const z = (i - x) / size;
      if (inDisc(x - 1, z) && inDisc(x + 1, z) && inDisc(x, z - 1) && inDisc(x, z + 1)) return;
      eachInDisc(size, x, z, LAND_SIGHT, (j) => this.markSeen(j));
    });
  }

  private tethered(s: Light, without?: Light): boolean {
    for (const g of this.greats.values()) if (g !== without && !g.asleep && g.town === undefined && within(s, g, TETHER)) return true;
    return false;
  }

  private add(l: Light, see: boolean): void {
    if (l.great) {
      this.greats.set(l.id, l);
      if (l.asleep) {
        const i = this.index(Math.round(l.x), Math.round(l.z));
        if (i >= 0) this.embers.set(i, (this.embers.get(i) ?? 0) + 1);
        this.changed = true;
        return;
      }
      this.stamp(l, 1, see);
      // (A survivor town's light is theirs: it tethers none of the player's small lights.)
      if (l.town === undefined)
        for (const s of this.smalls.values())
        if (!s.on && within(s.light, l, TETHER)) {
          s.on = true;
          this.stamp(s.light, 1, see);
        }
    } else {
      const on = this.tethered(l);
      this.smalls.set(l.id, { light: l, on });
      if (on) this.stamp(l, 1, see);
    }
  }

  private remove(l: Light): void {
    if (l.great) {
      this.greats.delete(l.id);
      if (l.asleep) {
        const i = this.index(Math.round(l.x), Math.round(l.z));
        const n = this.embers.get(i) ?? 0;
        if (n <= 1) this.embers.delete(i);
        else this.embers.set(i, n - 1);
        this.changed = true;
        return;
      }
      this.stamp(l, -1, false);
      if (l.town === undefined)
        for (const s of this.smalls.values())
        if (s.on && within(s.light, l, TETHER) && !this.tethered(s.light)) {
          s.on = false;
          this.stamp(s.light, -1, false);
        }
    } else {
      const s = this.smalls.get(l.id);
      this.smalls.delete(l.id);
      if (s?.on) this.stamp(l, -1, false);
    }
  }

  private held(id: string): Light | undefined {
    return this.greats.get(id) ?? this.smalls.get(id)?.light;
  }

  /**
   * Makes the lights these: those gone are taken away, those new are added, those moved or changed are
   * both. Only the discs of the lights that changed are touched. True if any answer changed.
   */
  setLights(lights: readonly Light[]): boolean {
    this.changed = false;
    const next = new Map<string, Light>();
    for (const l of lights) next.set(l.id, l);
    const gone: Light[] = [];
    for (const l of this.greats.values()) if (!next.has(l.id) || !same(l, next.get(l.id)!)) gone.push(l);
    for (const s of this.smalls.values()) if (!next.has(s.light.id) || !same(s.light, next.get(s.light.id)!)) gone.push(s.light);
    for (const l of gone) this.remove(l);
    for (const l of next.values()) if (!this.held(l.id)) this.add(l, true);
    if (this.changed) this.v++;
    return this.changed;
  }

  /** Everything from scratch (on load): lights stamped, then everything within sight of clear land seen. */
  rebuild(lights: readonly Light[]): void {
    this.greats.clear();
    this.smalls.clear();
    this.embers.clear();
    this.count.fill(0);
    this.foreign.fill(0);
    for (let i = 0; i < this.bytes.length; i++) this.put(i, under(this.seenAt[i]!));
    for (const l of lights) if (l.great) this.add(l, false);
    for (const l of lights) if (!l.great) this.add(l, false);
    // Seeing round the whole clear land at once: its edge is shorter than every disc's edge together.
    const { size, count } = this;
    eachEdgeColumn(
      size,
      (x, z) => count[x + z * size]! > 0,
      (x, z) => eachInDisc(size, x, z, LAND_SIGHT, (j) => this.markSeen(j)),
    );
    for (let i = 0; i < count.length; i++) if (count[i]! > 0) this.markSeen(i);
    this.v++;
  }

  /** (Sea 49) These columns (from `a` to `b` of the list) lie in an area discovered: seen for good, and clear of haze. True if any was not yet. */
  open(columns: ArrayLike<number>, a = 0, b = columns.length): boolean {
    this.changed = false;
    for (let k = a; k < b; k++) {
      const i = columns[k]!;
      if (this.seenAt[i] === KNOWN_SEEN) continue;
      this.seenAt[i] = KNOWN_SEEN;
      if (this.bytes[i] !== CLEAR) this.put(i, KNOWN);
      this.changed = true;
    }
    if (this.changed) this.v++;
    return this.changed;
  }

  /** The boat (or anything that only looks) at (x, z): marks seen within `radius`. True if any became seen. */
  look(x: number, z: number, radius = BOAT_SIGHT): boolean {
    this.changed = false;
    eachInDisc(this.size, x, z, radius, (i) => this.markSeen(i));
    if (this.changed) this.v++;
    return this.changed;
  }
}

// ─────────────────────────────────────────────────────── a town's lights ──

/** Marble laid as something nobody lives or works in: steps, a quay's wall, a statue's plinth, a terrace. */
const NOT_A_BUILDING: ReadonlySet<Role> = new Set<Role>(['grand-steps', 'quay-wall', 'plinth', 'terrace']);

/**
 * The lights of a town: the great lights given (the landing's fire, relit beacons, the Great Lighthouse:
 * the engine knows where those are), then one light per structure people live or work in, at its
 * footprint's middle. A Lighthouse is a great light (reach 22); a house, tower, windmill or marble
 * building is a small light (reach 5). A structure with a block half-destroyed or worse gives no light,
 * except that a burnt Lighthouse stays as a sleeping great light (it lights nothing; it can be mended).
 */
/** (Slice 01c) Inside a wonder's slot on the chart (src/world/big/chart.ts): the world's, never the player's. */
const WONDER_BOXES = SLOTS.map(slotBox);
function inWonder(x: number, z: number): boolean {
  return WONDER_BOXES.some(([x0, z0, x1, z1]) => x >= x0 && x < x1 && z >= z0 && z < z1);
}

/** (Platform 33) A district's buildings that would light, and where: found once for as long as the district is the same. */
const buildingsOf = keptBy((part: ShapePlan) => {
  const out: { id: StructureId; x: number; z: number; lighthouse: boolean; light: Light }[] = [];
  for (const s of part.structures.values()) {
    if (isFloorKind(s.kind) || !KINDS[s.kind].building) continue;
    const role = part.roles.get(s.id)?.role;
    const lighthouse = s.kind === 'lighthouse' || role === 'lighthouse';
    if (s.kind === 'marble' && role !== undefined && NOT_A_BUILDING.has(role)) continue;
    // The footprint: its distinct columns; the light stands at their middle.
    const cols = new Set<number>();
    let sx = 0, sz = 0;
    for (const c of s.cells) {
      const x = keyX(c), z = keyZ(c), k = x | (z << 11); // (World 06: the chart is 1024 a side)
      if (cols.has(k)) continue;
      cols.add(k);
      sx += x;
      sz += z;
    }
    if (cols.size === 0) continue;
    const x = sx / cols.size, z = sz / cols.size;
    // (Slice 01c) A wonder's pieces light nothing: it stands dark until its own light is lit (with E, for gold).
    if (inWonder(x, z)) continue;
    // (Its light too, the same one from edit to edit: a thousand were made at each, and at every column she sailed.)
    out.push({ id: s.id, x, z, lighthouse, light: lighthouse ? { id: `lh:${s.id}`, x, z, great: true, reach: LIGHTHOUSE_REACH } : { id: `s:${s.id}`, x, z, great: false, reach: SMALL_REACH } });
  }
  return out;
});

/** A town as its light sees it: its middle, and (World 21) the rounds of its islands. */
export interface LitTown {
  x: number;
  z: number;
  isles?: readonly { x: number; z: number; r: number }[];
}
export function lightsOf(world: World, shape: ShapePlan, great: readonly Light[], towns: readonly LitTown[] = []): Light[] {
  const out: Light[] = [...great];
  // Towns (Stage 3): a survivor town's buildings are theirs: they light nothing of the player's (its own light
  // is the town's, given in `great`).
  const theirs = (x: number, z: number): boolean => towns.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 <= (TOWN_REACH + 0.5) ** 2 || !!t.isles?.some((l) => (l.x - x) ** 2 + (l.z - z) ** 2 <= (l.r + 0.5) ** 2));
  const ruined = new Set<StructureId>();
  for (const cell of ruinedCells(world)) {
    if (ruinStage(world.blocks.get(cell)!.ruin) < 2) continue;
    const s = shape.structureAt.get(cell);
    if (s !== undefined) ruined.add(s);
  }
  for (const part of shapeParts(shape))
    for (const { id, x, z, lighthouse, light } of buildingsOf(part)) {
      if (towns.length && theirs(x, z)) continue;
      if (!ruined.has(id)) out.push(light);
      else if (lighthouse) out.push({ ...light, asleep: true });
    }
  for (const [x, z] of bridgeColumns(world, shape)) if (!(towns.length && theirs(x, z))) out.push({ id: `br:${x},${z}`, x, z, great: false, reach: BRIDGE_REACH });
  return out;
}

/**
 * Stage 5a (Pieces): the columns of the town's bridges, as the rules count them (src/empire/lights/empire.ts,
 * `setWater`): an Arch standing over water (the base game's bridge, R-A01), or Path or Plaza laid over water (on
 * an arch's deck or a pier), on a column whose ground is the sea (the terrain as the plans have it, so land
 * raised or lowered counts as it now is). An arch half-destroyed or worse carries nothing. Ascending x | z << 10.
 */
export function bridgeColumns(world: World, shape: ShapePlan): readonly [number, number][] {
  const t = shape.terrain;
  if (!t) return [];
  const base = baseOf(t);
  let over = bridgesOver.get(base);
  if (!over) {
    const o: BridgesOver = { t, ask: keptWhile((w): readonly [number, number][] => bridgesIn(w, o.t), (w, c) => w.blocks.get(c)?.kind === 'arch' || isLaid(w.floors.get(c)), true) };
    bridgesOver.set(base, (over = o));
  }
  over.t = t;
  return over.ask(world);
}
/** (Platform 33) By the chart they stand on: kept along the edits that touch no Arch, Path or Plaza and make or fill no water. */
interface BridgesOver {
  t: Terrain;
  ask: (w: World) => readonly [number, number][];
}
const bridgesOver = new WeakMap<Terrain, BridgesOver>();
const isLaid = (f: string | undefined): boolean => f === 'path' || f === 'plaza';
function bridgesIn(world: World, t: Terrain): readonly [number, number][] {
  const water = (x: number, z: number): boolean => inColumnBounds(x, z) && t.height[columnIndex(x, z)] === 0;
  const cols = new Map<number, [number, number]>();
  for (const c of cellsOfKind(world, 'arch')) {
    const b = world.blocks.get(c)!;
    if (b.ruin && ruinStage(b.ruin) >= 2) continue;
    const x = keyX(c), z = keyZ(c);
    if (water(x, z)) cols.set(x | (z << 10), [x, z]);
  }
  for (const c of laidCells(world)) {
    const x = keyX(c), z = keyZ(c);
    if (water(x, z)) cols.set(x | (z << 10), [x, z]);
  }
  return [...cols.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]);
}

/**
 * The masks of a size × size world lit by these lights, from scratch. `seen` (size × size, 1 = seen) is
 * the world's own record and is written in place as more is seen: keep it, save it, pass it back.
 * Afterwards call `setLights` on the result after every edit.
 */
export function maskOf(size: number, lights: readonly Light[], seen: Uint8Array): LightField {
  const f = new LightField(size, seen);
  f.rebuild(lights);
  return f;
}

// ─────────────────────────────────────────────────────── the gate on edits ──

/** What the player reads when they try to build over mist (the game's refusal ghost shows it). */
export const MIST_REFUSAL = phrase('Too dark. Put a house nearer.');

/** Towns (Stage 3): what the player reads when they try to build in a survivor town's clearing. */
export const THEIRS_REFUSAL = phrase('This is their town.');

const YES: EditResult = { ok: true };
const MISTY: EditResult = { ok: false, reason: MIST_REFUSAL };
const THEIRS: EditResult = { ok: false, reason: THEIRS_REFUSAL };

/** (Home 40) Where a building being turned stands, and where it will. */
const wholeAll = (e: Edit & { type: 'turnWhole' }): CellKey[] => [e.cell, ...(isWhole(e.kind) ? (wholeCells(e.kind, e.first, e.rot) ?? []) : [])];

/**
 * May the player make this edit, as far as light goes? Placing, erasing, every tool and shaping the land
 * need every column the edit touches clear (an edge piece: both its columns). Mending also may be done on
 * a sleeping great light's own column (how a burnt Lighthouse is relit). The town's own damage (setRuin)
 * is never the player's and always goes. Asked after the game's own `canApply` rules say yes.
 */
export function mayBuild(mask: LightMask, edit: Edit): EditResult {
  const at = (c: CellKey): boolean => c === NO_CELL || mask.clear(keyX(c), keyZ(c));
  // Towns (Stage 3): nothing of the player's in a survivor town's clearing, misted or not.
  if (mask.theirs && edit.type !== 'setRuin') {
    const of = (c: CellKey): boolean => c !== NO_CELL && mask.theirs!(keyX(c), keyZ(c));
    switch (edit.type) {
      case 'placeEdge':
      case 'eraseEdge':
        if (edgeCells(edit.edge).some(of)) return THEIRS;
        break;
      case 'land': {
        const n = mask.size;
        for (const i of [...edit.up, ...edit.down]) if (mask.theirs(i % n, Math.floor(i / n))) return THEIRS;
        break;
      }
      case 'turnWhole':
        if (wholeAll(edit).some(of)) return THEIRS;
        break;
      default:
        if ('cell' in edit && of(edit.cell)) return THEIRS;
    }
  }
  switch (edit.type) {
    case 'setRuin':
      return YES;
    case 'repair':
      return at(edit.cell) || mask.mendable(keyX(edit.cell), keyZ(edit.cell)) ? YES : MISTY;
    case 'placeBlock':
    case 'placeFloor':
    case 'eraseBlock':
    case 'eraseFloor':
    case 'setKind':
    case 'setRot':
    case 'turn':
    case 'paint':
      return at(edit.cell) ? YES : MISTY;
    case 'turnWhole':
      return wholeAll(edit).every(at) ? YES : MISTY;
    case 'placeEdge':
    case 'eraseEdge':
      return edgeCells(edit.edge).every(at) ? YES : MISTY;
    case 'land': {
      const n = mask.size;
      for (const i of [...edit.up, ...edit.down]) if (!mask.clear(i % n, Math.floor(i / n))) return MISTY;
      return YES;
    }
    default:
      return YES;
  }
}

/** Towns (Stage 3): a survivor town's own light (theirs: see `Light.town`). */
export function townLight(t: { id: string; x: number; z: number }): Light {
  return { id: `town:${t.id}`, x: t.x, z: t.z, great: true, reach: TOWN_REACH, town: t.id };
}

/** (World 21) Its own light and its islands', every one theirs. */
export function townLights(t: LitTown & { id: string }): Light[] {
  return [townLight(t), ...(t.isles ?? []).map((l, i) => ({ id: `town:${t.id}:${i}`, x: l.x, z: l.z, great: true, reach: l.r, town: t.id }))];
}

/**
 * Stage 5a (Pieces): a survivor town's light once the town has joined the player (the rules' `joined`): the same
 * light, its `town` flag dropped, so its clearing is the player's land and it tethers the player's small lights.
 */
export function allyLight(l: Light, joined: boolean): Light {
  if (!joined || l.town === undefined) return l;
  const { town: _town, ...rest } = l;
  return rest;
}
