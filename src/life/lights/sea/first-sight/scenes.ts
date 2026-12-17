// The first-sight scenes' one helper (Sea 31): her frigate at the helm by day, just inside a wonder's sight on the
// side `bearing` (degrees: 0 east, 90 south), her bow on it, only her own water cleared, so the wonder stands over the
// mist ahead of her as she first sees it. Every other wonder is seen already (so its look round, and no other, plays
// as the helm is taken). Null: no such wonder, or no water there.

import type { SceneKit } from '@/app/ready/scene';
import { helmScene } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import { slotBox, slotOf } from '@/world/big/chart';
import { sightOf } from './first-sight';

/** How far inside its sight she lies (columns). */
export const INSIDE = 8;

export function firstSightScene(kit: SceneKit, id: string, bearing: number): SceneKit['look'] | null {
  const w = (kit.st.g.plan.wonders ?? []).find((v) => v.id === id && v.built);
  const slot = slotOf(id);
  if (!w || !slot) return null;
  const [x0, , x1] = slotBox(slot);
  const off = sightOf(x1 - x0) - INSIDE;
  const a = (bearing * Math.PI) / 180;
  const r = helmScene(kit, `first-sight-${id}`, ['frigate'], { x: w.x + Math.cos(a) * off, z: w.z + Math.sin(a) * off }, { x: w.x, z: w.z }, { hull: 1, guns: 1, sails: 1 });
  if (!r) return null;
  kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((v) => v.id).filter((v) => v !== id);
  return r.look;
}
