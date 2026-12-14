// `?empire=new&ready=hulk-sinks`: the gun scene played on until the hulk sinks (Platform 09b, for measuring the
// sinking's frames). The helm is taken as the page is up, and the gun fires at the hulk whenever it may, as a
// player clicking "Fire" would: three hits and she goes down in front of the camera, her timber afloat.

import { defineScene } from '@/app/ready/scene';
import gunScene from '@/life/lights/fighting/foes/hulk/hulk.scene';
import { contentOf } from '@/empire/lights/shared/content';
import gun from '@/life/lights/sea/acts/gun.rules';
import hulk from '@/life/lights/fighting/foes/hulk/hulk.rules';

/** How often the gun is tried (ms), and for how long at most (ms). */
const TRY_MS = 400;
const FOR_MS = 40_000;

export default defineScene({
  id: 'hulk-sinks',
  name: 'The hulk sinks',
  sees: 'The gun scene with the helm taken: the gun fires at the hulk whenever it is loaded, three hits and she sinks in front of the camera.',
  from: 'voyage',
  make: (kit) => gunScene.make(kit),
  up(lc) {
    lc.sea?.takeHelm();
    const started = performance.now();
    const shoot = (): void => {
      const e = (lc as { lights?: object }).lights;
      const h = e ? contentOf(e, hulk) : null;
      if (!e || !h || performance.now() - started > FOR_MS) return;
      if (h.sunk > 0) return void ((globalThis as { __stall?: unknown[] }).__stall ??= []).push(['sunk', performance.now()]);
      lc.sea?.takeHelm();
      const g = contentOf(e, gun);
      if (h.id && g && g.state(h.id) === 'fire') {
        g.fire(h.id);
        ((globalThis as { __stall?: unknown[] }).__stall ??= []).push(['fire', performance.now(), h.taken]);
      }
      setTimeout(shoot, TRY_MS);
    };
    setTimeout(shoot, TRY_MS);
  },
});
