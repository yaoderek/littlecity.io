// (Home 06b) At the Flag the town has a name. Owner: Guide.
//
// The rules keep no name for the player's town, so it is the interface's: drawn from the world's own list of
// town names (src/world/big/towns.ts, proper names, the same in every language) by the world's seed, never one
// a survivor town of this world carries. The same world always gives the same name, so nothing is saved.
// As the banner nears the top of the pole the name is written under it a letter at a time (Home 06b2: under the
// cloth, beside the pole on the banner's side, clear of both), in the pencil lettering a Discovery's name is
// written in (almanac.css `.lc-ground-name`); once whole it holds HOLD_MS and goes. From then on it is the
// heading of the almanac's sheet (../almanac.ts).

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

/** The name begins this far through the banner's climb, a letter every LETTER_MS; whole, it holds HOLD_MS and fades over FADE_MS. */
export const NAME_FROM = 0.55, LETTER_MS = 120, HOLD_MS = 6000, FADE_MS = 1200;
/** The name keeps this far from the pole and from the cloth's hem (px). */
const GAP = 9;

/** How many letters of the name are written `ms` after the banner began to climb (`raise`: the climb's length, ms). */
export function lettersAt(ms: number, raise: number, n: number): number {
  return Math.max(0, Math.min(n, Math.floor((ms - raise * NAME_FROM) / LETTER_MS + 1e-6) + 1));
}

/** When the whole name has been written and held, `ms` after the banner began to climb: it goes. */
export function nameOver(ms: number, raise: number, n: number): boolean {
  return ms >= raise * NAME_FROM + (n - 1) * LETTER_MS + HOLD_MS;
}

/**
 * Where the name is written on the screen: under the cloth, on the banner's side of the pole. `hem` is the
 * cloth's lower edge at the pole and `fly` at its free end (px). The name's near edge keeps GAP from the pole,
 * its top GAP under the lower of the two (the free end droops).
 */
export function nameAt(hem: readonly [number, number], fly: readonly [number, number]): { x: number; y: number; side: 'left' | 'right' } {
  const side = fly[0] < hem[0] ? 'left' : 'right';
  return { x: Math.round(hem[0] + (side === 'left' ? -GAP : GAP)), y: Math.round(Math.max(hem[1], fly[1]) + GAP), side };
}

export interface FlagMomentNow {
  phase: string | null;
  at: { hem: readonly [number, number, number]; fly: readonly [number, number, number] } | null;
}

export interface FlagName {
  readonly el: HTMLElement;
  /** Once a frame: the Flag's moment now (src/life/lights/flag.system.ts `flagOn`), or null. */
  frame(moment: FlagMomentNow | null, map: boolean): void;
  dispose(): void;
}

export function createFlagName(o: { name(): string; worldToScreen(p: Vec3): readonly [number, number]; raise: number }): FlagName {
  const root = el('div', { class: 'lc-ground-name lc-flag-name', attrs: { 'data-ui': 'flag-name', 'data-ui-keep': '', hidden: '' } });
  let from: number | null = null;
  let hem: Vec3 | null = null;
  let fly: Vec3 | null = null;
  let spans: HTMLElement[] = [];
  /** The moment this name was written for: it is written once, however long the cheer runs after it has gone. */
  let done = false;
  return {
    el: root,
    frame(moment, map) {
      const t0 = performance.now();
      const at = moment?.at ?? null;
      const on = !!at && (moment?.phase === 'raise' || moment?.phase === 'cheer');
      if (!on && from === null) done = false;
      if (on && at && from === null && !done) {
        // (Come upon in the cheer, after a reload: the whole name at once.)
        from = moment?.phase === 'raise' ? t0 : t0 - o.raise * 1000;
        const name = o.name();
        spans = [...name].map((ch) => el('span', { text: ch }));
        for (const s of spans) s.style.opacity = '0';
        root.replaceChildren(...spans);
        root.setAttribute('aria-label', name);
        root.classList.remove('lc-flag-name-out');
        done = true;
      }
      if (at && from !== null) {
        hem = [...at.hem];
        fly = [...at.fly];
      }
      if (from !== null && nameOver(t0 - from, o.raise * 1000, spans.length)) {
        root.classList.add('lc-flag-name-out');
        if (nameOver(t0 - from - FADE_MS, o.raise * 1000, spans.length)) {
          from = null;
          hem = fly = null;
        }
      }
      if (from === null || !hem || !fly || map) {
        if (!root.hidden) root.hidden = true;
        return;
      }
      const n = lettersAt(t0 - from, o.raise * 1000, spans.length);
      for (let i = 0; i < spans.length; i++) spans[i]!.style.opacity = i < n ? '1' : '0';
      const p = nameAt(o.worldToScreen(hem), o.worldToScreen(fly));
      root.hidden = false;
      root.dataset.side = p.side;
      root.style.transform = `translate(${p.x}px, ${p.y}px) translate(${p.side === 'left' ? '-100%' : '0'}, 0)`;
    },
    dispose() {
      root.remove();
    },
  };
}
