// The hands over the town's work (Home 02: hands, seen). Owner: Home (src/ui/lights).
//
// A small paper bubble sits over each thing a person of the town can be sent to do by a tap:
//  - the first night, every spar on the sand, an open hand in it (a tap sends the nearest free castaway to
//    throw it on the fire);
//  - (Slice 04d) no mark on the trees any more: Derek, 2026-12-16, "instead of hover to click, [put an Axe] in
//    Tools". With the Axe in hand (./axe.ts) the tree under the pointer is found here (`treeUnder`) among the
//    trees the rules offer (`hands()`), and a click on it lends a person, who walks over and fells it
//    (src/life/lights/work/lend.system.ts).
// No tree while spars still lie on the sand in the first night: one thing to learn at a time.
// The trees are asked again now and then (never every frame); where each hand sits is worked out each frame.
// A tap a little beside a hand (NEAR_PX) counts as that hand: each one is a tap target with a screen size.

import type { Vec3 } from '@/core/mat4';
import '@/empire/jobs/jobs.css';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { sparsOf } from '@/life/lights/shore/night';
import { addTapTargets, type TapTarget } from '@/life/lights/taps';
import { lendTree, treeHands } from '@/life/lights/work/lend.system';
import { el } from '../dom';
import lines from './hands.lines';

/** The paper bubble every mark sits in, its tail on the point it is about. */
const BUBBLE =
  `<svg viewBox="0 0 24 26" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">` +
  `<path class="lc-job-hand-paper" d="M7 2.2h10.2c3 0 4.8 1.9 4.8 4.8v6.4c0 2.9-1.8 4.8-4.8 4.8h-2.6L12 23.6l-2.4-5.4H7c-3 0-4.8-1.9-4.8-4.8V7c0-2.9 1.8-4.8 4.8-4.8z" stroke="currentColor" stroke-width="1.5"/>`;

/** The hand's drawing: the bubble with an open hand in it (a spar on the sand). */
export const HAND_SVG =
  BUBBLE +
  `<g transform="translate(5.3 3.4) scale(0.56)" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M8 13V5.6a1.4 1.4 0 0 1 2.8 0V11"/><path d="M10.8 10.6V4.2a1.4 1.4 0 0 1 2.8 0v6.6"/><path d="M13.6 10.8V5.4a1.4 1.4 0 0 1 2.8 0v6.4"/><path d="M16.4 11.6V8.2a1.4 1.4 0 0 1 2.8 0v5.6c0 4-2.6 6.8-6.4 6.8h-.6c-2.2 0-3.6-.9-4.9-2.6l-2.7-3.7a1.4 1.4 0 0 1 2.1-1.8L8 13.4"/></g></svg>`;

/**
 * The timber mark (Home 10): the bubble with a small log in it, lying a little uphill: the sawn end to the
 * front (paper, one ring of the grain), the bark behind it shaded in the bubble's own ink with two strokes and
 * the stub of a lopped branch on top.
 */
export const TIMBER_SVG =
  BUBBLE +
  `<g data-mark="log" transform="rotate(-14 12 10.4)" fill="none" stroke="currentColor" stroke-width="1.4">` +
  `<path d="M7.6 6h9a3 4.4 0 0 1 0 8.8h-9" fill="currentColor" fill-opacity="0.3"/>` +
  `<path d="M13.4 6l1.3-2.3" stroke-width="1.6"/>` +
  `<ellipse class="lc-job-hand-paper" cx="7.6" cy="10.4" rx="3" ry="4.4"/>` +
  `<ellipse cx="7.6" cy="10.4" rx="1.1" ry="1.8" stroke-width="1"/>` +
  `<path d="M12.4 8.9h3M13.6 12.2h3.4" stroke-width="1.1"/></g></svg>`;

/** Trees offered at once, at most. */
export const TREE_HANDS = 3;
/** (Slice 04) The trees looked at for the one under the pointer, and how near (px) the pointer must be to it. */
const HOVER_TREES = 80;
const HOVER = 26;
/** Seconds between asking which trees are offered. */
const ASK = 1.2;
/** Two hands nearer than this on the screen (CSS pixels): the farther from the fire is left out. */
const APART = 60;

export interface SparHand {
  readonly el: HTMLElement;
  /** `axe`: the Axe is in hand (the trees under the pointer are looked for). */
  frame(map: boolean, axe?: boolean): void;
  /** (Slice 04d) The tree she may fell under this point of the screen (CSS px over the layer), or null. */
  treeUnder(x: number, y: number): string | null;
  /** (Slice 04d) Sends somebody to fell the tree under this point; false: no tree she may fell there. */
  fellAt(x: number, y: number): boolean;
  dispose(): void;
}

