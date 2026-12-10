// A discovery's name, written beside the building (design 7.3; CONTRACTS Stage 1). Owner: Interface.
//
// The town plays the discovery (src/life/lights/discovery.system.ts) and says, through `labelsOn(stage)`,
// which names are being written where and for how long; here they are drawn with the plain game's unlock
// words' look (../unlock.ts, `lc-unlock` in ui.css): "Discovered!" over the building's name, following the
// town as the view moves, gone when the town's label is.

import type { Vec3 } from '@/core/mat4';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { labelsOn, type TownLabel } from '@/life/lights/discovery.system';
import { el } from '../dom';
import { entryOf } from './words';

export interface DiscoveryNames {
  readonly el: HTMLElement;
  /** Once a frame: new names appear, old ones go, all follow the town. */
  frame(): void;
  /** The entries whose names are showing (tests, the console). */
  showing(): string[];
  dispose(): void;
}

export function createDiscoveryNames(stage: LifeStage, worldToScreen: (p: Vec3) => readonly [number, number]): DiscoveryNames {
  const layer = el('div', { class: 'lc-unlocks', attrs: { 'data-ui': 'discoveries' } });
  const shown = new Map<TownLabel, HTMLElement>();
  const place = (l: TownLabel, node: HTMLElement, row: number): void => {
    const [x, y] = worldToScreen([l.x, l.y, l.z]);
    const w = node.offsetWidth, h = node.offsetHeight;
    const W = layer.clientWidth || window.innerWidth;
    const H = layer.clientHeight || window.innerHeight;
    const left = Math.min(Math.max(8, x - w / 2), Math.max(8, W - w - 8));
    // Clear of the discovery's ring of stars over the building.
    const top = Math.min(Math.max(8, y - h - 58 - row * (h + 6)), Math.max(8, H - h - 8));
    node.style.transform = `translate(${left.toFixed(0)}px, ${top.toFixed(0)}px)`;
  };
  return {
    el: layer,
    frame() {
      const labels = labelsOn(stage);
      const live = new Set(labels);
      for (const [l, node] of shown) {
        if (!live.has(l)) {
          node.remove();
          shown.delete(l);
        }
      }
      labels.forEach((l, row) => {
        let node = shown.get(l);
        if (!node) {
          const name = entryOf(l.entry)?.name ?? l.entry;
          node = el('div', { class: 'lc-unlock', attrs: { 'data-ui': 'discovery', 'data-entry': l.entry } }, [
            el('strong', { text: t('Discovered!') }),
            el('span', { text: name }),
          ]);
          // The words fade over the label's own life (the unlock's keyframes, stretched to it).
          node.style.animationDuration = `${Math.max(0.5, l.life).toFixed(2)}s`;
          node.style.pointerEvents = 'none';
          shown.set(l, node);
          layer.append(node);
        }
        place(l, node, row);
      });
    },
    showing: () => [...shown.keys()].map((l) => l.entry),
    dispose() {
      for (const node of shown.values()) node.remove();
      shown.clear();
      layer.remove();
    },
  };
}
