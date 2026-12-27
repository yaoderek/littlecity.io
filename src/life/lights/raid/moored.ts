// The ships lying by the town as a raid sets out (Fighting 26b): the columns a longship keeps clear of, on her way
// in and where she beaches. Every craft on the water as the voyage lists it (her fleet, the trader), the fishing boats, and her first
// boat at her berth, which the voyage lists only at the helm. Owner: Fighting.

import { columnIndex, SIZE_X, SIZE_Z } from '@/core/grid';
import { hullOf, type HullBox } from '@/empire/voyage/sailing';
import { wreckBox } from '@/empire/voyage/wreck';
import type { LifeStage } from '@/life/api';
import type { ShapePlan } from '@/resolve/plan';
import { findsOf } from '../finds/finds';
import { seaOf } from '../sea/show';
import { townsOf } from '../towns/show';

/** Water a longship's oars need between her and a ship lying there (columns). */
export const MOORED_ROOM = 0.8;

/** Every column whose middle is within `room` of one of these hulls. */
export function hullColumns(hulls: readonly HullBox[], room = MOORED_ROOM): number[] {
  const out = new Set<number>();
  for (const h of hulls) {
    const a = (h.heading * Math.PI) / 180, sx = Math.sin(a), cz = Math.cos(a);
    const along = h.long / 2 + room, across = h.beam / 2 + room, r = Math.hypot(along, across);
    for (let z = Math.max(0, Math.floor(h.z - r)); z <= Math.min(SIZE_Z - 1, Math.floor(h.z + r)); z++)
      for (let x = Math.max(0, Math.floor(h.x - r)); x <= Math.min(SIZE_X - 1, Math.floor(h.x + r)); x++) {
        const dx = x + 0.5 - h.x, dz = z + 0.5 - h.z;
        if (Math.abs(dx * sx + dz * cz) <= along && Math.abs(dx * cz - dz * sx) <= across) out.add(columnIndex(x, z));
      }
  }
  return [...out];
}

/** (Platform 37) The columns the shipwrecks near (x, z) lie on: a longship rowed straight through one by the town. */
export function wreckColumns(shape: ShapePlan, finds: readonly { id: string; kind?: string; x: number; z: number }[], x: number, z: number): number[] {
  const { terrain, world } = shape;
  return hullColumns(finds.filter((f) => f.kind === 'wreck' && Math.hypot(f.x - x, f.z - z) < 90).map((f) => wreckBox(terrain.height, SIZE_X, f, world.seed)));
}
/** The same, of the finds on this stage. */
export const wrecksBy = (stage: LifeStage, shape: ShapePlan, x: number, z: number): number[] => wreckColumns(shape, findsOf(stage)?.finds ?? [], x, z);

/** The columns under every ship lying (or sailing) by the town now. */
export function mooredColumns(stage: LifeStage): number[] {
  const v = seaOf(stage)?.voyage;
  if (!v || typeof v.afloat !== 'function') return [];
  const hulls: (HullBox & { what: string })[] = v.afloat();
  if (v.repaired && !hulls.some((h) => h.what === 'first')) {
    const [long, beam] = hullOf('first');
    hulls.push({ what: 'first', x: v.first.x, z: v.first.z, heading: v.first.heading, long, beam });
  }
  // (Her town's two fishing boats lie at their places off the shore while they are out.)
  const show = townsOf(stage);
  const [long, beam] = hullOf('dinghy');
  if (show?.pierLife?.()?.fishers) for (const f of show.fishers ?? []) hulls.push({ what: 'fisher', ...f, long, beam });
  return hullColumns(hulls);
}
