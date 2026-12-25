// What the mood's scenes share (Neighbours 10): her at the helm off the first town, her gun fitted. Shell code's helper: it
// works on the throwaway empire's Stage (src/app/lights-ready.ts). Owner: Neighbours.

// eslint-disable-next-line no-restricted-imports -- a scene is shell code; the Stage is a type only
import type { Stage } from '@/app/lights-ready';
import { keyX, keyY, keyZ } from '@/core/grid';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

export interface Off {
  x: number;
  z: number;
  heading: number;
}

/** `off` columns off the first town's pier, out from it; `side`: her side to it, her guns bearing; else her bow. */
export function offTown(st: Stage, off: number, side = false): Off | null {
  const town = st.g.plan.towns?.[0];
  if (!town) return null;
  const atSea: number[] = [];
  for (const c of st.g.world.blocks.keys()) if (keyY(c) === 0) atSea.push(keyX(c) + keyZ(c) * EMPIRE_SIZE);
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, atSea);
  const bx = town.berth.x + 0.5, bz = town.berth.z + 0.5, out = Math.atan2(bz - town.z, bx - town.x);
  for (const d of [off, off - 1.5, off + 1.5])
    for (const turn of [0, 15, -15, 30, -30, 45, -45, 60, -60, 90, -90]) {
      const a = out + (turn * Math.PI) / 180, x = bx + Math.cos(a) * d, z = bz + Math.sin(a) * d;
      const heading = (headingOf(bx - x, bz - z) + (side ? 90 : 0)) % 360;
      if (hullFits(solid, x, z, heading)) return { x, z, heading };
    }
  return null;
}

/** WRITTEN: how the first town stands with her (`mem`: what it remembers: src/empire/lights/neighbours/bag.ts), met and talked to. */
export function stands(st: Stage, standing: number, mem?: Record<string, unknown>): string | null {
  const id = st.g.plan.towns?.[0]?.id;
  if (!id) return null;
  const snap = st.e.snapshot() as { played: number; towns: Record<string, { met: boolean; standing: number }>; content: Record<string, { towns?: Record<string, Record<string, unknown>> }> };
  Object.assign((snap.towns[id] ??= { met: true, standing }), { met: true, standing });
  const bag = (snap.content['@neighbours'] ??= {}), towns = (bag.towns ??= {});
  towns[id] = { ...towns[id], hailed: true, ...(mem ? { mem: { wrongs: 0, last: 0, sore: false, due: null, came: 0, deals: 0, thanks: 'none', aid: 'none', ...mem } } : {}) };
  st.e = st.fresh(snap);
  st.look();
  return id;
}
