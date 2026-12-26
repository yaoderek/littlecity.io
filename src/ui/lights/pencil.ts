// Pencil on the ground (discovery-a proposal 8): the little picture over the outline the town draws
// (src/life/lights/shore/pencil.system.ts). Owner: Shore (src/ui/lights). No card: the logbook's own small
// picture of the building, the size of The town asks' thumbnails, resting over the outline's middle and
// fading with it, with its name (Home 05) and what it brings made in the plot (Home 05d: the sheet's number
// with the plot's half as much again, so the chip and the Blocks that fly agree). It never takes a click
// (the ground under it is built on).

import type { Vec3 } from '@/core/mat4';
import type { LifeStage } from '@/life/api';
import { pencilOn } from '@/life/lights/shore/pencil';
import { key, type CellKey } from '@/core/grid';
import { el } from '../dom';
import { pictureUrl } from '../guide';
import { darkOn } from '@/life/lights/shore/firepool.system';
import lines from './logbook.lines';
import { blockIcon } from './block-icon';
import { discoveryName } from './names';

/** (Platform 31) Shows or hides an element, writing the DOM only when that changes (most frames it does not). */
function hide(el: HTMLElement, hidden: boolean): void {
  if (el.hidden !== hidden) el.hidden = hidden;
}

export interface PencilPicture {
  readonly el: HTMLElement;
  frame(map: boolean): void;
  dispose(): void;
}

/**
 * `told`: the rules' `pencil()`: told the outline's entry and where (its smallest corner, as a building's
 * anchor is) when it is drawn, and null when it fades, so a building of it made inside pays half as much again.
 */
export function createPencilPicture(
  stage: LifeStage,
  worldToScreen: (p: Vec3) => readonly [number, number],
  told?: (p: { entry: string; at: CellKey } | null) => void,
  /** The Blocks the building brings made in its plot, from the rules (null: not known, nothing said). */
  pays?: (entry: string) => number | null,
): PencilPicture {
  const img = el('img', { attrs: { alt: '', width: '44', height: '33', decoding: 'async', draggable: 'false' } }) as HTMLImageElement;
  // (Home 05: the chip says what the plot is for, and is dim at night: the fire is the brightest thing.)
  const name = el('span', { class: 'lc-pencil-name' });
  const payText = el('span');
  const pay = el('span', { class: 'lc-pencil-pay', attrs: { hidden: '' } }, [el('span', { html: blockIcon('lc-pencil-block'), attrs: { 'aria-hidden': 'true' } }), payText]);
  const pic = el('div', { class: 'lc-pencil-pic', attrs: { 'data-ui': 'pencil', hidden: '', 'aria-hidden': 'true' } }, [img, name, pay]);
  let entry = '';
  /** What the chip says it pays, and frames since the rules were asked (asked again now and then: the first shape made changes it). */
  let paid: number | null = null, asked = 0;
  const askPay = (): void => {
    asked = 0;
    const n = pays?.(entry) ?? null;
    if (n === paid) return;
    paid = n;
    hide(pay, n === null);
    if (n !== null) {
      payText.textContent = lines.line('logbook.pay-blocks', { n });
      pay.dataset.pay = String(n);
    }
  };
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
      // (Slice 04b) Begun: the plot's picture and its tag go with its outline.
      if (!p || p.strength <= 0.01 || p.started) {
        hide(pic, true);
        return;
      }
      if (p.entry !== entry) {
        entry = p.entry;
        img.src = pictureUrl(entry, true);
        name.textContent = discoveryName(entry);
        pic.dataset.entry = entry;
        askPay();
      }
      else if (++asked >= 90) askPay();
      const [x, y] = worldToScreen([(p.x0 + p.x1 + 1) / 2, p.y + 0.35, (p.z0 + p.z1 + 1) / 2]);
      // Never bigger than the outline it stands for: drawn smaller from far off, and not at all once the
      // outline is a speck (the picture would cover the town).
      const a = worldToScreen([p.x0, p.y, p.z0]), b = worldToScreen([p.x1 + 1, p.y, p.z1 + 1]);
      const wide = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const k = Math.min(1, wide / 60);
      if (k < 0.45) {
        hide(pic, true);
        return;
      }
      hide(pic, false);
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
