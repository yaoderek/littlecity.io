// Producers (design 7.2): which of the town's real buildings make gold, read from its shape and dressing
// plans by a pure function. Owner: Rules. Copied in part from the first build's appraisal
// (src/empire/appraise.ts, retired), not imported.
//
// Which real thing each producer is:
//
//   Stall          a stall structure (any of R-S01's: market, fish or flower stall)
//   Shop, Inn      roles 'shop', 'inn'
//   Windmill       a windmill structure
//   Wheat field    role 'wheat-field'
//   Fisher's pier  a dock with a 'fishing-spot' socket (where L23 puts a fisher)
//   Orchard        the orchards fact (trees on a grid of two, U18)
//   Bakery         a shop that bakes: tagged shop:bakery, given a baker (L23), or the bread chain's bakery
//                  (L51's `bread|bakery` post); (Slice 04e) or a Mill house (R-H03: a house right beside a
//                  windmill): the miller's house bakes. The bakery she builds herself, plainly: "Build a bakery:
//                  a House right beside the windmill" (src/life/lights/home/bread/).
//   Paddock        the land-use fact's paddock (U02: grass fenced in, with grazers)
//   Herb garden    role 'herb-garden'
//   Hives          a beehive (D18, U18), one producer each
//   Quay           each berth a big ship calls at (L38, L39, L40's 'ship-call' actors), three at most
//   Sawpit, quarry, brickworks, factory  the roles of those names (Stage 4, Home 18: recognised in an Empire only)
//   Smithy …       roles 'smithy', 'watermill', 'barn', 'greenhouse', 'bandstand', 'theatre', 'port'
//
// A producer stands on clear land and is sound, or it is not a producer now (a ruin earns nothing; land
// under mist sleeps). Its key is `kind@anchor`, the anchor its smallest cell.

import { above, columnIndex, DIR4_NAMES, inColumnBounds, key, keyX, keyZ, neighbor, NO_CELL, type CellKey, type Dir4 } from '@/core/grid';
import type { DressingPlan, ShapePlan, Structure, StructureId } from '@/resolve/plan';
import { walksOf } from '@/resolve/walks';
import { dressingParts, keptBy, shapeParts, structuresOf } from '@/resolve/parts';
import { ruinedStructures } from '@/resolve/ruins';
import { housedPeople } from '@/rules/life/people.lib';
import { landUse } from '@/rules/urban/land-use.fact';
import { orchards } from '@/rules/urban/orchards.fact';
import type { LightMask } from '../../light';
import type { ProducerKind } from '../../lights-api';
import { groundAt, yardAt } from './ground';
import { isWork } from './works';
import { RATE } from '../tuning';

/** A producer as the town's plans show it. */
export interface Found {
  key: string;
  kind: ProducerKind;
  anchor: CellKey;
  at: CellKey;
  /** Its own rate, gold per second (a Stall's only once the town makes something to sell: ./rules.ts plainRates). */
  base: number;
  /** Its oldest piece's placing order: the oldest building is staffed first. */
  age: number;
  cells: readonly CellKey[];
  structure: StructureId | null;
  /** (Home 18) A block works on its best ground (./ground.ts). */
  good?: boolean;
}

const BY_ROLE: Partial<Record<string, ProducerKind>> = {
  shop: 'shop',
  inn: 'inn',
  smithy: 'smithy',
  watermill: 'watermill',
  barn: 'barn',
  greenhouse: 'greenhouse',
  bandstand: 'bandstand',
  theatre: 'theatre',
  port: 'port',
  'wheat-field': 'wheat-field',
  'herb-garden': 'herb-garden',
  // Stage 4: recognised by the Pieces owner (Empire only): blocks, not gold.
  sawpit: 'sawpit',
  quarry: 'quarry',
  brickworks: 'brickworks',
  factory: 'factory',
  // Home 38: the five that earn.
  fishmarket: 'fishmarket',
  countinghouse: 'countinghouse',
  glassworks: 'glassworks',
  exchange: 'exchange',
  mint: 'mint',
  rocketworks: 'rocketworks',
  charthouse: 'charthouse',
};

/** The big ships' call rules (not L38-F, the freighter: that is the container port's). */
const BERTH_RULES = new Set(['L38.galleon', 'L39.cog', 'L40.galley']);
/** Quay berths that earn, at most (the first build's number: a harbour is not a gold mine). */
const QUAY_BERTHS = 3;

