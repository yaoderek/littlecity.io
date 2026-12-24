// Where the wonders' prepared scenes begin (Slice 06): her frigate at the helm by day, just inside a wonder's sight on the side
// of home, her bow on it; every other wonder seen already.
import { slotOf } from '@/world/big/chart';
import { firstSightScene } from '../../sea/first-sight/first-sight.scene';

type SceneKit = Parameters<typeof firstSightScene>[0];

/** The chart's middle, about where home is. */
const HOME = { x: 384, z: 384 } as const;

export function metScene(kit: SceneKit, id: string, turn = 0, kinds?: readonly string[]): SceneKit['look'] {
  const s = slotOf(id)!, home = (Math.atan2(HOME.z - s.z, HOME.x - s.x) * 180) / Math.PI;
  // (`turn`: another side of it, where nobody lies in wait.)
  // (The nearest side to home's that has the water.)
  for (const off of [0, 20, -20, 40, -40, 60, -60, 90, -90]) {
    const look = firstSightScene(kit, id, home + turn + off, kinds);
    if (look) return look;
  }
  return kit.look;
}
