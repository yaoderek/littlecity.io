// The first night's spars, offered (discovery-a proposal 5). Owner: Shore (src/ui/lights).
//
// In the dark the wreck's spars on the sand are hard to find: the jobs' own small paper hand (the same
// drawing, the same size: src/empire/jobs/hand.ts) sits over the one nearest the fire while any are left
// and somebody is free to fetch it. A tap on it is a tap on the spar. One hand, never more.

import type { Vec3 } from '@/core/mat4';
import { HAND_SVG } from '@/empire/jobs/hand';
import '@/empire/jobs/jobs.css';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { sparsOf } from '@/life/lights/shore/night';
import { el } from '../dom';

export interface SparHand {
  readonly el: HTMLElement;
  frame(map: boolean): void;
  dispose(): void;
}

export function createSparHand(stage: LifeStage, worldToScreen: (p: Vec3) => readonly [number, number]): SparHand {
  const b = el('button', { class: 'lc-job-hand', attrs: { type: 'button', 'data-ui': 'spar-hand', hidden: '', 'aria-label': t('Throw this spar on the fire') } });
  b.innerHTML = HAND_SVG;
  let spar: number | null = null;
  b.addEventListener('pointerdown', (e) => e.stopPropagation());
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    if (spar !== null) sparsOf(stage)?.tap(spar);
  });
  return {
    el: b,
    frame(map) {
      const src = sparsOf(stage);
      const list = map || !src ? [] : src.list();
      const f = src?.fire() ?? null;
      if (!list.length || !f) {
        b.hidden = true;
        spar = null;
        return;
      }
      const near = [...list].sort((a, c) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(c.x - f.x, c.z - f.z))[0]!;
      spar = near.i;
      const [x, y] = worldToScreen([near.x, near.y + 0.12, near.z]);
      b.hidden = false;
      b.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    },
    dispose() {
      b.remove();
    },
  };
}
