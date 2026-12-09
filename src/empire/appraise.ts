// Appraisal (design 6.2): the earners of a town, read from its shape and dressing plans by a pure
// function, and the town's people. Owner: Ledger.
//
// An earner's key is its kind and its anchor: the smallest cell key among its cells. Rates are coins
// per hour of clock time, with every bonus, as if staffed and sound; the empire staffs them and
// stops the damaged ones (empire.ts).

import type { CellKey } from '@/core/grid';
import { usableDoors } from '@/resolve/nav';
import type { DressingPlan, ShapePlan, Structure, StructureId } from '@/resolve/plan';
import { ruinUninhabitable } from '@/world/damage';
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
  /** Its oldest block's seq (staffing order before the empire has seen it). */
  seq: number;
  /** A shipyard's slip, in docks (design 8.2): six for a cog, eight for a galleon. */
  slip?: number;
}

export interface Appraisal {
  earners: Appraised[];
  /** People: houses' residents, less the uninhabitable houses (design 6.2). */
  people: number;
  /** Warehouses (purse hours). */
  warehouses: number;
  /** A sound lighthouse stands (a raid's long warning). */
  lighthouse: boolean;
  /** Roles the town holds. */
  roles: Set<string>;
  /** Buildings (structures of a building kind), and how many of them are wrecked: today's raid rules. */
  buildings: number;
}

/** Residents of one house: as L21 counts them (ceil(cells ÷ 2)), without the town cap. */
export const RESIDENTS_PER_CELLS = 2;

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
  pier: 'pier',
  quay: 'quay',
  port: 'port',
  shipyard: 'shipyard',
  'wheat-field': 'wheat-field',
};

function minCell(cells: readonly CellKey[]): CellKey {
  let m = Infinity;
  for (const c of cells) if (c < m) m = c;
  return m;
}

function damagedStructure(shape: ShapePlan, s: Structure): boolean {
  for (const c of s.cells) if (ruinUninhabitable(shape.world.blocks.get(c)?.ruin)) return true;
  return false;
}

function oldestSeq(shape: ShapePlan, s: Structure): number {
  let m = Infinity;
  for (const c of s.cells) {
    const b = shape.world.blocks.get(c);
    if (b && b.seq < m) m = b.seq;
  }
  return m === Infinity ? s.id : m;
}

/** Where a building's purse is drawn: outside its main door, else its anchor. */
function doorCell(dressing: DressingPlan | null, id: StructureId, fallback: CellKey): CellKey {
  if (!dressing) return fallback;
  const d = usableDoors(dressing.nav, id)[0];
  return d ? dressing.nav.nodes[d.node]!.cell : fallback;
}

/** A bounty doubles some kinds of earner on its island (design 8.1). */
export function bountyFactor(kind: EarnerKind, bounty: Bounty): number {
  return BOUNTY_DOUBLES[bounty]?.includes(kind) ? 2 : 1;
}

/** The town's people, as the strip counts them, less uninhabitable houses. */
export function peopleOf(shape: ShapePlan): number {
  let n = 0;
  for (const s of shape.structures.values()) {
    if (s.kind !== 'house' || s.cells.length === 0) continue;
    if (damagedStructure(shape, s)) continue;
    n += Math.ceil(s.cells.length / RESIDENTS_PER_CELLS);
  }
  return n;
}

/** Every earner of a town and its people. `dressing` may be null (between an edit and its dressing). */
export function appraise(shape: ShapePlan, dressing: DressingPlan | null, bounty: Bounty = 'island'): Appraisal {
  const earners: Appraised[] = [];
  const roles = new Set<string>();
  let warehouses = 0;
  let lighthouse = false;
  let buildings = 0;
  for (const s of shape.structures.values()) {
    if (s.cells.length === 0) continue;
    const role = shape.roles.get(s.id)?.role as string | undefined;
    if (role) roles.add(role);
    const damaged = damagedStructure(shape, s);
    if (s.kind === 'house' || s.kind === 'tower' || s.kind === 'marble' || s.kind === 'lighthouse' || s.kind === 'windmill') buildings++;
    if (role === 'warehouse' && !damaged) warehouses++;
    if (s.kind === 'lighthouse' && role === 'lighthouse' && !damaged) lighthouse = true;
    let kind: EarnerKind | undefined = role ? BY_ROLE[role] : undefined;
    if (!kind && s.kind === 'stall') kind = 'stall';
    if (!kind && s.kind === 'windmill') kind = 'windmill';
    if (!kind) continue;
    const anchor = minCell(s.cells);
    let rate = RATE[kind];
    if (kind === 'wheat-field') rate = Math.min(BONUS.fieldMax, rate + BONUS.fieldPerSquare * Math.max(0, s.cells.length - BONUS.fieldFree));
    rate *= bountyFactor(kind, bounty);
    earners.push({
      key: `${kind}@${anchor}`,
      kind,
      anchor,
      at: doorCell(dressing, s.id, anchor),
      rate,
      damaged,
      cells: s.cells,
      seq: oldestSeq(shape, s),
    });
  }
  earners.sort((a, b) => a.anchor - b.anchor || (a.kind < b.kind ? -1 : 1));
  return { earners, people: peopleOf(shape), warehouses, lighthouse, roles, buildings };
}
