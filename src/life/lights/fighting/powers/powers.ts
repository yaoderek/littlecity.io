// The powers (Fighting, order 08a): every `powers/<name>/<name>.rules.ts` found by file name, priced, bought and
// spent by name (nothing here names one). Each one bought makes the next of it 15% dearer (POWER.growth).
//
// Saved: the raid's powers (`raid: true`, today's lightning, bomb and Big One) are held and counted where they always
// were (`s.powers`, `s.powersBought`), so an old save means the same; every other power in Fighting's bag
// `s.content['@powers']`, with the fogs on the water, the stones broken and the longships made late.
// Claimed stone (`ctx.claimStone(id, where)`, put on the context by installPowers) is broken only by a power whose
// `breaks` reaches it (the Big One); `broken(ctx, id)` answers. A fog is a veil (foes.ts): no gun laid at a ship
// inside draws tighter than wide. A wave strikes and carries the foes along its line (never onto land) and says what
// it did to hers, for the shell: her vessels to carry and hit, her Docks and Stalls to ruin.
import { keyX, keyZ, type CellKey } from '@/core/grid';
import type { Power } from '@/empire/lights-api';
import { claimVeils, foesOf, moveFoe, shipsSeen, strikeFoe, type Veil } from '@/empire/lights/fighting/foes';
import type { Ctx } from '@/empire/lights/shared/context';
import { POWER } from '@/empire/lights/tuning';
import { isWorlds } from '@/empire/lights/shared/own';
import { collectPowers, type PowerKind } from './define';

export const POWERS: readonly PowerKind[] = collectPowers(import.meta.glob('/src/life/lights/fighting/powers/*/*.rules.ts', { eager: true }));

export const powerNamed = (name: string): PowerKind | null => POWERS.find((p) => p.name === name) ?? null;

/** A point on the map. */
export interface At {
  x: number;
  z: number;
}

/** Where a power is put: a point (a circle's middle), or a line from the point to `to`. */
export interface PowerAt extends At {
  to?: At;
}

export interface PowerUse {
  power: string;
  /** Foes struck and carried, by id: where each was carried to. */
  foes: { id: string; to: At }[];
  /** Her vessels inside (her ship at the helm, her ships claimed): each takes `hits` and is carried to `to` (the shell moves and hurts them). */
  own: { key: string; hits: number; to: At }[];
  /** Her Docks and Stalls to ruin (the shell sets them ruins). */
  ruins: CellKey[];
  /** Claimed stone broken. */
  broke: string[];
}

interface Fog extends Veil {
  until: number;
  late: number;
}

interface PowersBag {
  held: Record<string, number>;
  bought: Record<string, number>;
  fogs: Fog[];
  broken: string[];
  /** Longships a wave caught: seconds later they beach. */
  late: Record<string, number>;
}

/** Fighting's bag for the powers. */
export const POWERS_BAG = '@powers';

const finite = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const counts = (v: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  if (typeof v === 'object' && v !== null && !Array.isArray(v)) for (const [k, n] of Object.entries(v)) if (finite(n, 0) > 0) out[k] = Math.floor(finite(n, 0));
  return out;
};

const read = new WeakSet<object>();

