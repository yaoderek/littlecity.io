// Pencil on the ground (discovery-a proposal 8): the little picture over the outline the town draws
// (src/life/lights/shore/pencil.system.ts). Owner: Shore (src/ui/lights). No card, no words: the almanac's
// own small picture of the building, the size of The town asks' thumbnails, resting over the outline's middle
// and fading with it. It never takes a click (the ground under it is built on).

import type { Vec3 } from '@/core/mat4';
import type { LifeStage } from '@/life/api';
import { pencilOn } from '@/life/lights/shore/pencil';
import { key, type CellKey } from '@/core/grid';
import { el } from '../dom';
import { pictureUrl } from '../guide';
import { darkOn } from '@/life/lights/shore/firepool.system';
import { discoveryName } from './names';

export interface PencilPicture {
  readonly el: HTMLElement;
  frame(map: boolean): void;
  dispose(): void;
}

/**
 * `told`: the rules' `pencil()`: told the outline's entry and where (its smallest corner, as a building's
 * anchor is) when it is drawn, and null when it fades, so a building of it made inside pays half as much again.
 */
export function createPencilPicture(stage: LifeStage, worldToScreen: (p: Vec3) => readonly [number, number], told?: (p: { entry: string; at: CellKey } | null) => void): PencilPicture {
  const img = el('img', { attrs: { alt: '', width: '44', height: '33', decoding: 'async', draggable: 'false' } }) as HTMLImageElement;
  // (Home 05: the chip says what the plot is for, and is dim at night: the fire is the brightest thing.)
  const name = el('span', { class: 'lc-pencil-name' });
  const pic = el('div', { class: 'lc-pencil-pic', attrs: { 'data-ui': 'pencil', hidden: '', 'aria-hidden': 'true' } }, [img, name]);
  let entry = '';
  /** The outline last told to the rules ('' none). */
  let toldKey = '';
  const tell = (p: { entry: string; x0: number; z0: number } | null): void => {
    const k = p ? `${p.entry}@${p.x0},${p.z0}` : '';
    if (k === toldKey) return;
    toldKey = k;
    told?.(p ? { entry: p.entry, at: key(p.x0, 0, p.z0) } : null);
  };
  return {
    el: pic,
    frame(map) {
      // (The rules hear of the outline whether or not the picture shows: the map hides only the picture.)
      const drawn = pencilOn(stage);
      tell(drawn && drawn.strength > 0.01 ? drawn : null);
      const p = map ? null : drawn;
      if (!p || p.strength <= 0.01) {
        pic.hidden = true;
        return;
      }
      if (p.entry !== entry) {
        entry = p.entry;
        img.src = pictureUrl(entry);
        name.textContent = discoveryName(entry);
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
      const dark = darkOn(stage);
      pic.style.opacity = String(Math.round(p.strength * (1 - 0.35 * dark) * 100) / 100);
      pic.style.filter = dark > 0.02 ? `brightness(${(1 - 0.6 * dark).toFixed(2)}) saturate(${(1 - 0.4 * dark).toFixed(2)})` : '';
      pic.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%) scale(${k.toFixed(2)})`;
      pic.style.transformOrigin = '50% 100%';
    },
    dispose() {
      pic.remove();
    },
  };
}
