// `?empire=new&ready=iron-high-guns` (Fighting 35): the Iron City's highest guns, to be aimed at and hit. By day at the
// helm of her frigate with her upgraded fleet astern, inside the lagoon close under the inner ring (the gate broken and
// the boom blown apart, WRITTEN: `breakIron`; the walls' squadron sunk), lying along the lagoon with the inner wall's
// bastions over her on her beam and ahead. The cursor over a gun raises her own: the arc goes through it, and a click hits it.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import ironFleet, { FLEET } from '../foes/iron-fleet/iron-fleet.rules';
import { breakIron, HER_FLEET, ironScene } from './iron-city.scene';
import { layInside } from './iron-light.scene';

/** Where she lies: columns from the city's middle (the inner guns stand at about 23, her long gun reaches 15), the bearing. */
export const UNDER = { off: 34, bearing: 191 } as const;

export default defineScene({
  id: 'iron-high-guns',
  name: 'The Iron City’s high guns',
  sees: 'By day at the helm of her frigate inside the Iron City’s lagoon, her fleet astern, the inner ring’s bastions high over her. Lay the cursor on a gun up there: her own guns rise to it, the arc goes through it, and a click strikes it. Nothing is too high.',
  from: 'launch',
  make(kit) {
    breakIron(kit, ['gate'], true);
    const r = ironScene(kit, 'iron-high-guns', HER_FLEET, UNDER.off, UNDER.bearing);
    if (!r) return kit.look;
    const walls = FLEET.squadrons[0]!;
    contentOf(kit.st.e, ironFleet)?.lay('walls', { route: walls.route.map(([x, z]) => ({ x, z })), berth: { x: walls.berth[0], z: walls.berth[1] }, ships: [] });
    const a = (UNDER.bearing * Math.PI) / 180;
    const at = { x: r.city.x + Math.cos(a) * UNDER.off, z: r.city.z + Math.sin(a) * UNDER.off };
    return layInside(kit, 'iron-high-guns', at, (x, z) => headingOf(-(r.city.z - z), r.city.x - x)) ?? r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
