// The prepared scenes of the far sea's ports (World 26): her ship at the helm before one, its waters seen. Owner: World.

// (A type only, gone when built: the scene files' helper.)
// eslint-disable-next-line no-restricted-imports
import type { SceneKit } from '@/app/ready/scene';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { headingOf } from '@/empire/voyage/sailing';
import { inTheDay } from '@/life/lights/fighting/day';
import { nearPlace } from '@/world/big/near-places';

/** She has talked to the town already, and has the gold for its trader. */
export function known(kit: SceneKit, id: string): void {
  const { st } = kit, snap = st.e.snapshot();
  (snap as { gold: number }).gold = 6000;
  st.e = st.fresh(snap);
  neighboursOf(st.e).hail(id);
  st.look();
}

/** She lies at (x, z) of the port's own map, her bow toward (tx, tz) of it. */
export function before(kit: SceneKit, id: string, [x, z]: readonly [number, number], [tx, tz]: readonly [number, number]): SceneKit['look'] {
  inTheDay(kit.state);
  const { st, state } = kit, t = st.g.plan.towns.find((q) => q.id === id), at = t?.laid?.[0];
  if (!t || !at) return kit.look;
  const mid = nearPlace(at.kind).across / 2, seen = mid * 1.5 + 14;
  st.field.look(Math.round(at.x + mid), Math.round(at.z + mid), seen);
  st.e.addSeaLight({ id: `hail:${t.id}`, x: at.x + mid, z: at.z + mid, reach: seen });
  st.look();
  // (A wonder whose waters reach here has been met: its own film does not begin over the port's.)
  state.seaWondersSeen = (st.g.plan.wonders ?? []).filter((w) => Math.hypot(w.x - at.x - mid, w.z - at.z - mid) < 160).map((w) => w.id);
  state.voyage = { x: at.x + x, z: at.z + z, heading: headingOf(tx - x, tz - z) };
  return { x: at.x + x, z: at.z + z, zoom: 2.2, on: 'boat' };
}
