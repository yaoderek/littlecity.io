// `?empire=new&ready=reticle` (Fighting 19): her reticle, reloading. The gun's scene (../foes/hulk/hulk.scene.ts: her
// first boat out on lit water with her gun fitted, a burnt longship adrift), the hulk laid 10 columns off her starboard
// bow where the helm's view sees it, the helm taken, and
// one ball already fired a little short of the hulk as the page comes up: a big splash there, and her reticle's ticks
// filling one by one as the crew loads; loaded, it pulses and its centre lights. Laid on the hulk and fired: the hit.

import { defineScene } from '@/app/ready/scene';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import gun from '@/life/lights/sea/acts/gun.rules';
import { openOf } from '../fleet/scenes';
import hulkRules from '../foes/hulk/hulk.rules';
import gunScene from '../foes/hulk/hulk.scene';

/** How far short of the hulk the first ball falls (columns, toward her); where the hulk lies (columns ahead, degrees off her bow). */
export const RETICLE_SCENE = { short: 2.5, ahead: 7, off: 28 } as const;

export default defineScene({
  id: 'reticle',
  name: 'Her reticle, reloading',
  sees: 'Her first boat at the helm on lit water, her gun fitted, a burnt hulk adrift off her bow; a ball just fired falls short in a tall splash, and her reticle’s ring of ticks fills one by one as the crew loads, then pulses, its centre lit: loaded. Laid on the hulk and fired: the hit.',
  from: 'voyage',
  make(kit) {
    const look = gunScene.make(kit);
    // The hulk laid off her starboard bow instead of her beam: before her in the helm's view.
    const v = kit.state.voyage as { x?: number; z?: number; heading?: number } | undefined;
    if (!v || v.x === undefined || v.z === undefined || v.heading === undefined) return look;
    const open = openOf(kit.st);
    for (const off of [RETICLE_SCENE.off, -RETICLE_SCENE.off, 0]) {
      const [fx, fz] = directionOf((v.heading + off + 360) % 360);
      const x = v.x + fx * RETICLE_SCENE.ahead, z = v.z + fz * RETICLE_SCENE.ahead;
      if (!open(x, z)) continue;
      contentOf(kit.st.e, hulkRules)?.lay(x, z, (v.heading + 75) % 360);
      return { x: (v.x + x) / 2, z: (v.z + z) / 2, zoom: 2.4, on: 'boat' };
    }
    return look;
  },
  up(lc) {
    lc.sea?.takeHelm();
    const e = (lc as unknown as { lights?: Empire | null }).lights;
    const g = e ? contentOf(e, gun) : null;
    const b = lc.sea?.boat();
    const hulk = g?.foes().find((f) => f.owner === 'hulk');
    if (!g || !b || !hulk) return;
    g.her({ x: b.x, z: b.z, heading: 0, craft: { kind: 'first', ship: null } });
    const d = Math.hypot(hulk.x - b.x, hulk.z - b.z) || 1;
    g.fireAt({ x: hulk.x - ((hulk.x - b.x) / d) * RETICLE_SCENE.short, z: hulk.z - ((hulk.z - b.z) / d) * RETICLE_SCENE.short });
  },
});
