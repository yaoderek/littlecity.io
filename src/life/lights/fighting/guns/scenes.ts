// The weapons' and powers' prepared scenes share this (order 08a): seed 7's first boat out on open water, fitted at
// her pier with the long gun and any other weapons asked, and the wreckers' sloop laid where asked, its home water
// round them both. The helm is not taken.
// eslint-disable-next-line no-restricted-imports
import type { FoundSceneDef } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { homePier } from '@/life/lights/fighting/fleet/scenes';
import sloop from '@/life/lights/fighting/foes/sloop/sloop.rules';
import gun from '@/life/lights/sea/acts/gun.rules';
import { fitted, seaSpot } from '@/life/lights/sea/scenes';

type Kit = Parameters<FoundSceneDef['make']>[0];

export interface OutAt {
  /** Her boat. */
  her: { x: number; z: number; heading: number };
  /** The sloop, if laid (open water there). */
  sloop: { x: number; z: number } | null;
  /** Columns along her bow and to her right (starboard) from her. */
  at(ahead: number, right: number): { x: number; z: number };
  water(x: number, z: number): boolean;
}

/**
 * Her boat out with `guns` fitted beside the long gun; the sloop `ahead` columns off her bow and `right` to her
 * right, its bow `turn` degrees from hers (0: running away from her, 180: coming on). Null: no sea found.
 */
export function outWithSloop(kit: Kit, guns: readonly string[], o: { ahead: number; right?: number; turn: number }): OutAt | null {
  const { st, state, seed } = kit;
  fitted(st);
  const pier = homePier(st, seed);
  const lies = { ...pier, helm: false, berth: pier };
  if (guns.length > 0) st.grant({ gold: 2500 * guns.length }); // (a grant makes the Stage's empire again: the gun's rules are asked after it)
  const g = contentOf(st.e, gun);
  g?.fit(lies);
  for (const name of guns) g?.fitGun(name, lies);
  const spot = seaSpot(st, seed, -8, 'out', Math.hypot(o.ahead, o.right ?? 0) + 4);
  if (!spot) return null;
  state.voyage = { x: spot.x, z: spot.z, heading: spot.heading };
  const height = st.g.terrain.height;
  const water = (x: number, z: number): boolean => {
    const cx = Math.floor(x), cz = Math.floor(z);
    return cx >= 0 && cz >= 0 && cx < EMPIRE_SIZE && cz < EMPIRE_SIZE && height[cx + cz * EMPIRE_SIZE] === 0;
  };
  const [fx, fz] = directionOf(spot.heading);
  const at = (ahead: number, right: number): { x: number; z: number } => ({ x: spot.x + fx * ahead - fz * right, z: spot.z + fz * ahead + fx * right });
  const p = at(o.ahead, o.right ?? 0);
  const mid = { x: (spot.x + p.x) / 2, z: (spot.z + p.z) / 2 };
  let laid: OutAt['sloop'] = null;
  if (water(p.x, p.z)) {
    contentOf(st.e, sloop)?.lay('scene', p.x, p.z, (spot.heading + o.turn) % 360, { ...mid, r: 26 });
    laid = p;
  }
  return { her: spot, sloop: laid, at, water };
}

/** The camera on her and the sloop. */
export const lookAt = (out: OutAt, look: Kit['look']): Kit['look'] =>
  out.sloop ? { x: (out.her.x + out.sloop.x) / 2, z: (out.her.z + out.sloop.z) / 2, zoom: 2.4, on: 'boat' } : look;
