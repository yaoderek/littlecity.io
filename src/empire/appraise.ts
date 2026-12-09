// Appraisal (design 6.2): the earners of a town, read from its shape and dressing plans by a pure
// function, and the town's people. Owner: Ledger.
//
// An earner's key is its kind and its anchor: the smallest cell key among its cells (a quay berth: the
// berth's first dock; an orchard: its lowest tree; a field: its lowest square). Rates are coins per
// hour of clock time, with every bonus, as if staffed and sound; the empire staffs them and stops the
// damaged ones (empire.ts).
//
// Which real thing each earner of table 6.2 is:
//
//   Market stall   a stall structure (any of R-S01's: market, fish or flower stall)
//   Shop, Inn      roles 'shop', 'inn' (R-H07, R-H06)
//   Windmill       a windmill structure
//   Wheat field    role 'wheat-field' (R-G01); its squares are its cells
//   Fisher's pier  a dock with a 'fishing-spot' socket: where L23 puts a fisher
//   Orchard        the orchards fact (trees on a grid of two, U18)
//   Smithy …       roles 'smithy', 'watermill', 'barn', 'greenhouse', 'bandstand', 'theatre'
//   Quay           each berth a big ship calls at: the 'ship-call' actors of L38, L39 and L40, three at most
//   Container port role 'port' (R-D00)
//   Shipyard       role 'shipyard'; its slip is its 'slipway' features (a cog needs six, a galleon eight)
//
// "In reach" is exactly the condition under which each chain's rule emits its errand sockets (their
// `structure` is the place that takes the goods): bread L51 (`bread|sell`, `bread|bakery|stall`, and
// `bread|mill` at a mill), fish L53 (`fish|catch` with the pier's id, `fish|sell`), apples L68
// (`apples|sell`), ship goods L58 (`trade|to`), the harvest L59 (`harvest|mill` at a mill). The rules
// are town logic and know no device, so no phone cap is in them.

import { above, DIR4_NAMES, key, neighbor, NO_CELL, type CellKey, type Dir4 } from '@/core/grid';
import { ruinedStructures } from '@/resolve/ruins';
import type { DressingPlan, ShapePlan, Structure, StructureId } from '@/resolve/plan';
import { housedPeople } from '@/rules/life/people.lib';
import { orchards } from '@/rules/urban/orchards.fact';
import type { Bounty, EarnerKind } from './api';
import { BONUS, BOUNTY_DOUBLES, RATE } from './tuning';

/** An earner as appraisal finds it: the contract's fields, plus what the empire needs to staff and key it. */
export interface Appraised {
  key: string;
  kind: EarnerKind;
  anchor: CellKey;
  at: CellKey;
  rate: number;
  damaged: boolean;
  /** Every cell it covers (an heir covers its predecessor's anchor). */
  cells: readonly CellKey[];
  /** A shipyard's slip, in docks (design 8.2): six for a cog, eight for a galleon. */
  slip?: number;
}

export interface Appraisal {
  earners: Appraised[];
  /** People: houses' residents, less the uninhabitable houses (design 6.2). */
  people: number;
  /** Warehouses that stand sound (purse hours). */
  warehouses: number;
  /** A sound lighthouse stands (a raid's long warning). */
  lighthouse: boolean;
  /** A sound keep stands: it guards the treasury (design 6.6). */
  keep: boolean;
}

/** Role → earner kind, for earners that are one building with a role. */
const BY_ROLE: Partial<Record<string, EarnerKind>> = {
  shop: 'shop',
  inn: 'inn',
  smithy: 'smithy',
  watermill: 'watermill',
  barn: 'barn',
  greenhouse: 'greenhouse',
  bandstand: 'bandstand',
  theatre: 'theatre',
  port: 'port',
  shipyard: 'shipyard',
  'wheat-field': 'wheat-field',
};

/** The big ships' call rules (not L38-F, the freighter: that is the container port's). */
const BERTH_RULES = new Set(['L38.galleon', 'L39.cog', 'L40.galley']);

type Good = 'bread' | 'fish' | 'apples' | 'ship';

function minCell(cells: readonly CellKey[]): CellKey {
  let m = Infinity;
  for (const c of cells) if (c < m) m = c;
  return m;
}

/** A bounty doubles some kinds of earner on its island (design 8.1). */
export function bountyFactor(kind: EarnerKind, bounty: Bounty): number {
  return BOUNTY_DOUBLES[bounty]?.includes(kind) ? 2 : 1;
}

