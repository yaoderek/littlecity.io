// `?empire=new&ready=iron-city` (World 13): her upgraded fleet before the Iron City's outer wall. By day, at the helm
// of her frigate in the open water west of the city, a galleon, a frigate and another galleon astern (WRITTEN: built at
// a yard she has, each with Hull 3, Guns 3 and Sails 2, as bought at a dock), her bow on the mouth of its harbour: the
// gate towers either side of it, the boom across it, the outer wall's bastions round the lagoon, and over it all the
// city's towers and the Iron Spire. She lies just outside the wall guns' reach (OFF.wall columns off the wall).
//
// `ironScene` is every siege scene's (./iron-fleet.scene.ts, ./iron-breach.scene.ts, ./iron-light.scene.ts): her ships at
// the helm off the city (the Grey Court's `helmScene`: the mist cleared round her and the water lit), the city's mist
// cleared and its water lit as every wonder's scene (../../wonders/world-tree.scene.ts), at a bearing and distance
// from its middle.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { helmScene, type Ups } from '../foes/grey-navy/grey-patrol.scene';

/** Her fleet's upgrades, as bought at a dock: the best she can buy. */
export const IRON_UP: Ups = { hull: 3, guns: 3, sails: 2 };
/** Columns of mist cleared round the city's middle (it is 120 across). */
export const IRON_CLEARED = 96;
/** Where she lies off the city: columns from its middle (its outer wall stands at 47), the bearing (degrees: 0 east, 90 south). */
export const OFF = { wall: 76, bearing: 182 } as const;

/** The city on the chart (its slot's middle; null: not built). */
export function ironCityOf(kit: SceneKit): { x: number; z: number } | null {
  const w = (kit.st.g.plan.wonders ?? []).find((v) => v.id === 'iron-city' && v.built);
  return w ? { x: w.x, z: w.z } : null;
}

/**
 * Her ships at the helm `off` columns from the city's middle at `bearing`, her bow on its middle (or `toward`), by day,
 * the city's mist cleared; `kinds` WRITTEN and upgraded with IRON_UP, the first at her helm. The Iron Fleet's own ships
 * are laid out of the scene's way unless `fleet` (its patrols where the rules lay them). Null: no city, no water.
 */
export function ironScene(kit: SceneKit, id: string, kinds: readonly string[], off: number, bearing: number, o: { toward?: { x: number; z: number }; fleet?: boolean } = {}): { her: { x: number; z: number; heading: number }; look: SceneKit['look']; city: { x: number; z: number } } | null {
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
  void o.fleet;
  return { ...r, city };
}

export default defineScene({
  id: 'iron-city',
  name: 'The Iron City',
  sees: 'By day, at the helm of her frigate with a galleon, a frigate and a galleon astern (all upgraded), off the mouth of the Iron City’s harbour: two gate towers and the boom across the mouth, the outer wall’s bastions round the lagoon, and over it the terraced city, its towers and the Iron Spire with its lighthouse sixty-two levels up.',
  from: 'launch',
  make: (kit) => ironScene(kit, 'iron-city', ['frigate', 'galleon', 'frigate', 'galleon'], OFF.wall, OFF.bearing)?.look ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
