// The garrisons (Fighting, order 09a): a fort's men, claimed by other content in its install and fought by her
// squads ashore (./ground.rules.ts). Put on the context by installFighting before any content installs, as
// `claimStone` is, so a lighthouse's folder may claim one whatever its name:
//
//   ctx.claimGarrison(id, where, men, wall, gate)
//     where  the men's place (columns)
//     men    how many
//     wall   'none' | 'timber' | 'iron'
//     gate   the way in, { x, z } (a gate, shut: broken by squads, by ladders from inside, or, timber only, by a Bomb
//            or the Big One), { x, z, open: true } (no wall on that side: an iron wall's open back), or null (no way
//            in but over a timber wall)
//
// `beaten(ctx, id)` answers. Claims are made again each session (the install runs on every load); what happened to
// a garrison (its fallen and when, its gate, beaten) is saved in Fighting's bag `s.content['@garrisons']`.

import type { Ctx } from '@/empire/lights/shared/context';

export type Wall = 'none' | 'timber' | 'iron';

export interface At {
  x: number;
  z: number;
}

export interface GarrisonGate extends At {
  /** No gate to break: the open side of the wall. */
  open?: boolean;
}

export interface GarrisonClaim extends At {
  id: string;
  men: number;
  wall: Wall;
  gate: GarrisonGate | null;
}

/** What happened to a garrison (saved). */
export interface GarrisonState {
  /** When each man fell (seconds of play); he stands again GROUND.stands seconds later. */
  fell: number[];
  beaten: boolean;
  /** Its way in is open (the gate broken or opened from inside). */
  open: boolean;
  /** Squad-seconds spent on the gate; seconds the ladders have been at the wall. */
  work: number;
  climb: number;
  /** The next volley (seconds of play; null: nobody met) and how many there have been. */
  next: number | null;
  volleys: number;
}

export const GARRISONS_BAG = '@garrisons';

export const freshGarrison = (): GarrisonState => ({ fell: [], beaten: false, open: false, work: 0, climb: 0, next: null, volleys: 0 });

const fin = (...v: unknown[]): boolean => v.every((x) => typeof x === 'number' && Number.isFinite(x));

function readState(v: unknown): GarrisonState {
  const o = (typeof v === 'object' && v !== null && !Array.isArray(v) ? v : {}) as Record<string, unknown>;
  const n = (x: unknown): number => (fin(x) ? (x as number) : 0);
  return {
    fell: Array.isArray(o.fell) ? o.fell.filter((x): x is number => fin(x)) : [],
    beaten: o.beaten === true,
    open: o.open === true,
    work: n(o.work),
    climb: n(o.climb),
    next: fin(o.next) ? (o.next as number) : null,
    volleys: n(o.volleys),
  };
}

const read = new WeakSet<object>();

/** The garrisons' states by id, read once (anything broken takes its new value); written into the save only once one is. */
export function garrisonStates(ctx: Ctx, keep = false): Record<string, GarrisonState> {
  const raw = ctx.s.content[GARRISONS_BAG];
  if (typeof raw === 'object' && raw !== null && read.has(raw)) {
    if (keep) ctx.s.content[GARRISONS_BAG] = raw;
    return raw as Record<string, GarrisonState>;
  }
  const o = (typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const out: Record<string, GarrisonState> = {};
  for (const [k, v] of Object.entries(o)) out[k] = readState(v);
  read.add(out);
  if (keep || raw !== undefined) ctx.s.content[GARRISONS_BAG] = out;
  return out;
}

/** A garrison's state, made (and saved) if it has none. */
export function stateOf(ctx: Ctx, id: string): GarrisonState {
  const all = garrisonStates(ctx, true);
  return (all[id] ??= freshGarrison());
}

const claimsOf = new WeakMap<Ctx, Map<string, GarrisonClaim>>();
const claims = (ctx: Ctx): Map<string, GarrisonClaim> => {
  let m = claimsOf.get(ctx);
  if (!m) claimsOf.set(ctx, (m = new Map()));
  return m;
};

/** Every garrison claimed this session, by id order. */
export function garrisonsOf(ctx: Ctx): GarrisonClaim[] {
  return [...claims(ctx).values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** A claimed garrison is beaten (every man of it down at once; it stays beaten). False for one nobody claimed. */
export function beaten(ctx: Ctx, id: string): boolean {
  return claims(ctx).has(id) && garrisonStates(ctx)[id]?.beaten === true;
}

/** Puts `claimGarrison` on the context (installFighting). */
export function installGarrisons(ctx: Ctx): void {
  const m = claims(ctx);
  ctx.claimGarrison = (id, where, men, wall, gate) => {
    if (typeof id !== 'string' || !where || !fin(where.x, where.z, men) || men <= 0) return;
    if (wall !== 'none' && wall !== 'timber' && wall !== 'iron') return;
    const g = gate && fin(gate.x, gate.z) ? { x: gate.x, z: gate.z, ...(gate.open === true ? { open: true } : {}) } : null;
    m.set(id, { id, x: where.x, z: where.z, men: Math.floor(men), wall, gate: g });
  };
}