/** The town's people as the strip counts them, less uninhabitable houses. */
export function peopleOf(shape: ShapePlan, ruined: ReadonlySet<StructureId> = ruinedStructures(shape)): number {
  return housedPeople(shape.structures.values(), ruined);
}

/** What the chains deliver where, read from the dressing's errand sockets. */
interface Chains {
  goods: Map<StructureId, Set<Good>>;
  /** Mills the miller takes flour from to the bakery (bread|mill), and mills a field's sheaves reach (harvest|mill). */
  flourMills: Set<StructureId>;
  wheatMills: Set<StructureId>;
  /** Piers whose catch has somewhere to be sold (fish|catch|<pier>). */
  catches: Set<StructureId>;
  /** Ship goods reach some shop, inn or stall. */
  trade: boolean;
  /** Berths big ships call at: their first quay column. */
  berths: { x: number; z: number; along: number; cells: number }[];
  /** Where a building's purse is drawn: outside its main door (the first door socket's node). */
  door: Map<StructureId, CellKey>;
}

function readChains(dressing: DressingPlan | null): Chains {
  const c: Chains = { goods: new Map(), flourMills: new Set(), wheatMills: new Set(), catches: new Set(), trade: false, berths: [], door: new Map() };
  if (!dressing) return c;
  const give = (s: StructureId | undefined, g: Good) => {
    if (s === undefined) return;
    let set = c.goods.get(s);
    if (!set) c.goods.set(s, (set = new Set()));
    set.add(g);
  };
  for (const s of dressing.sockets) {
    if (s.type !== 'errand' || !s.name) continue;
    const [chain, role, ref] = s.name.split('|');
    if (chain === 'bread') {
      if (role === 'sell' || (role === 'bakery' && ref === 'stall')) give(s.structure, 'bread');
      else if (role === 'mill' && s.structure !== undefined) c.flourMills.add(s.structure);
    } else if (chain === 'fish') {
      if (role === 'sell') give(s.structure, 'fish');
      else if (role === 'catch' && ref) c.catches.add(Number(ref));
    } else if (chain === 'apples') {
      if (role === 'sell') give(s.structure, 'apples');
    } else if (chain === 'trade') {
      give(s.structure, 'ship');
      c.trade = true;
    } else if (chain === 'harvest') {
      if (role === 'mill' && s.structure !== undefined) c.wheatMills.add(s.structure);
    }
  }
  const seen = new Set<string>();
  for (const a of dressing.actors) {
    if (a.type !== 'ship-call' || !BERTH_RULES.has(a.rule)) continue;
    const p = a.params as { x: number; z: number; along: number; cells: number };
    const k = `${p.x},${p.z}`;
    if (seen.has(k)) continue;
    seen.add(k);
    c.berths.push({ x: p.x, z: p.z, along: p.along, cells: p.cells });
  }
  const nav = dressing.nav;
  for (const [s, doors] of nav.doorsOf) {
    let best: number | undefined;
    for (const i of doors) {
      const d = nav.doors[i]!;
      if (d.node < 0) continue;
      if (best === undefined || d.main) best = i;
      if (d.main) break;
    }
    if (best !== undefined) c.door.set(s, nav.nodes[nav.doors[best]!.node]!.cell);
  }
  return c;
}

/** The cells of a berth: its quay columns at sea level and the deck level above. */
function berthCells(shape: ShapePlan, b: { x: number; z: number; along: number; cells: number }): CellKey[] {
  const ax = b.along === 1 ? 1 : b.along === 3 ? -1 : 0;
  const az = b.along === 2 ? 1 : b.along === 0 ? -1 : 0;
  const out: CellKey[] = [];
  for (let i = 0; i < b.cells; i++) {
    for (let y = 0; y <= 1; y++) {
      const c = key(b.x + ax * i, y, b.z + az * i);
      if (shape.world.blocks.has(c)) out.push(c);
    }
  }
  if (out.length === 0) out.push(key(b.x, 0, b.z));
  return out.sort((p, q) => p - q);
}

/** A stall's goods bonus: +10 for each kind of goods the chains deliver to it, to +30. */
function stallBonus(goods: ReadonlySet<Good> | undefined): number {
  return Math.min(BONUS.stallGoodsMax, BONUS.stallPerGood * (goods?.size ?? 0));
}

