// The hands over the town's work (Home 02: hands, seen). Owner: Home (src/ui/lights).
//
// A small paper bubble sits over each thing a person of the town can be sent to do by a tap:
//  - the first night, every spar on the sand, an open hand in it (a tap sends the nearest free castaway to
//    throw it on the fire);
//  - no mark on the trees (Slice 04d). (Slice 04f) The Axe is gone too: Derek, 2026-12-16, "It's confusing how it's
//    right-click to delete when you can just right-click delete most trees anyway." A right-click on a tree the rules
//    offer (`hands()`) lends a person, who walks over and fells it (src/life/lights/work/lend.system.ts), and its Block
//    comes: `fellAt`, asked by the interface's erase first.
// No tree while spars still lie on the sand in the first night: one thing to learn at a time.
// Where each hand sits is worked out each frame; the trees are asked only at a right-click.
// A tap a little beside a hand (NEAR_PX) counts as that hand: each one is a tap target with a screen size.

import type { Vec3 } from '@/core/mat4';
import '@/empire/jobs/jobs.css';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { sparsOf } from '@/life/lights/shore/night';
import { addTapTargets, type TapTarget } from '@/life/lights/taps';
import { lendingOn, lendTree, treeHands } from '@/life/lights/work/lend.system';
import type { CellKey } from '@/core/grid';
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
/** Two hands nearer than this on the screen (CSS pixels): the farther from the fire is left out. */
const APART = 60;

export interface SparHand {
  readonly el: HTMLElement;
  frame(map: boolean): void;
  /**
   * (Slice 04f) A right-click at this point of the screen (CSS px over the layer), on block `cell` (null: the ground):
   * the tree she may fell there is felled (somebody sent). True also for a tree being felled already (nothing else is
   * done to it); false: no tree of hers there, the click erases as before.
   */
  fellAt(x: number, y: number, cell: CellKey | null): boolean;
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
  type Tree = { key: string; x: number; y: number; z: number };
  /** (Slice 04d) The tree nearest this point of the screen within HOVER px (on its crown or trunk), or null. */
  const under = (trees: readonly Tree[], x: number, y: number): Tree | null => {
    let best: Tree | null = null;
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
  };

  const untap = addTapTargets(stage, (): readonly TapTarget[] =>
    shown.map((s) => ({ hit: () => null, act: () => tap(s), near: { at: s.at, px: 14, up: 16 } })),
  );

  return {
    el: layer,
    frame(map) {
      const src = sparsOf(stage);
      const spars = map || !src ? [] : src.list();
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
    fellAt(x, y, cell) {
      // (Home 04: until the first roof is up nothing is felled; nor while spars still lie on the sand.)
      if (empireOf(stage)?.homes === 0 || (sparsOf(stage)?.list().length ?? 0) > 0) return false;
      const working = new Set(lendingOn(stage)?.fellers.map((f) => f.key) ?? []);
      if (cell !== null) {
        // The block picked: a tree of hers is felled (or left to the one felling it); anything else is erased.
        const k = `fell:${cell}`;
        return working.has(k) || lendTree(stage, k);
      }
      // The ground picked: a tree whose crown stands over the point (the pick sees only its trunk's square).
      const q = under(treeHands(stage, HOVER_TREES, sparsOf(stage)?.fire() ?? null), x, y);
      return !!q && (working.has(q.key) || lendTree(stage, q.key));
    },
    dispose() {
      untap();
      layer.remove();
    },
  };
}
