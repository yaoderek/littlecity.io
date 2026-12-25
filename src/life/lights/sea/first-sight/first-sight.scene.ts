// `?empire=new&ready=first-sight` (Sea 31): a wonder's first sight at the helm (./first-sight.ts). Her frigate just inside
// the World Tree's sight, bow on it, by day; every other wonder already seen, so as the helm is taken its look round plays.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { helmScene } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import { slotBox, slotOf } from '@/world/big/chart';
import { sightOf } from './first-sight';

// `firstSightScene` is every first-sight scene's (./first-sight-iron.scene.ts, ./first-sight-great.scene.ts): her frigate
// at the helm by day, just inside a wonder's sight on the side `bearing` (degrees: 0 east, 90 south), her bow on it, only
// her own water cleared; every other wonder seen already, so its look round, and no other, plays as the helm is taken.

/** How far inside its sight she lies (columns). */
export const INSIDE = 8;

export function firstSightScene(kit: SceneKit, id: string, bearing: number, kinds: readonly string[] = ['frigate']): SceneKit['look'] | null {
  const w = (kit.st.g.plan.wonders ?? []).find((v) => v.id === id && v.built);
  const slot = slotOf(id);
  if (!w || !slot) return null;
  const [x0, , x1] = slotBox(slot);
  const off = sightOf(x1 - x0, id) - INSIDE;
  const a = (bearing * Math.PI) / 180;
  const r = helmScene(kit, `first-sight-${id}`, kinds, { x: w.x + Math.cos(a) * off, z: w.z + Math.sin(a) * off }, { x: w.x, z: w.z }, { hull: 1, guns: 1, sails: 1 });
  if (!r) return null;
  kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((v) => v.id).filter((v) => v !== id);
  return r.look;
}

export default defineScene({
  id: 'first-sight',
  name: 'The World Tree, first seen',
  sees: 'At the helm of her frigate by day, just come within sight of the World Tree over the mist ahead: the helm is taken and the view swings out and slowly round the whole tree, its name held up, then back to her.',
  from: 'launch',
  make: (kit) => firstSightScene(kit, 'world-tree', 200) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
