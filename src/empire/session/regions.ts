// The regions held (design 9.5): a small record for each region near the focus, its land, its world
// and, for an island close enough to be drawn in full, its plans. Owner: Session.
//
// Nothing here runs all at once. `step()`, called once a frame, does one piece of work at most, the
// nearest region first: makes a region's land and world (as the chart makes it, or as the player
// left it), or works out an island's shape, or its dressing. Plans are kept until the region's world
// changes, which happens only while it is the focus (`keep()` takes the focus region's newest).
//
// Regions further than DROP rings from the focus are let go (made again when the player comes back).

import type { Terrain, World } from '@/core/world';
import { dressingRules, resolveShape, type ResolveOptions } from '@/resolve/index';
import { withoutRuinedDressing } from '@/resolve/ruins';
import type { ReadyPlans } from '@/resolve/staged';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { REGION, SEA_REGIONS, type Chart, type EmpireState, type RegionId, type SeaRegion } from '../api';
import { gxOf, gzOf, regionId, regionStart } from '../chart';
import { loadWorld } from './ledger';

/** A region as it now stands: its saved world over the chart's land, or as the chart makes it. */
export function regionNow(chart: Chart, state: EmpireState, id: RegionId): { world: World; terrain: Terrain; unreadable?: true } {
  const made = regionStart(chart, id);
  const saved = state.regions[id]?.world;
  if (!saved) return made;
  try {
    return { world: loadWorld(saved), terrain: made.terrain };
  } catch (e) {
    // Never lose what was built: shown as the chart makes it, and the record is never written again.
    console.error(`empire: region ${id} could not be read`, e);
    return { ...made, unreadable: true };
  }
}

/** Rings round the focus whose land is held and given to the view. */
export const HOLD = 5;
/** Rings round the focus whose islands get plans (drawn in full). */
export const PLANS = 2;
/** Rings beyond which a held region is let go. */
export const DROP = HOLD + 1;

export interface HeldRegion {
  readonly id: RegionId;
  /** The island as the chart makes it (the world's reshaped land goes over it). */
  terrain: Terrain;
  world: World;
  /** Land on it worth resolving (not a bare skerry). */
  readonly island: boolean;
  /** Its shape alone, while the dressing is still to come. */
  shape: ShapePlan | null;
  plans: ReadyPlans | null;
  /** Changes whenever its land or plans do. */
  version: number;
}

export interface Regions {
  /** A region now, made at once if it is not held yet (its plans are left to step()). */
  get(id: RegionId): HeldRegion;
  /** Whether a region is held. */
  has(id: RegionId): boolean;
  /** The region's plans, worked out now if they are not yet (a change of focus that could not wait). */
  plansNow(id: RegionId): ReadyPlans | null;
  /** The focus region's newest world and plans (when it is left, and as the player builds). */
  keep(id: RegionId, world: World, plans: { shape: ShapePlan; dressing: DressingPlan | null } | null): void;
  /** One piece of work, nearest the focus first. False when there was nothing to do. */
  step(focus: RegionId): boolean;
  /** Every held region but the focus, nearest first, for the view (render space: the focus's corner is the origin). */
  sea(focus: RegionId): SeaRegion[];
  /** Bumped whenever sea() would give something new. */
  readonly version: number;
  /** How many are held. */
  readonly size: number;
}

const ruined = (w: World): boolean => {
  for (const b of w.blocks.values()) if ((b.ruin ?? 0) > 0) return true;
  return false;
};

/** Chebyshev distance in regions. */
export const ringsApart = (a: RegionId, b: RegionId): number => Math.max(Math.abs(gxOf(a) - gxOf(b)), Math.abs(gzOf(a) - gzOf(b)));

/** Regions within `rings` of a region, nearest first (ring by ring, then by straight distance). */
export function around(focus: RegionId, rings: number): RegionId[] {
  const fx = gxOf(focus), fz = gzOf(focus);
  const out: { id: RegionId; d: number }[] = [];
  for (let gz = Math.max(0, fz - rings); gz <= Math.min(SEA_REGIONS - 1, fz + rings); gz++)
    for (let gx = Math.max(0, fx - rings); gx <= Math.min(SEA_REGIONS - 1, fx + rings); gx++) {
      const ring = Math.max(Math.abs(gx - fx), Math.abs(gz - fz));
      out.push({ id: regionId(gx, gz), d: ring * 1000 + Math.hypot(gx - fx, gz - fz) });
    }
  out.sort((a, b) => a.d - b.d || a.id - b.id);
  return out.map((o) => o.id);
}

