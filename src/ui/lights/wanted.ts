// "Hands wanted" over each board the town puts up by a shut building (Round A, proposal 3; the Work owner's
// boards, src/life/lights/work/shut.system.ts `wantedOn`). Owner: Interface. Small ink lettering on the paper
// glow the passing lines use, standing on the board's top; not on the map, nor from so far off that the board
// is a speck. It never takes a click.

import type { Vec3 } from '@/core/mat4';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { wantedOn } from '@/life/lights/work/shut.system';
import { el } from '../dom';

/** The lettering shows only close up (a column this many pixels across): at the town's usual zoom the painted board says it, and words over every board are clutter. */
export const WANTED_FROM_PX = 56;

export interface WantedWords {
  readonly el: HTMLElement;
  frame(map: boolean): void;
  dispose(): void;
}

export function createWantedWords(stage: LifeStage, worldToScreen: (p: Vec3) => readonly [number, number]): WantedWords {
  const root = el('div', { class: 'lc-wanted', attrs: { 'data-ui': 'hands-wanted', 'aria-hidden': 'true' } });
  const tags = new Map<string, HTMLElement>();
  return {
    el: root,
    frame(map) {
      const boards = map ? [] : wantedOn(stage);
      const seen = new Set<string>();
      for (const b of boards) {
        const [x, y] = worldToScreen([b.x, b.y, b.z]);
        const [x1, y1] = worldToScreen([b.x + 1, b.y, b.z]);
        if (!Number.isFinite(x) || Math.hypot(x1 - x, y1 - y) < WANTED_FROM_PX) continue;
        seen.add(b.key);
        let tag = tags.get(b.key);
        if (!tag) {
          tag = el('span', { class: 'lc-wanted-tag', text: t('Hands wanted') });
          tags.set(b.key, tag);
          root.append(tag);
        }
        tag.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
      }
      for (const [k, tag] of tags)
        if (!seen.has(k)) {
          tag.remove();
          tags.delete(k);
        }
    },
    dispose() {
      root.remove();
    },
  };
}
