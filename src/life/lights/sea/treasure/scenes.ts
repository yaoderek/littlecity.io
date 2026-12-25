// The treasure hunt's prepared scenes' shared making (Sea 42): the maps before the one wanted found and hauled up by the
// rules' own calls, each laid on this world as the page lays them (./lay.ts by the voyage's ways). Owner: Sea.

// (The scenes' helper, as ../chart/found.ts is: a type of the throwaway empire's kit.)
// eslint-disable-next-line no-restricted-imports
import type { SceneKit } from '@/app/ready/scene';
import { key } from '@/core/grid';
import { enemy } from '@/empire/lights/fighting/foes';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import { createVoyage } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { helmIn } from '@/life/lights/lands/highlands.scene';
import { tellSea } from '../scenes';
import { layLead, laySpot, type LayWorld } from './lay';
import { MAPS, type P } from './maps';
import { clearOf, plot, type Route } from './route';
import treasure, { type Spot, type Treasure } from './treasure.rules';

export interface Upto {
  t: Treasure;
  /** Where the wanted map lies, where its X is, its route from there. */
  lead: P;
  spot: Spot;
  route: Route;
}

/** The hunt as far as `id`: its map waiting to be found (`found` false), or in hand. */
export function huntUpTo(kit: SceneKit, id: string, found: boolean): Upto | null {
  const { st, seed } = kit;
  tellSea(st);
  const t = contentOf(st.e, treasure);
  if (!t) return null;
  // (Sea 46: no map drifts before she has met a town.)
  const met = st.g.plan.towns[0];
  if (met) st.e.meet(met.id);
  const { g } = st, size = g.plan.size, h = g.terrain.height;
  const inside = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size;
  const v = createVoyage({
    plan: g.plan, height: h, material: g.terrain.material, atSea: [],
    field: { look: () => false, seen: () => true, clear: () => true, shore: () => [], glimpsed: () => [], addLight: () => {}, lights: () => [], reaches: () => [] } as never,
    rules: { boat: { repaired: true, seaworthy: true }, finds: () => ({ relit: [], done: [], found: [] }), found: () => {}, relight: () => null, litWater: () => [] } as never,
    wreck: layBeach(g.terrain, g.plan.landing, seed).wreck,
  } as never);
  const w: LayWorld = {
    seed,
    water: (x, z) => inside(x, z) && h[x + z * size] === 0,
    ground: (x, z) => (inside(x, z) ? h[x + z * size]! : 0),
    bare: (x, z) => !g.world.blocks.has(key(x, w.ground(x, z), z)),
    way: v.way,
    home: { x: v.berth.x, z: v.berth.z },
    town: g.plan.towns[0]?.berth ?? null,
    // (The wreckers' sloop is laid by the first tick, after this.)
    foes: [...st.e.foes().filter((f) => enemy(f) && f.armed), ...g.plan.lighthouses.filter((l) => l.n === 4).map((l) => ({ x: l.x, z: l.z, keep: 26 }))],
  };
  let from: P = w.home;
  for (const m of MAPS) {
    const last = m.id === id;
    if (m.lies) {
      const at = layLead(w, m);
      if (!at) return null;
      from = at;
      t.layLead(at);
    }
    // (Its route is worked out from here before it is anyone's: the scene sets her on it.)
    const s = laySpot(w, m, from);
    if (!s) return null;
    if (last && !found) return { t, lead: from, spot: s, route: plot(v.way, from, s.by, s.lie, null, clearOf(w.water))! };
    if (m.lies) t.sail(from.x, from.z);
    t.laySpot(m.id, s);
    if (last) t.guard(m.id);
    if (last) return { t, lead: from, spot: s, route: plot(v.way, from, s.by, s.lie, null, clearOf(w.water))! };
    t.dig(s.lie.x, s.lie.z);
    from = s.lie;
  }
  return null;
}

/** Her at the helm on the route of a map in hand, `share` of the way along, her bow down the line; `off` columns short of the end. */
export function onRoute(kit: SceneKit, u: Upto, at: number): ReturnType<typeof helmIn> {
  const p = u.route.pts[Math.max(0, Math.min(u.route.pts.length - 2, at))]!, q = u.route.pts[Math.min(u.route.pts.length - 1, at + 9)]!;
  u.t.pass(u.route.by.filter((b) => b <= at).length);
  return helmIn(kit, 'treasure', p.x, p.z, q.x, q.z);
}

/** Her at the X itself, her bow to it, its chest in reach of her. */
export function atX(kit: SceneKit, u: Upto): ReturnType<typeof helmIn> {
  const l = u.spot.lie, from = u.route.pts[Math.max(0, u.route.pts.length - 8)]!;
  u.t.pass(u.spot.by.length);
  const look = helmIn(kit, 'treasure', l.x, l.z, u.spot.x, u.spot.z);
  if (!look) return null;
  // (The way she came in is the way she lies: `helmIn` keeps her well off any shore.)
  kit.state.voyage = { x: l.x, z: l.z, heading: headingOf(l.x - from.x, l.z - from.z) };
  return { ...look, x: l.x, z: l.z };
}
