// The districts' walking graphs read as one, none of them copied (Platform 33). Owner: Logic (Perf).
//
// A big world's dressing used to carry one graph for the whole of it: 240,000 places and 418,000 links put together
// anew for every house (nav.ts makes a district's, ./districts.ts joinNavs joined them), a second copy of every link
// kept, and life sized its arrays by it. Nobody walks from one district to another: a way never leaves the graph it
// starts in. So life reads the districts' own graphs in place, and what is worked out of one (a router's ground, the
// doors by doorstep) is kept with it for as long as the district stays as it is.
//
// A place is named by one number: its district's number among the joined, and its own in that district's graph
// (PLACE_BITS). Links, connected parts and single-file stretches are numbered the same way. In a town of one district
// the numbers are the graph's own. They hold for these Walks only: the next ones may number them anew, and whoever
// keeps a place over an edit keeps its cell (`nodeAt`).

import { keyX, keyZ, SIZE_X, SIZE_Z, type CellKey } from '@/core/grid';
import { Places } from './layers';
import { dressingsOf } from './parts';
import { EMPTY_NAV, type DressingPlan, type NavDoor, type NavGraph, type NavLink, type NavNode, type NavSurface, type StructureId } from './plan';

/** Places a district may have: 262,144 (the biggest landmass has 27,000); districts: 4,096. */
export const PLACE_BITS = 18;
const OWN = (1 << PLACE_BITS) - 1;

/** What is said of a link but for its ends and doors, which its graph numbers its own way (Walks.far, doorAt). */
export type LinkFacts = Omit<NavLink, 'a' | 'b' | 'doorA' | 'doorB'>;

type Box = readonly [x0: number, z0: number, x1: number, z1: number];
const NOWHERE: Box = [0, 0, 0, 0];
const boxes = new WeakMap<NavGraph, Box>();
/** The columns a graph's places lie in, ends out. */
function boxOf(g: NavGraph): Box {
  let b = boxes.get(g);
  if (!b) {
    let x0 = SIZE_X, z0 = SIZE_Z, x1 = 0, z1 = 0;
    for (const n of g.nodes) {
      const x = keyX(n.cell), z = keyZ(n.cell);
      if (x < x0) x0 = x;
      if (x >= x1) x1 = x + 1;
      if (z < z0) z0 = z;
      if (z >= z1) z1 = z + 1;
    }
    boxes.set(g, (b = x1 > x0 ? [x0, z0, x1, z1] : NOWHERE));
  }
  return b;
}

const same = (a: Box, b: Box): boolean => a === b || (a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3]);
/** The last tiles made: they change only when the edge of a district's walkable ground does. */
let lastPlaces: Places | null = null;
function placesFor(graphs: readonly NavGraph[]): Places {
  const bs = graphs.map(boxOf), had = lastPlaces;
  if (had && had.boxes.length === bs.length && had.size === SIZE_X && had.boxes.every((b, i) => same(b, bs[i]!))) return had;
  return (lastPlaces = new Places(bs));
}

const doorsMoved = new WeakMap<NavGraph, { base: number; doors: readonly NavDoor[] }>();
/** A graph's doors with their places as numbered here: the same objects for as long as its number stays. */
function doorsAt(g: NavGraph, base: number): readonly NavDoor[] {
  if (base === 0) return g.doors;
  const had = doorsMoved.get(g);
  if (had && had.base === base) return had.doors;
  const doors = g.doors.map((d) => (d.node < 0 ? d : { ...d, node: base + d.node }));
  doorsMoved.set(g, { base, doors });
  return doors;
}

const NONE: readonly NavDoor[] = [];

export class Walks {
  private readonly places: Places | null;
  private all: readonly NavDoor[] | null = null;
  private readonly owned = new Map<StructureId, readonly NavDoor[]>();
  /** `graphs`: each district's, by its number. */
  constructor(readonly graphs: readonly NavGraph[]) {
    this.places = graphs.length > 1 ? placesFor(graphs) : null;
  }