interface Shown {
  b: HTMLButtonElement;
  key: string;
  /** A spar's index (the landing's), or -1 for a tree. */
  spar: number;
  at: { x: number; y: number; z: number };
}

export function createSparHand(stage: LifeStage, worldToScreen: (p: Vec3) => readonly [number, number]): SparHand {
  const layer = el('div', { class: 'lc-job-hands lc-work-hands' });
  const pool: HTMLButtonElement[] = [];
  let shown: Shown[] = [];
  let trees: { key: string; x: number; y: number; z: number }[] = [];
  let asked = -Infinity;
  /** (Slice 04d) The tree nearest this point of the screen within HOVER px (on its crown or trunk), or null. */
  const under = (x: number, y: number): (typeof trees)[number] | null => {
    let best: (typeof trees)[number] | null = null;
    let bd = HOVER;
    for (const q of trees) {
      const [sx, sy] = worldToScreen([q.x, q.y, q.z]);
      // (The point is over the crown: the pointer on the trunk or the crown both count.)
      const d = Math.hypot(sx - x, Math.max(0, y - sy - HOVER * 1.6) + Math.max(0, sy - y - HOVER * 0.6));
      if (d < bd) [bd, best] = [d, q];
    }
    return best;
  };

  const button = (i: number): HTMLButtonElement => {
    let b = pool[i];
    if (!b) {
      b = el('button', { class: 'lc-job-hand', attrs: { type: 'button', hidden: '' } }) as HTMLButtonElement;
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const s = shown.find((q) => q.b === b);
        if (s) tap(s);
      });
      pool[i] = b;
      layer.append(b);
    }
    return b;
  };

  const tap = (s: Shown): void => {
    if (s.spar >= 0) sparsOf(stage)?.tap(s.spar);
    else if (lendTree(stage, s.key)) {
      trees = trees.filter((q) => q.key !== s.key);
      asked = -Infinity;
    }
  };

  const untap = addTapTargets(stage, (): readonly TapTarget[] =>
    shown.map((s) => ({ hit: () => null, act: () => tap(s), near: { at: s.at, px: 14, up: 16 } })),
  );

  return {
    el: layer,
    frame(map, axe = false) {
      const src = sparsOf(stage);
      const spars = map || !src ? [] : src.list();
      const now = performance.now() / 1000;
      if (map || !axe) trees = [];
      else if (spars.length > 0) trees = [];
      // (Home 04: until the first roof is up nothing is felled.)
      else if (empireOf(stage)?.homes === 0) trees = [];
      else if (now - asked > ASK || trees.length === 0) {
        if (now - asked > ASK / 4) {
          asked = now;
          trees = treeHands(stage, HOVER_TREES, src?.fire() ?? null);
        }
      }
      const want: Omit<Shown, 'b'>[] = spars.map((sp) => ({ key: sp.key ?? `spar#${sp.i}`, spar: sp.i, at: { x: sp.x, y: sp.y + 0.12, z: sp.z } }));
      const next: Shown[] = [];
      const placed: (readonly [number, number])[] = [];
      let nTrees = 0;
      for (const w of want) {
        const p = worldToScreen([w.at.x, w.at.y, w.at.z]);
        if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
        if (w.spar < 0) {
          if (nTrees >= TREE_HANDS || placed.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < APART)) continue;
          nTrees++;
        }
        placed.push(p);
        const b = button(next.length);
        b.hidden = false;
        b.style.transform = `translate(${Math.round(p[0])}px, ${Math.round(p[1])}px)`;
        if (b.dataset.key !== w.key) {
          b.dataset.key = w.key;
          // (Home 10) A spar keeps the hand; a tree wears the timber mark.
          const mark = w.spar >= 0 ? 'hand' : 'timber';
          if (b.dataset.mark !== mark) {
            b.dataset.mark = mark;
            b.innerHTML = mark === 'hand' ? HAND_SVG : TIMBER_SVG;
          }
          if (w.spar >= 0) {
            b.dataset.ui = 'spar-hand';
            delete b.dataset.job;
            b.setAttribute('aria-label', t('Throw this spar on the fire'));
          } else {
            delete b.dataset.ui;
            b.dataset.job = 'felling';
            b.setAttribute('aria-label', lines.line('hands.fell'));
          }
        }
        next.push({ ...w, b });
      }
      for (let i = next.length; i < pool.length; i++) {
        const b = pool[i]!;
        if (!b.hidden) b.hidden = true;
        delete b.dataset.key;
      }
      shown = next;
    },
    treeUnder(x, y) {
      return under(x, y)?.key ?? null;
    },
    fellAt(x, y) {
      const q = under(x, y);
      if (!q || !lendTree(stage, q.key)) return false;
      trees = trees.filter((w) => w.key !== q.key);
      asked = -Infinity;
      return true;
    },
    dispose() {
      untap();
      layer.remove();
    },
  };
}
