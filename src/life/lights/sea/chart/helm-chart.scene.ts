// `?empire=new&ready=helm-chart` (Sea 26): the helm's small chart. She has just sailed out of home at the helm of her
// frigate, a galleon and a cog of hers astern, 22 columns off her pier and heading out to sea by day; a Red Sails pair
// comes at her from 34 columns off her bow. Bottom left the chart: home's shore and her house behind her, her ships
// as gold dots, the brigs as red ones, the mist beyond what she has seen; it turns as the view does. Escape leaves the helm.

import { defineScene } from '@/app/ready/scene';
import { directionOf } from '@/empire/voyage/sailing';
import { homePier, outward } from '@/life/lights/fighting/fleet/scenes';
import { helmScene } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import { layPairAhead } from '@/life/lights/fighting/foes/red-pair/red-pair.scene';

/** Columns off her pier she is laid, how far the open water out must run, and the pair's distance off her bow. */
export const CHART_SCENE = { off: 22, run: 50, pair: 34 } as const;

export default defineScene({
  id: 'helm-chart',
  name: 'The helm’s small chart',
  sees: 'At the helm of her frigate just out of home by day, a galleon and a cog astern, a Red Sails pair ahead. Bottom left a round chart of the world map turned with the view: home behind her, her ships in gold, the brigs in red, the mist beyond. Escape leaves the helm.',
  from: 'launch',
  make(kit) {
    const pier = homePier(kit.st, kit.seed);
    const out = outward(kit.st, pier.x, pier.z, 8, CHART_SCENE.run) ?? 180;
    const [dx, dz] = directionOf(out);
    const at = { x: pier.x + dx * CHART_SCENE.off, z: pier.z + dz * CHART_SCENE.off };
    const r = helmScene(kit, 'helm-chart', ['frigate', 'galleon', 'cog'], at, { x: pier.x + dx * 90, z: pier.z + dz * 90 }, { hull: 1, guns: 1, sails: 0 });
    if (!r) return kit.look;
    layPairAhead(kit, r.her, CHART_SCENE.pair);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