  /** How many places there are. */
  get size(): number {
    let n = 0;
    for (const g of this.graphs) n += g.nodes.length;
    return n;
  }
  /** Whether a number names a place here. */
  has(node: number): boolean {
    return node >= 0 && (node & OWN) < (this.graphs[node >> PLACE_BITS]?.nodes.length ?? 0);
  }
  /** The place of that number, which must be one of these Walks'. */
  node(node: number): NavNode {
    return this.graphs[node >> PLACE_BITS]!.nodes[node & OWN]!;
  }
  /** The place at a cell. */
  readonly nodeAt: Pick<ReadonlyMap<CellKey, number>, 'get' | 'has'> = {
    get: (c) => this.placeAt(c),
    has: (c) => this.placeAt(c) !== undefined,
  };
  private placeAt(c: CellKey): number | undefined {
    if (!this.places) return this.graphs[0]?.nodeAt.get(c);
    if (c < 0) return undefined;
    const near = this.places.of(c);
    for (let i = 0; i < near.length; i++) {
      const own = this.graphs[near[i]!]!.nodeAt.get(c);
      if (own !== undefined) return (near[i]! << PLACE_BITS) | own;
    }
    return undefined;
  }
  /** The connected part a place is in: two places have a way between them exactly when these are equal (-1: no place). */
  part(node: number): number {
    return node < 0 ? -1 : (node & ~OWN) | this.graphs[node >> PLACE_BITS]!.part[node & OWN]!;
  }
  /** The columns a district's places lie in, ends out. */
  box(district: number): Box {
    return boxOf(this.graphs[district]!);
  }
  /** Every place, in order. */
  each(fn: (n: NavNode, node: number) => void): void {
    for (let d = 0; d < this.graphs.length; d++) {
      const nodes = this.graphs[d]!.nodes, base = d << PLACE_BITS;
      for (let i = 0; i < nodes.length; i++) fn(nodes[i]!, base | i);
    }
  }
  /** Every place of the districts reaching into some columns (ends in), in order. */
  eachNear(x0: number, x1: number, z0: number, z1: number, fn: (n: NavNode, node: number) => void): void {
    for (let d = 0; d < this.graphs.length; d++) {
      const nodes = this.graphs[d]!.nodes, base = d << PLACE_BITS;
      if (!nodes.length) continue;
      const [bx0, bz0, bx1, bz1] = this.box(d);
      if (bx1 < x0 || bx0 > x1 || bz1 < z0 || bz0 > z1) continue;
      for (let i = 0; i < nodes.length; i++) fn(nodes[i]!, base | i);
    }
  }
  /** Every place of a connected part, in order. */
  eachOf(part: number, fn: (n: NavNode, node: number) => void): void {
    if (part < 0) return;
    const g = this.graphs[part >> PLACE_BITS]!, base = part & ~OWN, own = part & OWN;
    for (let i = 0; i < g.nodes.length; i++) if (g.part[i] === own) fn(g.nodes[i]!, base | i);
  }

  /** How many links a place has: `linkAt(node, 0 …)` are their numbers. */
  linkCount(node: number): number {
    const g = this.graphs[node >> PLACE_BITS]!, i = node & OWN;
    return g.linkStart[i + 1]! - g.linkStart[i]!;
  }
  linkAt(node: number, k: number): number {
    const g = this.graphs[node >> PLACE_BITS]!;
    return (node & ~OWN) | g.linkOf[g.linkStart[node & OWN]! + k]!;
  }
  link(link: number): LinkFacts {
    return this.raw(link);
  }
  private raw(link: number): NavLink {
    return this.graphs[link >> PLACE_BITS]!.links[link & OWN]!;
  }
  /** The other end of a link from `node`. */
  far(link: number, node: number): number {
    const l = this.raw(link);
    return (link & ~OWN) | (l.a === (node & OWN) ? l.b : l.a);
  }
  /** Whether `node` is the lower end of a link over a step (NavLink.a). */
  lower(link: number, node: number): boolean {
    return this.raw(link).a === (node & OWN);
  }
  /** The door of an 'interior' link at its end `node`. */
  doorAt(link: number, node: number): NavDoor {
    const l = this.raw(link), d = link >> PLACE_BITS;
    return doorsAt(this.graphs[d]!, d << PLACE_BITS)[l.a === (node & OWN) ? l.doorA! : l.doorB!]!;
  }
  /** The single-file stretch a link lies in, or -1. */
  run(link: number): number {
    const own = this.graphs[link >> PLACE_BITS]!.runOf[link & OWN]!;
    return own < 0 ? -1 : (link & ~OWN) | own;
  }

  /** Every door. */
  get doors(): readonly NavDoor[] {
    if (!this.all) this.all = this.graphs.length === 1 ? this.graphs[0]!.doors : this.graphs.flatMap((g, d) => (g.doors.length > 0 ? doorsAt(g, d << PLACE_BITS) : NONE));
    return this.all;
  }
  /** A building's doors, in order. */
  doorsOf(structure: StructureId): readonly NavDoor[] {
    let got = this.owned.get(structure);
    if (!got) {
      got = NONE;
      for (let d = 0; d < this.graphs.length; d++) {
        const own = this.graphs[d]!.doorsOf.get(structure);
        if (!own) continue;
        const doors = doorsAt(this.graphs[d]!, d << PLACE_BITS);
        got = own.map((i) => doors[i]!);
        break;
      }
      this.owned.set(structure, got);
    }
    return got;
  }
  /** A building's doors that open onto a place, the main one first. */
  usable(structure: StructureId): NavDoor[] {
    return this.doorsOf(structure).filter((d) => d.node >= 0).sort((a, b) => Number(b.main) - Number(a.main));
  }
}

/** What is underfoot at a cell, where a person can stand there. */
export function surfaceAt(walks: Walks, cell: CellKey): NavSurface | undefined {
  const n = walks.nodeAt.get(cell);
  return n === undefined ? undefined : walks.node(n).surface;
}

const made = new WeakMap<DressingPlan, Walks>();
/** The walking graphs of a dressing's districts: the same Walks each time it is asked of the same dressing. */
export function walksOf(dressing: DressingPlan): Walks {
  let w = made.get(dressing);
  if (!w) made.set(dressing, (w = new Walks(dressingsOf(dressing).map((d) => d.nav ?? EMPTY_NAV))));
  return w;
}
