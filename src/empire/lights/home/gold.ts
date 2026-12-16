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
//   Sawpit, quarry roles 'sawpit', 'quarry' (Stage 4, the Pieces owner's recognised buildings, Empire only)
//   Smithy …       roles 'smithy', 'watermill', 'barn', 'greenhouse', 'bandstand', 'theatre', 'port'
//
// A producer stands on clear land and is sound, or it is not a producer now (a ruin earns nothing; land
// under mist sleeps). Its key is `kind@anchor`, the anchor its smallest cell.

import { above, columnIndex, DIR4_NAMES, inColumnBounds, key, keyX, keyZ, neighbor, NO_CELL, type CellKey, type Dir4 } from '@/core/grid';
import type { DressingPlan, ShapePlan, Structure, StructureId } from '@/resolve/plan';
import { ruinedStructures } from '@/resolve/ruins';
import { housedPeople } from '@/rules/life/people.lib';
import { landUse } from '@/rules/urban/land-use.fact';
import { orchards } from '@/rules/urban/orchards.fact';
import type { LightMask } from '../../light';
import type { ProducerKind } from '../../lights-api';
import { MARKET_BONUS, RATE } from '../tuning';

/** A producer as the town's plans show it, before staffing and happiness. */
export interface Found {
  key: string;
  kind: ProducerKind;
  anchor: CellKey;
  at: CellKey;
  /** Gold per second, staffed, before happiness. */
  base: number;
  /** Its oldest piece's placing order: the oldest building is staffed first. */
  age: number;
  cells: readonly CellKey[];
  structure: StructureId | null;
  /** The plaza it stands on or beside (a stall), or opens onto (a shop, an inn): a market's place. */
  plaza?: StructureId;
  /** The stalls on that plaza (a market day needs two). */
  plazaStalls?: number;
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
};

/** The big ships' call rules (not L38-F, the freighter: that is the container port's). */
const BERTH_RULES = new Set(['L38.galleon', 'L39.cog', 'L40.galley']);
/** Quay berths that earn, at most (the first build's number: a harbour is not a gold mine). */
const QUAY_BERTHS = 3;

/** The shops that bake: tagged shop:bakery, given a baker by L23, or holding the bread chain's bakery post; (Slice 04e) every Mill house. */
function bakeriesOf(shape: ShapePlan, dressing: DressingPlan | null): Set<StructureId> {
  const out = new Set<StructureId>();
  for (const [id, r] of shape.roles) if ((r.role === 'shop' && shape.tags.get(id)?.has('shop:bakery' as never)) || r.role === 'mill-house') out.add(id);
  for (const s of dressing?.sockets ?? []) {
    if (s.structure === undefined || shape.roles.get(s.structure)?.role !== 'shop') continue;
    const name = s.name ?? '';
    if ((s.type === 'workplace' && name.startsWith('baker|')) || (s.type === 'errand' && name.startsWith('bread|bakery|'))) out.add(s.structure);
  }
  return out;
}

function minCell(cells: readonly CellKey[]): CellKey {
  let m = Infinity;
  for (const c of cells) if (c < m) m = c;
  return m;
}

