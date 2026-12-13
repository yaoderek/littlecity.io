// (Home 06b) At the Flag the town has a name. Owner: Guide.
//
// The rules keep no name for the player's town, so it is the interface's: drawn from the world's own list of
// town names (src/world/big/towns.ts, proper names, the same in every language) by the world's seed, never one
// a survivor town of this world carries. The same world always gives the same name, so nothing is saved.
// As the banner nears the top of the pole the name is written over it a letter at a time, in the pencil
// lettering a Discovery's name is written in (almanac.css `.lc-ground-name`); it stays through the cheer and
// the quiet after, then fades.

import type { Vec3 } from '@/core/mat4';
import { TOWN_NAMES } from '@/world/big/towns';
import { el } from '../../dom';

/** The town's name for this world. */
export function townName(seed: number, taken: readonly string[] = []): string {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  for (let i = 0; i < TOWN_NAMES.length; i++) {
    const name = TOWN_NAMES[(h + i) % TOWN_NAMES.length]!;
    if (!taken.includes(name)) return name;
  }
  return TOWN_NAMES[h % TOWN_NAMES.length]!;
}

/** The name begins this far through the banner's climb, a letter every LETTER_MS, and stays STAY_MS after the moment. */
export const NAME_FROM = 0.55, LETTER_MS = 120, STAY_MS = 14000;

/** How many letters of the name are written `ms` after the banner began to climb (`raise`: the climb's length, ms). */
export function lettersAt(ms: number, raise: number, n: number): number {
  return Math.max(0, Math.min(n, Math.floor((ms - raise * NAME_FROM) / LETTER_MS) + 1));
}

export interface FlagName {
  readonly el: HTMLElement;
  /** Once a frame: the Flag's moment now (src/life/lights/flag.system.ts `flagOn`), or null. */
  frame(moment: { phase: string | null; at: { x: number; z: number; level: number; top: number } | null } | null, map: boolean): void;
  dispose(): void;
}

export function createFlagName(o: { name(): string; worldToScreen(p: Vec3): readonly [number, number]; raise: number }): FlagName {
  const root = el('div', { class: 'lc-ground-name lc-flag-name', attrs: { 'data-ui': 'flag-name', 'data-ui-keep': '', hidden: '' } });
  let from: number | null = null;
  let over: number | null = null;
  let top: Vec3 | null = null;
  let spans: HTMLElement[] = [];
  return {
    el: root,
    frame(moment, map) {
      const t0 = performance.now();
      const at = moment?.at ?? null;
      if (at && (moment?.phase === 'raise' || moment?.phase === 'cheer')) {
        if (from === null) {
          // (Come upon in the cheer, after a reload: the whole name at once.)
          from = moment.phase === 'raise' ? t0 : t0 - o.raise * 1000;
          const name = o.name();
          spans = [...name].map((ch) => el('span', { text: ch }));
          for (const s of spans) s.style.opacity = '0';
          root.replaceChildren(...spans);
          root.setAttribute('aria-label', name);
          root.classList.remove('lc-flag-name-out');
        }
        over = null;
        top = [at.x, at.top + 0.25, at.z];
      } else if (from !== null) {
        over ??= t0;
        if (t0 - over > STAY_MS) root.classList.add('lc-flag-name-out');
        if (t0 - over > STAY_MS + 1200) {
          from = null;
          over = null;
          top = null;
          root.hidden = true;
        }
      }
      if (from === null || !top || map) {
        if (!root.hidden) root.hidden = true;
        return;
      }
      const n = lettersAt(t0 - from, o.raise * 1000, spans.length);
      for (let i = 0; i < spans.length; i++) spans[i]!.style.opacity = i < n ? '1' : '0';
      const [x, y] = o.worldToScreen(top);
      root.hidden = false;
      root.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
    },
    dispose() {
      root.remove();
    },
  };
}
