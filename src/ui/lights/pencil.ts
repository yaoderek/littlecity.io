// Pencil on the ground (discovery-a proposal 8): the little picture over the outline the town draws
// (src/life/lights/shore/pencil.system.ts). Owner: Shore (src/ui/lights). No card, no words: the almanac's
// own small picture of the building, the size of The town asks' thumbnails, resting over the outline's middle
// and fading with it. It never takes a click (the ground under it is built on).

import type { Vec3 } from '@/core/mat4';
import type { LifeStage } from '@/life/api';
import { pencilOn } from '@/life/lights/shore/pencil';
import { el } from '../dom';
import { pictureUrl } from '../guide';

export interface PencilPicture {
  readonly el: HTMLElement;
  frame(map: boolean): void;
  dispose(): void;
}

export function createPencilPicture(stage: LifeStage, worldToScreen: (p: Vec3) => readonly [number, number]): PencilPicture {
  const img = el('img', { attrs: { alt: '', width: '44', height: '33', decoding: 'async', draggable: 'false' } }) as HTMLImageElement;
  const pic = el('div', { class: 'lc-pencil-pic', attrs: { 'data-ui': 'pencil', hidden: '', 'aria-hidden': 'true' } }, [img]);
  let entry = '';
  return {
    el: pic,
    frame(map) {
      const p = map ? null : pencilOn(stage);
      if (!p || p.strength <= 0.01) {
        pic.hidden = true;
        return;
      }
      if (p.entry !== entry) {
        entry = p.entry;
        img.src = pictureUrl(entry);
        pic.dataset.entry = entry;
      }
      const [x, y] = worldToScreen([(p.x0 + p.x1 + 1) / 2, p.y + 0.35, (p.z0 + p.z1 + 1) / 2]);
      // Never bigger than the outline it stands for: drawn smaller from far off, and not at all once the
      // outline is a speck (the picture would cover the town).
      const a = worldToScreen([p.x0, p.y, p.z0]), b = worldToScreen([p.x1 + 1, p.y, p.z1 + 1]);
      const wide = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const k = Math.min(1, wide / 60);
      if (k < 0.45) {
        pic.hidden = true;
        return;
      }
      pic.hidden = false;
      pic.style.opacity = String(Math.round(p.strength * 100) / 100);
      pic.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%) scale(${k.toFixed(2)})`;
      pic.style.transformOrigin = '50% 100%';
    },
    dispose() {
      pic.remove();
    },
  };
}
