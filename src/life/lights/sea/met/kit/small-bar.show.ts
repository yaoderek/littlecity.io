// A small foe's bar (Sea 36): a few pips over it, only once it is hurt. The great foes have the one wide bar at the top of the
// screen (../../../fighting/bar); these are seen, hurt and gone, and it stays with them.
import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import gun from '@/life/lights/sea/acts/gun.rules';
import { eyeToScreen } from '@/life/lights/sea/eye';
import { seaOf } from '@/life/lights/sea/show';
import { appView } from '@/life/lights/view';
import type { EyePose } from '@/render/api';
import './small-bar.css';

/** Whose foes, and how high over the water it hangs. */
const OVER: Readonly<Record<string, number>> = { sharks: 1.1, crab: 2.9, manta: 1.3, 'ghost-ship': 5.6 };
interface State {
  stage: LifeStage;
  bars: Map<string, { el: HTMLElement; sig: string }>;
}
export default defineSystem<State>({
  id: 'lights.sea.small-bar',
  order: 48,
  create: (ctx) => ({ stage: ctx.stage, bars: new Map() }),
  update(st) {
    const e = empireOf(st.stage), g = e ? contentOf(e, gun) : null, view = appView(), eye = (view?.getEyeCamera?.() as EyePose | null | undefined) ?? null;
    const layer = typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('[data-ui="sea"]');
    const on = new Set<string>();
    if (g && eye && layer && view?.canvas && seaOf(st.stage)?.voyage.helm) {
      const w = view.canvas.clientWidth, h = view.canvas.clientHeight;
      for (const f of g.foes()) {
        const over = OVER[f.owner];
        if (over === undefined || f.taken < 1) continue;
        const p = eyeToScreen(eye, [f.x, SEA_Y + over, f.z], w, h);
        if (!p || p[0] < 10 || p[1] < 10 || p[0] > w - 10 || p[1] > h - 10) continue;
        on.add(f.id);
        let b = st.bars.get(f.id);
        if (!b?.el.isConnected) {
          const el = document.createElement('div');
          el.className = 'lc-small-bar';
          el.dataset.ui = 'small-bar';
          layer.appendChild(el);
          st.bars.set(f.id, (b = { el, sig: '' }));
        }
        const sig = `${f.hits}:${f.taken}`;
        if (b.sig !== sig) {
          b.sig = sig;
          b.el.replaceChildren(...Array.from({ length: f.hits }, (_, i) => {
            const pip = document.createElement('i');
            if (i < f.hits - f.taken) pip.className = 'on';
            return pip;
          }));
        }
        b.el.style.transform = `translate(${Math.round(p[0])}px, ${Math.round(p[1])}px) translate(-50%, -50%)`;
      }
    }
    for (const [id, b] of st.bars) {
      if (on.has(id)) continue;
      b.el.remove();
      st.bars.delete(id);
    }
  },
  dispose(st) {
    for (const b of st.bars.values()) b.el.remove();
    st.bars.clear();
  },
});