/** (Platform 33) What a district's shape has that may make gold, read once and kept with it (@/resolve/parts). */
interface Makers {
  /** In the shape's order, with what each is by its shape alone; a shop may prove a bakery by the dressing. */
  list: readonly { s: Structure; kind: ProducerKind; yard?: CellKey }[];
}
const makersOf = keptBy((shape: ShapePlan): Makers => {
  const piers = new Set<StructureId>();
  const yards = new Map<StructureId, CellKey>();
  for (const s of shape.sockets) {
    if (s.structure === undefined) continue;
    if (s.type === 'fishing-spot') piers.add(s.structure);
    else if (s.type === 'work-yard' && !yards.has(s.structure)) yards.set(s.structure, s.cell);
  }
  const list: { s: Structure; kind: ProducerKind; yard?: CellKey }[] = [];
  shape.structures.forEach((s) => {
    if (s.cells.length === 0) return;
    const role = shape.roles.get(s.id)?.role as string | undefined;
    // The shops that bake: tagged shop:bakery; (Slice 04e) every Mill house. (Those the dressing shows: `bakersOf`.)
    const kind: ProducerKind | undefined =
      role === 'mill-house' || (role === 'shop' && shape.tags.get(s.id)?.has('shop:bakery' as never)) ? 'bakery'
      : s.kind === 'stall' ? 'stall'
      : s.kind === 'windmill' ? 'windmill'
      : s.kind === 'dock' && piers.has(s.id) ? 'pier'
      : role ? BY_ROLE[role]
      : undefined;
    if (kind) list.push({ s, kind, ...(isWork(kind) && yards.has(s.id) ? { yard: yards.get(s.id)! } : {}) });
  });
  return { list };
});

/** (Platform 33) What a district's dressing has that makes gold, or shows that a shop bakes, read once and kept with it. */
interface Dressed {
  /** Structures given a baker by L23, or holding the bread chain's bakery post: a bakery, if a shop. */
  bakers: readonly StructureId[];
  hives: readonly CellKey[];
  berths: readonly { x: number; z: number }[];
}
const dressedOf = keptBy((d: DressingPlan): Dressed => {
  const bakers: StructureId[] = [];
  for (const s of d.sockets) {
    if (s.structure === undefined || (s.type !== 'workplace' && s.type !== 'errand')) continue;
    const name = s.name ?? '';
    if (name.startsWith(s.type === 'workplace' ? 'baker|' : 'bread|bakery|')) bakers.push(s.structure);
  }
  const hives: CellKey[] = [];
  for (const p of d.props) if (p.type === 'beehive' && 'cell' in p.at) hives.push(p.at.cell);
  const berths: { x: number; z: number }[] = [];
  for (const a of d.actors) if (a.type === 'ship-call' && BERTH_RULES.has(a.rule)) berths.push(a.params as { x: number; z: number });
  return { bakers, hives, berths };
});

function minCell(cells: readonly CellKey[]): CellKey {
  let m = Infinity;
  for (const c of cells) if (c < m) m = c;
  return m;
}

/** Where a building's gold is drawn: outside its main door (the first door socket's node). */
function doorAt(dressing: DressingPlan | null, s: StructureId): CellKey | undefined {
  const nav = dressing ? walksOf(dressing) : null, door = nav?.usable(s)[0];
  return door && nav!.node(door.node).cell;
}

/**
 * A pier's head, where its gold rises and where a boat lies at it: the deck over its sea end. (Sea 16b) The sea end
 * is the end of its straight run whose other end touches land (R-D02: a pier leads away from the land), whichever
 * way round its cells are stored; a pier that is not a straight run, or touches land at both ends or neither,
 * keeps its last cell. `land`: dry land in that column. Read by src/empire/lights/sea/steps.ts too: one head.
 */
export function pierHead(cells: readonly CellKey[], land: (x: number, z: number) => boolean): CellKey {
  let c = cells[cells.length - 1]!;
  const alongX = cells.length > 1 && new Set(cells.map(keyZ)).size === 1;
  if (cells.length > 1 && (alongX || new Set(cells.map(keyX)).size === 1)) {
    const along = alongX ? keyX : keyZ;
    let lo = cells[0]!, hi = cells[0]!;
    for (const q of cells) {
      if (along(q) < along(lo)) lo = q;
      if (along(q) > along(hi)) hi = q;
    }
    // Beyond each end, one column on along the run.
    const past = (q: CellKey, step: number): boolean => land(keyX(q) + (alongX ? step : 0), keyZ(q) + (alongX ? 0 : step));
    const loLand = past(lo, -1), hiLand = past(hi, 1);
    if (loLand !== hiLand) c = loLand ? hi : lo;
  }
  const up = above(c);
  return up === NO_CELL ? c : up;
}

/** Dry land in a column of this shape's terrain (out of bounds: not land). */
const landOf = (shape: ShapePlan) => (x: number, z: number): boolean => inColumnBounds(x, z) && shape.terrain.height[columnIndex(x, z)]! > 0;

/** A stall's gold rises on its counter's customer side: the cell in front of it (R-S01's `front:` tag). */
function stallFront(shape: ShapePlan, s: Structure): CellKey | undefined {
  const tags = shape.tags.get(s.id);
  if (!tags) return undefined;
  for (let d = 0 as Dir4; d < 4; d = (d + 1) as Dir4) {
    if (!tags.has(`front:${DIR4_NAMES[d]}` as never)) continue;
    const n = neighbor(s.cells[0]!, d);
    return n === NO_CELL ? undefined : n;
  }
  return undefined;
}

