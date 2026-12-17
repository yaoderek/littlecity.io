// `?empire=new&ready=reticle` (Fighting 19): her reticle, reloading. The gun's scene (../foes/hulk/hulk.scene.ts: her
// first boat out on lit water with her gun fitted, a burnt longship adrift 9 columns off her beam), the helm taken, and
// one ball already fired a little short of the hulk as the page comes up: a big splash there, and her reticle's ticks
// filling one by one as the crew loads; loaded, it pulses and its centre lights. Laid on the hulk and fired: the hit.

import { defineScene } from '@/app/ready/scene';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import gun from '@/life/lights/sea/acts/gun.rules';
import gunScene from '../foes/hulk/hulk.scene';

/** How far short of the hulk the first ball falls (columns, toward her). */
export const RETICLE_SCENE = { short: 2.5 } as const;

export default defineScene({
  id: 'reticle',
  name: 'Her reticle, reloading',
  sees: 'Her first boat at the helm on lit water, her gun fitted, a burnt hulk adrift off her beam; a ball just fired falls short in a tall splash, and her reticle’s ring of ticks fills one by one as the crew loads, then pulses, its centre lit: loaded. Laid on the hulk and fired: the hit.',
  from: 'voyage',
  make: (kit) => gunScene.make(kit),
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
