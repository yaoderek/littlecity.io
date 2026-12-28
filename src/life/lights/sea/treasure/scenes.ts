// The treasure hunt's prepared scenes' shared making (Sea 42): the maps before the one wanted found and hauled up by the
// rules' own calls, each laid on this world as the page lays them (./lay.ts by the voyage's ways). Owner: Sea.

// (The scenes' helper, as ../chart/found.ts is: a type of the throwaway empire's kit.)
// eslint-disable-next-line no-restricted-imports
import type { SceneKit } from '@/app/ready/scene';
import { key } from '@/core/grid';
import { SLOTS } from '@/world/big/chart';
import { TOWERS } from '@/world/big/towers';
import { enemy } from '@/empire/lights/fighting/foes';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import { createVoyage } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { helmIn } from '@/life/lights/lands/highlands.scene';
import { tellSea } from '../scenes';
import { layLead, laySpot, type LayWorld } from './lay';
import { MAPS, type P } from './maps';
import treasure, { type Spot, type Treasure } from './treasure.rules';

export interface Upto {
  t: Treasure;
  /** Where the wanted map drifts, where its X is, the way from the one to the other. */
  lead: P;
  spot: Spot;
  way: readonly P[];
}

/** The hunt as far as `id`: its map waiting to be found (`found` false), or in hand. */
export function huntUpTo(kit: SceneKit, id: string, found: boolean): Upto | null {
  const { st, seed } = kit;
  tellSea(st);
  const t = contentOf(st.e, treasure);
  if (!t) return null;
  // (Sea 46: no map drifts before she has met a town.)
  const town = st.g.plan.towns[0];
  if (!town) return null;
  st.e.meet(town.id);
  const { g } = st, size = g.plan.size, h = g.terrain.height;
  const inside = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size;
  const v = createVoyage({
    plan: g.plan, height: h, material: g.terrain.material, atSea: [],
    field: { look: () => false, seen: () => true, clear: () => true, shore: () => [], glimpsed: () => [], addLight: () => {}, lights: () => [], reaches: () => [] } as never,
    rules: { boat: { repaired: true, seaworthy: true }, finds: () => ({ relit: [], done: [], found: [] }), found: () => {}, relight: () => null, litWater: () => [] } as never,
    wreck: layBeach(g.terrain, g.plan.landing, seed).wreck,
  } as never);
  const home = { x: v.berth.x, z: v.berth.z };
  // From off the first town outward, each hunt from the last one's X, what she sailed through explored.
  const been: P[] = [home, town.berth];
  const world = (her: P, to: P | null): LayWorld => ({
    seed,
    water: (x, z) => inside(x, z) && h[x + z * size] === 0,
    ground: (x, z) => (inside(x, z) ? h[x + z * size]! : 0),
    bare: (x, z) => !g.world.blocks.has(key(x, h[x + z * size]!, z)),
    way: v.way,
    seen: (x, z) => st.field.seen(x, z) || been.some((p) => Math.hypot(p.x - x, p.z - z) < SEEN),
    home, her, to,
    pace: PACE,
    shuns: [...st.e.foes().filter((f) => enemy(f) && f.armed).map((f) => ({ x: f.x, z: f.z, keep: f.armed!.reach + 13 })), ...g.plan.lighthouses.map((l) => ({ x: l.x, z: l.z, keep: 26 })), ...SLOTS.filter((w) => w.guarded).map((w) => ({ x: w.x, z: w.z, keep: w.across / 2 + 45 })), ...TOWERS.map((w) => ({ x: w.x, z: w.z, keep: 44 }))],
  });
  const away = (a: P, b: P): P => ({ x: (b.x - a.x) / (Math.hypot(b.x - a.x, b.z - a.z) || 1), z: (b.z - a.z) / (Math.hypot(b.x - a.x, b.z - a.z) || 1) });
  let her: P = town.berth, to = away(home, her);
  for (const m of MAPS) {
    let lead = her;
    if (m.how) {
      // (Whatever way there is room ahead.)
      for (let k = 0; k < 12; k++) {
        const a = Math.atan2(to.z, to.x) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.5, at = layLead(world(her, { x: Math.cos(a), z: Math.sin(a) }));
        if (!at) continue;
        lead = at;
        break;
      }
      t.layLead(lead);
    }
    been.push(lead);
    const s = laySpot(world(lead, to), m), way = s && v.way(lead, s.lie);
    if (!s || !way) return null;
    if (m.id === id && !found) return { t, lead, spot: s, way };
    if (m.how) t.sail(lead.x, lead.z);
    t.laySpot(m.id, s);
    if (m.id === id) {
      t.guard(m.id);
      return { t, lead, spot: s, way };
    }
    t.dig(s.lie.x, s.lie.z);
    been.push(...way.filter((_, i) => i % 12 === 0));
    to = away(lead, s.lie);
    her = s.lie;
  }
  return null;
}
/** Columns she has explored round where she has been, and her pace, in a scene. */
const SEEN = 24, PACE = 3.6;

/** Her at the X itself, her bow to it, its chest in reach of her. */
export function atX(kit: SceneKit, u: Upto): ReturnType<typeof helmIn> {
  const l = u.spot.lie, from = u.way[Math.max(0, u.way.length - 9)]!;
  const look = helmIn(kit, 'treasure', l.x, l.z, u.spot.x, u.spot.z);
  if (!look) return null;
  // (The way she came in is the way she lies: `helmIn` keeps her well off any shore.)
  kit.state.voyage = { x: l.x, z: l.z, heading: headingOf(l.x - from.x, l.z - from.z) };
  return { ...look, x: l.x, z: l.z };
}
