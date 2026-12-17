// `?empire=new&ready=lineup-helm` (Look 02): her ships as she sees them from her helm. Her line laid
// (`lineup`'s, the wind from astern, every sail drawing), and her fitted first boat lying twelve columns off
// its middle, her bow toward it: the helm taken, the line stands across her bow.
import { defineScene, type FoundSceneDef, type SceneKit } from '@/app/ready/scene';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { fitted } from '@/life/lights/sea/scenes';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import type { LineupGroup } from './lineup.rules';
import { HELM_ROOM, layLineup } from './lineup.scene';

/** Columns off the line's middle that she lies. */
const OFF = 12;

/** Lays `group`'s line and her boat off it, her bow toward it (shared with ./lineup-helm-foes.scene.ts). */
export function helmOn(kit: SceneKit, group: LineupGroup): ReturnType<FoundSceneDef['make']> {
    fitted(kit.st);
    const at = layLineup(kit, group, 'full', HELM_ROOM);
    if (!at) return kit.look;
    const { solid } = solidOf(EMPIRE_SIZE, kit.st.g.terrain.height, []);
    for (const side of [1, -1]) {
      const x = at.x, z = at.z + side * OFF;
      const heading = headingOf(0, -side);
      if (!hullFits(solid, x, z, heading)) continue;
      kit.state.voyage = { x, z, heading };
      return { x, z, zoom: 2.4, on: 'boat' };
    }
    return { x: at.x, z: at.z, zoom: 2.2 };
}

export default defineScene({
  id: 'lineup-helm',
  name: 'Her ships seen from the helm',
  sees: 'At the helm of her first boat, the line of her ships across her bow, sails full.',
  from: 'voyage',
  make: (kit) => helmOn(kit, 'hers'),
  up: (lc) => void lc.sea?.takeHelm(),
});