export function createRegions(opts: { chart: Chart; state: () => Readonly<EmpireState>; resolve?: ResolveOptions }): Regions {
  const held = new Map<RegionId, HeldRegion>();
  const resolve = opts.resolve ?? {};
  let version = 0;
  /** The focus the order below was made for, and that order. */
  let orderFor = -1;
  let order: RegionId[] = [];
  /** Where step() got to in `order`: everything before it needs nothing more. */
  let cursor = 0;

  const make = (id: RegionId): HeldRegion => {
    const now = regionNow(opts.chart, opts.state() as EmpireState, id);
    const island = opts.chart.regions[id]!.bounty !== 'skerry' || now.world.blocks.size > 0 || (now.world.terrainEdits?.size ?? 0) > 0;
    const r: HeldRegion = { id, terrain: now.terrain, world: now.world, island, shape: null, plans: null, version: 1 };
    held.set(id, r);
    version++;
    cursor = 0;
    return r;
  };
  const dress = (r: HeldRegion, shape: ShapePlan): ReadyPlans => {
    const rules = dressingRules(shape, resolve);
    return { shape, rules, dressing: withoutRuinedDressing(shape, rules) };
  };

  const api: Regions = {
    get: (id) => held.get(id) ?? make(id),
    has: (id) => held.has(id),
    plansNow(id) {
      const r = api.get(id);
      if (!r.island) return null;
      if (!r.plans) {
        r.shape ??= resolveShape(r.world, r.terrain, resolve);
        r.plans = dress(r, r.shape);
        r.version++;
        version++;
      }
      return r.plans;
    },
    keep(id, world, plans) {
      const r = api.get(id);
      const changed = r.world !== world;
      r.world = world;
      if (plans && plans.shape.world === world) {
        r.shape = plans.shape;
        // The dressing the game showed. Where nothing is ruined it is the rules' own plan; where something is,
        // the rules' plan is not known here, and step() works it out again.
        r.plans = plans.dressing && !ruined(world) ? { shape: plans.shape, dressing: plans.dressing, rules: plans.dressing } : null;
      } else if (changed) {
        r.shape = null;
        r.plans = null;
      }
      (r as { island: boolean }).island = r.island || world.blocks.size > 0 || (world.terrainEdits?.size ?? 0) > 0;
      r.version++;
      version++;
      cursor = 0;
    },
    step(focus) {
      if (orderFor !== focus) {
        orderFor = focus;
        order = around(focus, HOLD);
        cursor = 0;
        for (const id of [...held.keys()]) if (ringsApart(id, focus) > DROP) held.delete(id);
        version++;
      }
      for (; cursor < order.length; cursor++) {
        const id = order[cursor]!;
        if (id === focus) continue;
        const r = held.get(id);
        if (!r) {
          make(id);
          return true;
        }
        if (!r.island || ringsApart(id, focus) > PLANS) continue;
        if (!r.shape) {
          r.shape = resolveShape(r.world, r.terrain, resolve);
          return true;
        }
        if (!r.plans) {
          r.plans = dress(r, r.shape);
          r.version++;
          version++;
          return true;
        }
      }
      return false;
    },
    sea(focus) {
      const fx = gxOf(focus) * REGION, fz = gzOf(focus) * REGION;
      const out: SeaRegion[] = [];
      for (const id of orderFor === focus ? order : around(focus, HOLD)) {
        if (id === focus) continue;
        const r = held.get(id);
        if (!r) continue;
        out.push({
          id,
          offset: [gxOf(id) * REGION - fx, gzOf(id) * REGION - fz],
          terrain: r.terrain,
          plans: r.plans ? { shape: r.plans.shape, dressing: r.plans.dressing } : null,
          version: r.version,
          ...(opts.chart.regions[id]!.bounty === 'snow' ? { snow: true } : {}),
        });
      }
      return out;
    },
    get version() {
      return version;
    },
    get size() {
      return held.size;
    },
  };
  return api;
}