/** The bag, read once (anything broken takes its new value); `keep`: put it in the save (only when something changes, so a town that never bought one saves as before). */
export function powersBag(ctx: Ctx, keep = false): PowersBag {
  const raw = ctx.s.content[POWERS_BAG];
  if (typeof raw === 'object' && raw !== null && read.has(raw)) return raw as PowersBag;
  const o = (typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const fogs = (Array.isArray(o.fogs) ? o.fogs : []).filter(
    (f): f is Fog => typeof f === 'object' && f !== null && ['x', 'z', 'r', 'until', 'late'].every((k) => Number.isFinite((f as Record<string, unknown>)[k])),
  );
  const bag: PowersBag = {
    held: counts(o.held),
    bought: counts(o.bought),
    fogs,
    broken: (Array.isArray(o.broken) ? o.broken : []).filter((b): b is string => typeof b === 'string'),
    late: counts(o.late),
  };
  read.add(bag);
  if (keep || raw !== undefined) ctx.s.content[POWERS_BAG] = bag;
  return bag;
}

const raidPower = (p: PowerKind): Power => p.name as Power;

/** How many of a power are held. */
export function heldOf(ctx: Ctx, name: string): number {
  const p = powerNamed(name);
  if (!p) return 0;
  return p.raid ? (ctx.s.powers[raidPower(p)] ?? 0) : (powersBag(ctx).held[name] ?? 0);
}

const boughtOf = (ctx: Ctx, p: PowerKind): number => (p.raid ? (ctx.s.powersBought[raidPower(p)] ?? 0) : (powersBag(ctx).bought[p.name] ?? 0));

/** The next one's price: its own, 15% dearer for each bought before. NaN: no such power. */
export function priceOf(ctx: Ctx, name: string): number {
  const p = powerNamed(name);
  return p ? Math.round(p.price * POWER.growth ** boughtOf(ctx, p)) : NaN;
}

/** Every power: its price and how many are held, the cheapest first. */
export function powersOf(ctx: Ctx): { power: string; price: number; held: number }[] {
  return POWERS.map((p) => ({ power: p.name, price: priceOf(ctx, p.name), held: heldOf(ctx, p.name) }));
}

/** Buys one: false when there is no such power or not the gold. */
export function buyPowerOf(ctx: Ctx, name: string): boolean {
  const p = powerNamed(name);
  if (!p) return false;
  const price = priceOf(ctx, name);
  if (ctx.s.gold < price) return false;
  ctx.s.gold -= price;
  if (p.raid) {
    const k = raidPower(p);
    ctx.s.powers[k] = (ctx.s.powers[k] ?? 0) + 1;
    ctx.s.powersBought[k] = (ctx.s.powersBought[k] ?? 0) + 1;
  } else {
    const bag = powersBag(ctx, true);
    bag.held[name] = (bag.held[name] ?? 0) + 1;
    bag.bought[name] = (bag.bought[name] ?? 0) + 1;
  }
  ctx.emit('changed', null);
  return true;
}

const water = (ctx: Ctx, x: number, z: number): boolean => (ctx.isWater ? ctx.isWater(Math.round(x), Math.round(z)) : true);

/** Columns from (x, z) to the segment a–b, and how far along it (0..1) the nearest point lies. */
export function offLine(a: At, b: At, x: number, z: number): { d: number; t: number } {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len2 = dx * dx + dz * dz;
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / len2)) : 0;
  return { d: Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t)), t };
}

/** Carried `cols` columns along (ux, uz) from `from`, a quarter column at a time, stopping at the last water: never onto land. */
export function carryAlong(from: At, ux: number, uz: number, cols: number, isWater: (x: number, z: number) => boolean): At {
  let at = { x: from.x, z: from.z };
  const steps = Math.ceil(cols * 4);
  for (let i = 1; i <= steps; i++) {
    const k = Math.min(cols, i / 4);
    const next = { x: from.x + ux * k, z: from.z + uz * k };
    if (!isWater(next.x, next.z)) break;
    at = next;
  }
  return at;
}

/** The line a wave is drawn on, cut to its most. */
function lineOf(p: PowerKind, at: PowerAt): { a: At; b: At; ux: number; uz: number } | null {
  if (p.mark.kind !== 'line' || !at.to || ![at.to.x, at.to.z].every(Number.isFinite)) return null;
  const len = Math.hypot(at.to.x - at.x, at.to.z - at.z);
  if (len <= 0) return null;
  const ux = (at.to.x - at.x) / len;
  const uz = (at.to.z - at.z) / len;
  const most = Math.min(len, p.mark.most);
  return { a: { x: at.x, z: at.z }, b: { x: at.x + ux * most, z: at.z + uz * most }, ux, uz };
}

/** Stones claimed this session, by id (`ctx.claimStone`); whether one is broken is saved. */
const stonesOf = new WeakMap<Ctx, Map<string, At>>();
const stones = (ctx: Ctx): Map<string, At> => {
  let m = stonesOf.get(ctx);
  if (!m) stonesOf.set(ctx, (m = new Map()));
  return m;
};

/** A claimed stone is broken (by the Big One). False for a stone nobody claimed. */
export function broken(ctx: Ctx, id: string): boolean {
  return powersBag(ctx).broken.includes(id);
}