/** Every earner of a town and its people. `dressing` may be null (between an edit and its dressing): then nothing that needs it is counted. */
export function appraise(shape: ShapePlan, dressing: DressingPlan | null, bounty: Bounty = 'island'): Appraisal {
  const earners: Appraised[] = [];
  const ruined = ruinedStructures(shape);
  const chains = readChains(dressing);
  let warehouses = 0;
  let lighthouse = false;
  let keep = false;
  const add = (kind: EarnerKind, cells: readonly CellKey[], rate: number, damaged: boolean, at?: CellKey, slip?: number) => {
    const anchor = minCell(cells);
    const e: Appraised = { key: `${kind}@${anchor}`, kind, anchor, at: at ?? anchor, rate: rate * bountyFactor(kind, bounty), damaged, cells };
    if (slip !== undefined) e.slip = slip;
    earners.push(e);
  };
  const piers = new Set<StructureId>();
  for (const s of shape.sockets) {
    if (s.type !== 'fishing-spot' || s.structure === undefined) continue;
    if (shape.structures.get(s.structure)?.kind === 'dock') piers.add(s.structure);
  }
  const slips = new Map<StructureId, number>();
  for (const f of shape.features) if (f.type === 'slipway') slips.set(f.structure, (slips.get(f.structure) ?? 0) + 1);

  for (const s of shape.structures.values()) {
    if (s.cells.length === 0) continue;
    const role = shape.roles.get(s.id)?.role as string | undefined;
    const damaged = ruined.has(s.id);
    if (role === 'warehouse' && !damaged) warehouses++;
    if (role === 'lighthouse' && !damaged) lighthouse = true;
    if (role === 'keep' && !damaged) keep = true;
    const door = chains.door.get(s.id);
    if (s.kind === 'stall') {
      add('stall', s.cells, RATE.stall + stallBonus(chains.goods.get(s.id)), damaged, stallFront(shape, s));
      continue;
    }
    if (s.kind === 'windmill') {
      const chain = chains.flourMills.has(s.id) && chains.wheatMills.has(s.id);
      add('windmill', s.cells, RATE.windmill + (chain ? BONUS.windmillChain : 0), damaged, door);
      continue;
    }
    if (piers.has(s.id)) {
      add('pier', s.cells, chains.catches.has(s.id) ? BONUS.pierWithFish : RATE.pier, damaged, pierHead(s));
      continue;
    }
    const kind = role ? BY_ROLE[role] : undefined;
    if (!kind) continue;
    let rate = RATE[kind];
    const ship = chains.goods.get(s.id)?.has('ship') ?? false;
    if (kind === 'shop' && ship) rate += BONUS.shopGoods;
    if (kind === 'inn' && ship) rate += BONUS.innGoods;
    if (kind === 'wheat-field') rate = Math.min(BONUS.fieldMax, rate + BONUS.fieldPerSquare * Math.max(0, s.cells.length - BONUS.fieldFree));
    add(kind, s.cells, rate, damaged, door, kind === 'shipyard' ? (slips.get(s.id) ?? 0) : undefined);
  }

  // Orchards: trees on a grid. Damaged while any of its trees is a ruin.
  for (const o of orchards(shape.facts).list) {
    let hurt = 0;
    for (const t of o.trees) {
      const st = shape.structureAt.get(t);
      if (st !== undefined && ruined.has(st)) hurt++;
    }
    add('orchard', o.trees, RATE.orchard, hurt > 0);
  }

  // Quay berths big ships call at, three at most, longest first as the harbour plans them.
  for (const b of chains.berths.slice(0, BONUS.quayBerths)) {
    const cells = berthCells(shape, b);
    let hurt = false;
    for (const c of cells) {
      const st = shape.structureAt.get(c);
      if (st !== undefined && ruined.has(st)) hurt = true;
    }
    add('quay', cells, chains.trade ? BONUS.quayWithShop : RATE.quay, hurt);
  }

  earners.sort((a, b) => a.anchor - b.anchor || (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0));
  return { earners, people: peopleOf(shape, ruined), warehouses, lighthouse, keep };
}

/** A pier's purse lies at its head: on the deck of its last cell. */
function pierHead(s: Structure): CellKey {
  const c = s.cells[s.cells.length - 1]!;
  const up = above(c);
  return up === NO_CELL ? c : up;
}

/** A stall's purse lies on its counter's customer side: the cell in front of it (R-S01's `front:` tag). */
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