/**
 * The oldest placing order among cells. Floors have none: (Home 06e) a field of floors is as old as the Windmill
 * beside it that makes it a wheat field (just before it, so the field is staffed before its mill); else its
 * anchor stands in, after every block.
 */
function ageOf(shape: ShapePlan, cells: readonly CellKey[]): number {
  let m = Infinity;
  for (const c of cells) {
    const b = shape.world.blocks.get(c);
    if (b && b.seq < m) m = b.seq;
  }
  if (m !== Infinity) return m;
  for (const c of cells)
    for (let d = 0 as Dir4; d < 4; d = (d + 1) as Dir4) {
      const n = neighbor(c, d);
      const b = n === NO_CELL ? undefined : shape.world.blocks.get(n);
      if (b && b.kind === 'windmill' && b.seq - 0.5 < m) m = b.seq - 0.5;
    }
  return m === Infinity ? 1e9 + minCell(cells) : m;
}

const lit = (mask: LightMask | null, c: CellKey): boolean => !mask || mask.clear(keyX(c), keyZ(c));

/**
 * Every producer of a town that stands sound on clear land. `dressing` may be null (between an edit and its dressing).
 * `only`: those whose cells it says yes to (the look's: the player's own), asked before anything more is worked out.
 */
export function findProducers(
  shape: ShapePlan,
  dressing: DressingPlan | null,
  mask: LightMask | null,
  ruined: ReadonlySet<StructureId> = ruinedStructures(shape),
  only?: (cells: readonly CellKey[]) => boolean,
): Found[] {
  const out: Found[] = [];
  const add = (kind: ProducerKind, cells: readonly CellKey[], at: (() => CellKey | undefined) | null, structure: StructureId | null): Found | null => {
    const anchor = minCell(cells);
    if (!lit(mask, anchor) || (only && !only(cells))) return null;
    const f: Found = { key: `${kind}@${anchor}`, kind, anchor, at: at?.() ?? anchor, base: RATE[kind], age: ageOf(shape, cells), cells, structure };
    out.push(f);
    return f;
  };
  const dressed = dressing ? dressingParts(dressing, shape).map((p) => dressedOf(p.dressing)) : [];
  const baking = new Set<StructureId>();
  for (const d of dressed) for (const id of d.bakers) if (shape.roles.get(id)?.role === 'shop') baking.add(id);
  const land = landOf(shape);
  for (const part of shapeParts(shape))
    for (const m of makersOf(part).list) {
      const s = m.s;
      if (ruined.has(s.id)) continue;
      const kind = baking.has(s.id) ? 'bakery' : m.kind;
      const f = add(kind, s.cells, kind === 'stall' ? () => stallFront(shape, s) : kind === 'pier' ? () => pierHead(s.cells, land) : () => doorAt(dressing, s.id), s.id);
      if (f && isWork(kind)) f.good = groundAt(kind, shape.facts, yardAt(shape, s, m.yard)).good;
    }
  for (const o of orchards(shape.facts).list) {
    let hurt = false;
    if (ruined.size > 0)
      for (const t of o.trees) {
        const st = shape.structureAt.get(t);
        if (st !== undefined && ruined.has(st)) hurt = true;
      }
    if (!hurt) add('orchard', o.trees, null, null);
  }
  for (const f of landUse(shape.facts).fields) if (f.kind === 'paddock' && f.cells.length > 0) add('paddock', f.cells, null, null);
  const hives = new Set<CellKey>();
  for (const d of dressed) for (const c of d.hives) hives.add(c);
  for (const c of hives) add('hives', [c], () => c, null);
  const berths = new Set<string>();
  for (const d of dressed)
    for (const p of d.berths) {
      const k = `${p.x},${p.z}`;
      if (berths.size >= QUAY_BERTHS || berths.has(k)) continue;
      berths.add(k);
      add('quay', [key(p.x, 0, p.z)], null, null);
    }
  out.sort((a, b) => a.age - b.age || a.anchor - b.anchor || (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0));
  return out;
}

/** How many the town's sound houses on clear land hold (design 7.3: one person per two house blocks). */
export function homesOf(shape: ShapePlan, mask: LightMask | null, ruined: ReadonlySet<StructureId> = ruinedStructures(shape)): number {
  const houses = structuresOf(shape, 'house');
  if (!mask) return housedPeople(houses, ruined);
  const dark = new Set<StructureId>(ruined);
  for (const s of houses) {
    if (s.cells.length === 0) continue;
    const c = s.cells[0]!;
    if (!mask.clear(keyX(c), keyZ(c))) dark.add(s.id);
  }
  return housedPeople(houses, dark);
}
