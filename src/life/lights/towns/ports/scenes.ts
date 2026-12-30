// The prepared scenes of the far sea's ports (World 26): her ship at the helm before one, its waters seen. Owner: World.

// (A type only, gone when built: the scene files' helper.)
// eslint-disable-next-line no-restricted-imports
import type { SceneKit } from '@/app/ready/scene';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { headingOf } from '@/empire/voyage/sailing';
import { contentOf } from '@/empire/lights/shared/content';
import { inTheDay } from '@/life/lights/fighting/day';
import fleet from '@/life/lights/fighting/fleet/fleet.rules';
import { nearPlace } from '@/world/big/near-places';

/** She has talked to the town already, and has the gold for its trader. */
export function known(kit: SceneKit, id: string, gold = 6000): void {
  const { st } = kit, snap = st.e.snapshot();
  (snap as { gold: number }).gold = gold;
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

/** Her frigate (or another ship) at the helm there, in place of her first boat (after `before`); `level`: of each of its upgrades. */
export function aboard(kit: SceneKit, kind: 'frigate' | 'galleon' | 'cog', look: SceneKit['look'], level = 0): SceneKit['look'] {
  const { st, state } = kit, s = st.e.snapshot() as unknown as { sea?: { up?: Record<string, unknown> }; ships: { id: number; kind: string; state: string; startedAt: number; yard: string; route: string | null }[]; nextShip?: number };
  const id = Math.max(0, ...s.ships.map((x) => x.id)) + 1, { x, z, heading } = state.voyage as { x: number; z: number; heading: number };
  s.ships.push({ id, kind, state: 'idle', startedAt: 0, yard: s.ships[0]?.yard ?? '', route: null });
  s.nextShip = id + 1;
  if (level && s.sea) (s.sea.up ??= {})[String(id)] = { hull: level, guns: level, sails: level };
  st.e = st.fresh(s as unknown as Parameters<typeof st.fresh>[0]);
  st.look();
  state.voyage = { craft: id, ships: { [String(id)]: { x, z, heading } } };
  contentOf(st.e, fleet)?.lay(id, x, z, heading);
  return look;
}
