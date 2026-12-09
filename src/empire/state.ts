// The Empire record (design section 11): a new one, its version, and migrate() for records saved by
// older code. Owner: Ledger. Pure: no clock (time comes in as arguments), no storage.

import { hash } from '@/core/rand';
import { HOME, SEA_REGIONS, type EmpireState, type RegionId, type RegionState, type StockCount, type StockId } from './api';
import { neighbours } from './chart';
import { LIGHTNING, START_STOCK } from './tuning';

/** The record's version this code writes. A record with a newer `v` is never rewritten (store.ts). */
export const STATE_VERSION = 1;

/** The sixteen stocks, in tray order. */
export const STOCKS: readonly StockId[] = [
  'blocks',
  'stairs',
  'windmill',
  'marble',
  'pillar',
  'path',
  'plaza',
  'garden',
  'field',
  'fence',
  'wall',
  'stall',
  'tree',
  'fountain',
  'cannon',
  'flag',
];

export function zeroStock(): Record<StockId, number> {
  const out = {} as Record<StockId, number>;
  for (const s of STOCKS) out[s] = 0;
  return out;
}

export function addStock(into: Record<StockId, number>, add: StockCount, times = 1): void {
  for (const s of STOCKS) if (add[s]) into[s] += add[s]! * times;
}

/**
 * A new empire at Landing rank (design 6.4): the settlers' Flag in hand and nothing else. Planting it
 * founds the town; the Landing gift ship's crates come ashore after that (`giftDue` is set then).
 */
export function newEmpireState(seed: number, now: number, id: string): EmpireState {
  const owned = zeroStock();
  addStock(owned, START_STOCK);
  return {
    v: STATE_VERSION,
    id,
    name: 'Little Empire',
    seed: seed | 0,
    chartGen: 1,
    created: now,
    updated: now,
    play: 0,
    calendar: 0,
    coins: 0,
    owned,
    rank: 0,
    giftDue: null,
    at: HOME,
    regions: {},
    ships: [],
    keels: [],
    // Home and its eight neighbours: the settlers saw them on the way in (the sea does not open onto fog).
    inked: [HOME, ...neighbours(HOME)].sort((a, b) => a - b),
    requests: { open: [], made: 0, nextAt: 0 },
    raids: { nextAt: Infinity, count: 0, held: 0 },
    built: [],
    fish: {},
    lightning: { charges: LIGHTNING.charges, nextAt: Infinity },
    colour: -1,
  };
}

/** A region's entry, made empty the first time something is kept of it. */
export function newRegionState(id: RegionId, natural: StockCount): RegionState {
  return { id, world: null, natural: { ...natural }, placed: {}, purses: [], harvested: {}, people: 0 };
}

/** A seed for an id string (the session makes ids; this is for tests and the simulator). */
export function seedOf(id: string): number {
  return hash(0, 'empire', id) | 0;
}

/**
 * A record as saved by any released version, brought to this one. Fills anything missing with its
 * starting value, so a hand-edited or partial record still opens. Returns null for something that is
 * not an empire at all. A record whose `v` is newer than STATE_VERSION is returned as it is (opened
 * read-only by the store's caller).
 */
export function migrate(raw: unknown): EmpireState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<EmpireState> & Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.seed !== 'number' || typeof r.v !== 'number') return null;
  if (r.v > STATE_VERSION) return r as EmpireState;
  const base = newEmpireState(r.seed, typeof r.created === 'number' ? r.created : 0, r.id);
  const out: EmpireState = { ...base, ...(r as Partial<EmpireState>), v: STATE_VERSION } as EmpireState;
  out.owned = { ...zeroStock(), ...(r.owned ?? {}) };
  out.requests = { ...base.requests, ...(r.requests ?? {}) };
  out.raids = { ...base.raids, ...(r.raids ?? {}) };
  // JSON has no Infinity: a schedule saved as null means "not yet".
  if (typeof out.raids.nextAt !== 'number') out.raids.nextAt = Infinity;
  out.lightning = { ...base.lightning, ...(r.lightning ?? {}) };
  if (typeof out.lightning.nextAt !== 'number') out.lightning.nextAt = Infinity;
  out.regions = {};
  for (const [k, reg] of Object.entries(r.regions ?? {})) {
    if (!reg || typeof reg !== 'object') continue;
    const id = Number(k);
    if (!seaRegion(id)) continue;
    out.regions[id] = { ...newRegionState(id, {}), ...(reg as RegionState), id };
  }
  sane(out, base);
  return out;
}

const seaRegion = (id: unknown): id is RegionId => Number.isInteger(id) && (id as number) >= 0 && (id as number) < SEA_REGIONS * SEA_REGIONS;

/**
 * A hand-edited record's values put right where they cannot be what they say: coins as "lots", a stock of -5,
 * rank 42, the focus on a region off the chart, ships as null. Each such one takes its starting value. (An
 * edited file with `at` off the chart stopped the page from opening at all, every time, from then on.)
 */
function sane(out: EmpireState, base: EmpireState): void {
  const o = out as unknown as Record<string, unknown>;
  const b = base as unknown as Record<string, unknown>;
  const count = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  for (const k of ['coins', 'play', 'calendar', 'created', 'updated'] as const) if (!count(o[k])) o[k] = b[k];
  if (!(Number.isInteger(out.rank) && out.rank >= 0 && out.rank <= 5)) out.rank = base.rank;
  if (!seaRegion(out.at)) out.at = base.at;
  if (typeof out.name !== 'string') out.name = base.name;
  if (typeof out.colour !== 'number' || !Number.isFinite(out.colour)) out.colour = base.colour;
  if (out.giftDue !== null && !(Number.isInteger(out.giftDue) && out.giftDue >= 0 && out.giftDue <= 5)) out.giftDue = base.giftDue;
  for (const k of ['ships', 'keels', 'built'] as const) if (!Array.isArray(o[k])) o[k] = b[k];
  out.inked = Array.isArray(out.inked) ? out.inked.filter(seaRegion) : base.inked;
  if (!out.inked.includes(out.at)) out.inked.push(out.at);
  if (!out.fish || typeof out.fish !== 'object') out.fish = base.fish;
  for (const s of Object.keys(out.owned) as StockId[]) out.owned[s] = count(out.owned[s]) ? Math.floor(out.owned[s]) : 0;
  if (!Array.isArray(out.requests.open)) out.requests = base.requests;
  if (!count(out.lightning.charges)) out.lightning.charges = base.lightning.charges;
}

/** A deep copy that is safe to keep (JSON-shaped; Infinity survives). */
export function copyState(s: EmpireState): EmpireState {
  return structuredClone(s);
}