/** Seconds later a longship beaches: caught by a wave, or lying inside a fog now (the raid asks it at the bell). */
export function lateOf(ctx: Ctx, id: string, at?: At): number {
  const bag = powersBag(ctx);
  let late = bag.late[id] ?? 0;
  if (at) for (const f of liveFogs(ctx)) if (Math.hypot(at.x - f.x, at.z - f.z) <= f.r) late = Math.max(late, f.late);
  return late;
}

/** The fogs on the water now (gone ones are dropped). */
export function liveFogs(ctx: Ctx): Fog[] {
  const bag = powersBag(ctx);
  const now = ctx.s.played;
  if (bag.fogs.some((f) => f.until <= now)) bag.fogs = bag.fogs.filter((f) => f.until > now);
  return bag.fogs;
}

/**
 * Spends one held where it is put: null when none is held, there is no such power, or its mark is not where it may
 * be (a fog or a wave off the water). A raid's power put nowhere (`at` absent, today's callers) only spends one.
 */
export function usePowerOf(ctx: Ctx, name: string, at?: PowerAt): PowerUse | null {
  const p = powerNamed(name);
  if (!p || heldOf(ctx, name) <= 0) return null;
  const put = at && [at.x, at.z].every(Number.isFinite) ? at : null;
  if (!put && !p.raid) return null;
  if (put && p.mark.on === 'water' && !water(ctx, put.x, put.z)) return null;
  const line = put && p.mark.kind === 'line' ? lineOf(p, put) : null;
  if (put && p.mark.kind === 'line' && !line) return null;
  const use: PowerUse = { power: name, foes: [], own: [], ruins: [], broke: [] };
  const bag = powersBag(ctx, !p.raid || (put !== null && p.breaks > 0));
  if (p.raid) ctx.s.powers[raidPower(p)]! -= 1;
  else bag.held[name]! -= 1;
  if (put && p.breaks > 0) {
    for (const [id, s] of [...stones(ctx)].sort(([a], [b]) => (a < b ? -1 : 1))) {
      if (Math.hypot(s.x - put.x, s.z - put.z) > p.breaks || bag.broken.includes(id)) continue;
      bag.broken.push(id);
      use.broke.push(id);
    }
  }
  if (put && p.lasts > 0 && p.mark.kind === 'circle') bag.fogs.push({ x: put.x, z: put.z, r: p.mark.r, until: ctx.s.played + p.lasts, late: p.foe.late });
  if (line && p.mark.kind === 'line') {
    const width = p.mark.width;
    const inside = (x: number, z: number): boolean => offLine(line.a, line.b, x, z).d <= width;
    const wet = (x: number, z: number): boolean => water(ctx, x, z);
    for (const f of foesOf(ctx)) {
      if (!f.afloat || !inside(f.x, f.z)) continue;
      for (let i = 0; i < p.foe.hits; i++) strikeFoe(ctx, f.id);
      const to = carryAlong(f, line.ux, line.uz, p.foe.carry, wet);
      moveFoe(ctx, f.id, to.x, to.z, f.heading ?? 0);
      if (p.foe.late > 0) bag.late[f.id] = Math.max(bag.late[f.id] ?? 0, p.foe.late);
      use.foes.push({ id: f.id, to });
    }
    for (const sh of shipsSeen(ctx)) {
      if (!inside(sh.x, sh.z)) continue;
      use.own.push({ key: sh.key, hits: p.own.hits, to: carryAlong(sh, line.ux, line.uz, p.own.carry, wet) });
    }
    const end = line.b;
    if (p.own.ruins > 0 && !water(ctx, end.x, end.z) && ctx.world) {
      for (const [k, b] of ctx.world.blocks) {
        if ((b.kind !== 'dock' && b.kind !== 'stall') || isWorlds(b.seq, ctx.s) || b.ruin) continue;
        if (Math.hypot(keyX(k) - end.x, keyZ(k) - end.z) <= p.own.ruins) use.ruins.push(k);
      }
      use.ruins.sort((a, b) => a - b);
    }
  }
  ctx.emit('changed', null);
  return use;
}

/** Puts `claimStone` on the context and the fogs among the veils (installFighting). */
export function installPowers(ctx: Ctx): void {
  const m = stones(ctx);
  ctx.claimStone = (id, where) => {
    if (typeof id === 'string' && where && [where.x, where.z].every(Number.isFinite)) m.set(id, { x: where.x, z: where.z });
  };
  claimVeils(ctx, 'fog', () => liveFogs(ctx));
}
