// The word F has at the helm of a boat with a job of her own (Sea 43, ./special.ts), standing over what it is done to: the hurt
// ship, the wreck below, or her. A click does it too. On a phone the thumb's button says it (../touch). Owner: Sea.

import { SEA_Y } from '@/core/grid';
import { goldText } from '@/life/lights/frame/numbers';
import type { Empire } from '@/empire/lights-api';
import { actTag, setHow, shakeTag, tagWords } from '../../tag/tag';
import { specialOf, type Special } from './special';
import lines from './special.lines';

export interface SpecialTag {
  /** F: does it. False: she has no such job, or nothing to do it to. */
  press(): boolean;
  now(): Special | null;
  /** Each frame: `her` at the helm (null: nobody is); `see` a point's place on the screen. */
  step(her: { kind: string; x: number; z: number } | null, see: (p: [number, number, number]) => readonly [number, number]): void;
}

export function mountSpecial(layer: HTMLElement, empire: Empire, touch: boolean, tooDear: (short: number) => void): SpecialTag {
  let cur: Special | null = null, shown = '';
  const press = (): boolean => {
    if (!cur) return false;
    if (!cur.press()) {
      shakeTag(tag);
      if (cur.short) tooDear(cur.short);
    }
    return true;
  };
  const tag = actTag({ ui: 'sea-special', how: 'f', act: () => void press() });
  layer.appendChild(tag);
  return {
    press,
    now: () => cur,
    step(her, see) {
      cur = her && specialOf(empire, her.kind, her);
      const hidden = !cur || touch;
      if (tag.hidden !== hidden) tag.hidden = hidden;
      if (!cur || !her || hidden) return;
      const key = `${cur.name}|${cur.n ?? ''}|${cur.price ?? ''}|${cur.can}`;
      if (key !== shown) {
        shown = key;
        tagWords(tag, '', cur.price ? lines.line('special.lift-for', { gold: goldText(cur.price) }) : lines.line(`special.${cur.name}`, { n: cur.n ?? 0 }));
        setHow(tag, 'f', cur.can);
      }
      const at = cur.at ?? her, [x, y] = see([at.x, SEA_Y + (cur.at ? 1.2 : cur.name === 'surface' ? 3.1 : 1.9), at.z]);
      tag.style.transform = `translate(${Math.round(Math.max(60, Math.min(layer.clientWidth - 60, x)))}px, ${Math.round(Math.max(90, Math.min(layer.clientHeight - 150, y)))}px)`;
    },
  };
}