/** Where a building's gold is drawn: outside its main door (the first door socket's node). */
function doorsOf(dressing: DressingPlan | null): Map<StructureId, CellKey> {
  const out = new Map<StructureId, CellKey>();
  if (!dressing) return out;
  const nav = dressing.nav;
  for (const [s, doors] of nav.doorsOf) {
    let best: number | undefined;
    for (const i of doors) {
      const d = nav.doors[i]!;
      if (d.node < 0) continue;
      if (best === undefined || d.main) best = i;
      if (d.main) break;
    }
    if (best !== undefined) out.set(s, nav.nodes[nav.doors[best]!.node]!.cell);
  }
  return out;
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

/** Every producer of a town that stands sound on clear land. `dressing` may be null (between an edit and its dressing). */
export function findProducers(shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask | null, ruined: ReadonlySet<StructureId> = ruinedStructures(shape)): Found[] {
  const out: Found[] = [];
  const door = doorsOf(dressing);
  const add = (kind: ProducerKind, cells: readonly CellKey[], at: CellKey | undefined, structure: StructureId | null) => {
    const anchor = minCell(cells);
    if (!lit(mask, anchor)) return;
    out.push({ key: `${kind}@${anchor}`, kind, anchor, at: at ?? anchor, base: RATE[kind], age: ageOf(shape, cells), cells, structure });
  };
  const piers = new Set<StructureId>();
  for (const s of shape.sockets) {
    if (s.type !== 'fishing-spot' || s.structure === undefined) continue;
    if (shape.structures.get(s.structure)?.kind === 'dock') piers.add(s.structure);
  }
  const bakeries = bakeriesOf(shape, dressing);
  const land = landOf(shape);
  for (const s of shape.structures.values()) {
    if (s.cells.length === 0 || ruined.has(s.id)) continue;
    if (bakeries.has(s.id)) add('bakery', s.cells, door.get(s.id), s.id);
    else if (s.kind === 'stall') add('stall', s.cells, stallFront(shape, s), s.id);
    else if (s.kind === 'windmill') add('windmill', s.cells, door.get(s.id), s.id);
    else if (piers.has(s.id)) add('pier', s.cells, pierHead(s.cells, land), s.id);
    else {
      const role = shape.roles.get(s.id)?.role as string | undefined;
      const kind = role ? BY_ROLE[role] : undefined;
      if (kind) add(kind, s.cells, door.get(s.id), s.id);
    }
  }
  for (const o of orchards(shape.facts).list) {
    let hurt = false;
    for (const t of o.trees) {
      const st = shape.structureAt.get(t);
      if (st !== undefined && ruined.has(st)) hurt = true;
    }
    if (!hurt) add('orchard', o.trees, undefined, null);
  }
  for (const f of landUse(shape.facts).fields) if (f.kind === 'paddock' && f.cells.length > 0) add('paddock', f.cells, undefined, null);
  if (dressing) {
    const hives = new Set<CellKey>();
    for (const p of dressing.props) if (p.type === 'beehive' && 'cell' in p.at) hives.add(p.at.cell);
    for (const c of hives) add('hives', [c], c, null);
    const berths = new Set<string>();
    for (const a of dressing.actors) {
      if (a.type !== 'ship-call' || !BERTH_RULES.has(a.rule) || berths.size >= QUAY_BERTHS) continue;
      const p = a.params as { x: number; z: number };
      const k = `${p.x},${p.z}`;
      if (berths.has(k)) continue;
      berths.add(k);
      add('quay', [key(p.x, 0, p.z)], undefined, null);
    }
  }
  // A shop or inn on a plaza with a stall earns half as much again (Round A, mend 7): they need each other.
  const plazaAt = new Map<CellKey, StructureId>();
  for (const st of shape.structures.values()) if (st.kind === 'plaza') for (const c of st.cells) plazaAt.set(c, st.id);
  const plazaOf = (cells: readonly CellKey[]): StructureId | undefined => {
    for (const c of cells) {
      const here = plazaAt.get(c);
      if (here !== undefined) return here;
      for (let d = 0 as Dir4; d < 4; d = (d + 1) as Dir4) {
        const n = neighbor(c, d);
        const p = n === NO_CELL ? undefined : plazaAt.get(n);
        if (p !== undefined) return p;
      }
    }
    return undefined;
  };
  const stalls = new Map<StructureId, number>();
  for (const p of out) {
    p.plaza = p.kind === 'stall' ? plazaOf(p.cells) : p.kind === 'shop' || p.kind === 'inn' || p.kind === 'bakery' ? plazaOf([p.at]) : undefined;
    if (p.kind === 'stall' && p.plaza !== undefined) stalls.set(p.plaza, (stalls.get(p.plaza) ?? 0) + 1);
  }
  for (const p of out) {
    if (p.plaza === undefined) continue;
    p.plazaStalls = stalls.get(p.plaza) ?? 0;
    if ((p.kind === 'shop' || p.kind === 'inn' || p.kind === 'bakery') && p.plazaStalls > 0) p.base *= MARKET_BONUS;
  }
  out.sort((a, b) => a.age - b.age || a.anchor - b.anchor || (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0));
  return out;
}

/** How many the town's sound houses on clear land hold (design 7.3: one person per two house blocks). */
export function homesOf(shape: ShapePlan, mask: LightMask | null, ruined: ReadonlySet<StructureId> = ruinedStructures(shape)): number {
  if (!mask) return housedPeople(shape.structures.values(), ruined);
  const dark = new Set<StructureId>(ruined);
  for (const s of shape.structures.values()) {
    if (s.kind !== 'house' || s.cells.length === 0) continue;
    const c = s.cells[0]!;
    if (!mask.clear(keyX(c), keyZ(c))) dark.add(s.id);
  }
  return housedPeople(shape.structures.values(), dark);
}
