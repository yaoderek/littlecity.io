// `?empire=new&ready=iron-city` (World 13): her upgraded fleet before the Iron City's outer wall. By day, at the helm
// of her frigate in the open water west of the city, a galleon, a frigate and another galleon astern (WRITTEN: built at
// a yard she has, each with Hull 3, Guns 3 and Sails 2, as bought at a dock), her bow on the mouth of its harbour: the
// gate towers either side of it, the boom across it, the outer wall's bastions round the lagoon, and over it all the
// city's towers and the Iron Spire. She lies just outside the wall guns' reach; the Iron Fleet's squadrons are at the
// far ends of their routes.
//
// `ironScene` is every siege scene's (./iron-fleet.scene.ts, ./iron-breach.scene.ts, ./iron-light.scene.ts): her ships at
// the helm off the city (the Grey Court's `helmScene`: the mist cleared round her and the water lit), the city's mist
// cleared and its water lit as every wonder's scene (../../wonders/world-tree.scene.ts), at a bearing and distance
// from its middle. `breakIron` WRITES the city broken as she would have broken it (its guns' cannons and the storey
// under each rubble, the boom's timbers rubble) and the siege's bag to match.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { wonderOf } from '@/world/big/wonders';
import { packRuin } from '@/world/damage';
import { boomCells, ironRing } from '../../wonders/iron-city.plan';
import { helmScene, type Ups } from '../foes/grey-navy/grey-patrol.scene';
import ironFleet from '../foes/iron-fleet/iron-fleet.rules';
import type { IronPart } from './iron-guns';

/** Her fleet's upgrades, as bought at a dock: the best she can buy. */
export const IRON_UP: Ups = { hull: 3, guns: 3, sails: 2 };
/** Columns of mist cleared round the city's middle (it is 120 across). */
export const IRON_CLEARED = 100;
/** Where she lies off the city: columns from its middle (its outer wall stands at 47), the bearing (degrees: 0 east, 90 south). */
export const OFF = { wall: 76, bearing: 204 } as const;
/** Her fleet in the siege scenes: her frigate at the helm, then astern. */
export const HER_FLEET = ['frigate', 'galleon', 'frigate', 'galleon'] as const;

/** The city on the chart (its slot's middle and corner; null: not built). */
export function ironCityOf(kit: SceneKit): { x: number; z: number; x0: number; z0: number } | null {
  const w = (kit.st.g.plan.wonders ?? []).find((v) => v.id === 'iron-city' && v.built);
  return w ? { x: w.x, z: w.z, x0: w.box[0], z0: w.box[1] } : null;
}

/**
 * Her ships at the helm `off` columns from the city's middle at `bearing`, her bow on its middle (or `toward`), by day,
 * the city's mist cleared; `kinds` WRITTEN and upgraded with IRON_UP, the first at her helm. The Iron Fleet's squadrons
 * are sent to the far ends of their routes unless `fleet`. Null: no city, no water.
 */
export function ironScene(kit: SceneKit, id: string, kinds: readonly string[], off: number, bearing: number, o: { toward?: { x: number; z: number }; fleet?: boolean } = {}): { her: { x: number; z: number; heading: number }; look: SceneKit['look']; city: { x: number; z: number; x0: number; z0: number } } | null {
  const city = ironCityOf(kit);
  if (!city) return null;
  const a = (bearing * Math.PI) / 180;
  const at = { x: city.x + Math.cos(a) * off, z: city.z + Math.sin(a) * off };
  const r = helmScene(kit, id, kinds, at, o.toward ?? city, IRON_UP);
  if (!r) return null;
  const { st } = kit;
  st.field.look(city.x, city.z, IRON_CLEARED);
  st.e.addSeaLight({ id: 'wonder:iron-city', x: city.x, z: city.z, reach: IRON_CLEARED });
  st.look();
  if (!o.fleet) contentOf(st.e, ironFleet)?.stand();
  return { ...r, city };
}

/** The city's cannons of these parts (chart cells). */
function cannonsOf(city: { x0: number; z0: number }, parts: readonly IronPart[]): { x: number; y: number; z: number }[] {
  const w = wonderOf('iron-city');
  if (!w) return [];
  return w.blocks
    .filter(([c, b]) => b.kind === 'cannon' && parts.includes(ironRing(keyX(c as CellKey), keyZ(c as CellKey))))
    .map(([c]) => ({ x: city.x0 + keyX(c as CellKey), y: keyY(c as CellKey), z: city.z0 + keyZ(c as CellKey) }));
}

/**
 * WRITTEN: the city as she would have broken it: each cannon of `parts` and the storey under it rubble (found, not
 * standing), and with `boom` its timbers rubble and the siege's bag saying so (seen, the boom down, the stores given).
 * `but`: the `n` of the inner ring nearest a point are left standing.
 */
export function breakIron(kit: SceneKit, parts: readonly IronPart[], boom: boolean, but?: { x: number; z: number; n: number }): void {
  const { st } = kit;
  const city = ironCityOf(kit);
  if (!city) return;
  const rubble = packRuin({ stage: 3, cause: 'blast' });
  const far = (g: { x: number; z: number }): number => Math.hypot(g.x + 0.5 - but!.x, g.z + 0.5 - but!.z);
  const left = but ? cannonsOf(city, ['inner']).sort((p, q) => far(p) - far(q)).slice(0, but.n) : [];
  for (const g of cannonsOf(city, parts)) {
    if (left.some((l) => l.x === g.x && l.z === g.z)) continue;
    st.b.edit({ type: 'setRuin', cell: key(g.x, g.y, g.z), ruin: rubble });
    st.b.edit({ type: 'setRuin', cell: key(g.x, g.y - 1, g.z), ruin: rubble });
  }
  if (boom) for (const c of boomCells()) st.b.edit({ type: 'setRuin', cell: key(city.x0 + c.x, 0, city.z0 + c.z), ruin: rubble });
  const s = st.e.snapshot() as Record<string, unknown> & { content: Record<string, unknown> };
  s.content['iron-city'] = { seen: true, boom, stores: boom, treasury: false };
  st.e = st.fresh(s);
  st.look();
}

export default defineScene({
  id: 'iron-city',
  name: 'The Iron City',
  sees: 'By day, at the helm of her frigate with a galleon, a frigate and a galleon astern (all upgraded), off the mouth of the Iron City’s harbour: two gate towers and the boom across the mouth, the outer wall’s bastions round the lagoon, and over it the terraced city, its towers and the Iron Spire with its lighthouse sixty-two levels up. Sail in: the gate’s guns open first.',
  from: 'launch',
  make: (kit) => ironScene(kit, 'iron-city', HER_FLEET, OFF.wall, OFF.bearing)?.look ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
