// The raids' own boats among the ships on the water (Sea 37, Derek 2026-12-22: "Raiders will also phase through other
// ships"). A raid's longship and its rowing boats (red-sails, gold-thieves, torchmen, an assault's landing) sail ways
// laid for them (src/life/raid/raid.ts); here each keeps off every other hull by the Keeper every ship on a lane has
// (src/empire/voyage/keepoff.ts), and is a hull itself for the others to keep off.

import { Keeper } from '@/empire/voyage/keepoff';
import { HULL_GAP, type Afloat, type HullBox } from '@/empire/voyage/sailing';
import { hullsNear, mayLie } from '@/empire/lights/fighting/hulls';
import type { Raid, SeaKeep } from '@/life/raid/raid';
import type { Vessel } from '@/life/raid/vessel';

const names = new WeakMap<Vessel, string>();
let named = 0;
const nameOf = (v: Vessel): string => {
  let n = names.get(v);
  if (!n) names.set(v, (n = `raider:${++named}`));
  return n;
};
const degrees = (yaw: number): number => ((((yaw * 180) / Math.PI + 180) % 360) + 360) % 360;
const mid = (v: Vessel): number => (v.hull.bow + v.hull.stern) / 2;
/** A vessel's hull as a rectangle, its origin at (x, z). */
const boxOf = (v: Vessel, x = v.x, z = v.z, yaw = v.yaw): HullBox => ({ x: x + Math.sin(yaw) * mid(v), z: z + Math.cos(yaw) * mid(v), heading: degrees(yaw), long: v.length, beam: 2 * v.hull.halfBeam });

/** The vessels of the raids going on, as hulls on the water (not one sunk, in the Hand, or lying on the land). */
export function raidHulls(raids: readonly Raid[]): Afloat[] {
  const out: Afloat[] = [];
  for (const r of raids) for (const v of r.vessels) if (v.sink < 0.5 && !v.aground && !v.held && r.atSea(v)) out.push({ what: nameOf(v), ...boxOf(v) });
  return out;
}

/** How a raid's vessels keep off `hulls()` (every hull on the water, theirs too). */
export function seaKeep(hulls: () => readonly Afloat[]): SeaKeep {
  const keepers = new WeakMap<Vessel, { at: unknown; length: number; k: Keeper }>();
  return {
    along(v, at, length, s, want, dt) {
      const m = mid(v);
      const lane = (q: number): { x: number; z: number; heading: number } => {
        const p = at(q);
        return { x: p.x + Math.sin(p.yaw) * m, z: p.z + Math.cos(p.yaw) * m, heading: degrees(p.yaw) };
      };
      // (Not on its way yet: a boat behind another, beyond the mist.)
      if (want <= 0) return { s: want, ...at(0) };
      let h = keepers.get(v);
      // (A new way: in, then out.)
      if (!h || h.length !== length || Math.abs(h.k.s - s) > 0.5) keepers.set(v, (h = { at, length, k: new Keeper(v.length, 2 * v.hull.halfBeam, lane, Math.max(0, s), degrees(v.yaw)) }));
      const me = boxOf(v);
      const now = h.k.step(lane, length, want, dt, hullsNear(hulls(), nameOf(v), me, 14), null, 3);
      const yaw = ((now.heading - 180) * Math.PI) / 180;
      return { s: now.s, x: now.x - Math.sin(yaw) * m, z: now.z - Math.cos(yaw) * m, yaw };
    },
    may: (v, x, z, yaw) => mayLie(boxOf(v), boxOf(v, x, z, yaw), hullsNear(hulls(), nameOf(v), boxOf(v), 4), HULL_GAP),
  };
}
