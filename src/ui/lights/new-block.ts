// (Slice 04c) A block kind comes to the bar: its picture flies from the Almanac to its place on the bar, and the
// game's unlock words float over it, "New block: Stairs". Owner: Slice.
//
// The kinds are unlocked by the rules' content (src/life/lights/home/block-kinds/block-kinds.rules.ts) when the
// Almanac shows a building made of them. The flight starts at that kind's little picture on the Almanac's sheet
// (under the building that needs it), or the middle of the screen when the sheet is shut, and lands on the kind's
// button (its drawer's tab when another drawer is open). Until it lands the button waits unseen, then bumps. Two
// at once go one after the other, each told alone: one set of words at a time, over the bar (above the guide's
// note when it is there). One look: the tray's own picture of the kind and Free build's unlock words.

import { el } from '../dom';
import { icon } from '../icons';
import { drawerOf, trayItem } from '../pieces';
import type { ItemId } from '../pieces';
import lines from './new-block.lines';
import './new-block.css';

/** How long a flight takes (ms); after it lands, the wait before the next kind flies. */
const FLY_MS = 900;
const NEXT_MS = 800;
/** The flying picture's size (px), as the tray's buttons draw it. */
const SIZE = 34;

export interface NewBlocks {
  readonly el: HTMLElement;
  /** These kinds just came to the bar. (Fighting 37) `say`: other words than "New block", by the thing's name on the bar. */
  show(kinds: readonly string[], say?: (name: string) => string): void;
  /** The kinds flying now (tests, the console). */
  flying(): string[];
  /** Something flies, waits its turn, or its words still stand over the bar. */
  telling(): boolean;
  dispose(): void;
}

export function createNewBlocks(o: { root: () => HTMLElement | null; tray: () => HTMLElement | null }): NewBlocks {
  const layer = el('div', { class: 'lc-new-blocks', attrs: { 'data-ui': 'new-blocks' } });
  const queue: string[] = [];
  const now: string[] = [];
  const says = new Map<string, (name: string) => string>();
  let timer = 0;
  let busy = false;
  let said: HTMLElement | null = null;
  let disposed = false;
  const reduced = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** The kinds whose buttons wait, unseen, for their picture (on the tray: survives its redraws). */
  const mark = (): void => {
    const t = o.tray();
    if (!t) return;
    const v = now.join(' ');
    if ((t.dataset.arriving ?? '') !== v) {
      if (v) t.dataset.arriving = v;
      else delete t.dataset.arriving;
    }
  };
  const box = (): DOMRect => (o.root() ?? document.body).getBoundingClientRect();
  const centre = (r: DOMRect): [number, number] => [r.left + r.width / 2, r.top + r.height / 2];
  const from = (kind: string): [number, number] => {
    const pic = o.root()?.querySelector<HTMLElement>(`[data-ui="almanac"] .lc-recipe-kind[data-kind="${kind}"] .lc-icon`);
    const r = pic?.getBoundingClientRect();
    if (pic && r && r.width > 0 && !pic.closest('[hidden]')) return centre(r);
    const b = box();
    return [b.left + b.width / 2, b.top + b.height * 0.45];
  };
  const to = (kind: string): HTMLElement | null => {
    const t = o.tray();
    if (!t) return null;
    const b = t.querySelector<HTMLElement>(`.lc-item[data-item="${kind}"]`);
    if (b && b.getClientRects().length > 0) return b;
    const tab = t.querySelector<HTMLElement>(`[role="tab"][data-drawer="${drawerOf(kind as ItemId, true)}"]`);
    return tab && tab.getClientRects().length > 0 ? tab : null;
  };
  const bump = (n: HTMLElement): void => {
    n.classList.remove('lc-bump');
    void n.offsetWidth;
    n.classList.add('lc-bump');
  };
  const words = (kind: string, at: [number, number]): void => {
    const b = box();
    const name = trayItem(kind as ItemId, true).label;
    said?.remove();
    const w = el('div', { class: 'lc-unlock lc-new-block-said', attrs: { 'data-ui': 'new-block', 'data-kind': kind, role: 'status' } }, [el('strong', { text: says.get(kind)?.(name) ?? lines.line('newblock.one', { name }) })]);
    said = w;
    layer.append(w);
    // Over the bar's tabs, never off the screen's edge; above the guide's note if it is in the way.
    const tray = o.tray()?.getBoundingClientRect();
    let y = (tray && tray.height > 0 ? tray.top : at[1] - 40) - w.offsetHeight - 6;
    const left = Math.min(Math.max(8, at[0] - b.left - w.offsetWidth / 2), Math.max(8, b.width - w.offsetWidth - 8));
    const note = o.root()?.querySelector<HTMLElement>('[data-ui="tutor-note"]:not([hidden])')?.getBoundingClientRect();
    if (note && note.width > 0 && note.bottom > y && note.top < y + w.offsetHeight && note.left < b.left + left + w.offsetWidth && note.right > b.left + left) y = note.top - w.offsetHeight - 6;
    w.style.transform = `translate(${left.toFixed(0)}px, ${(y - b.top).toFixed(0)}px)`;
    const gone = (): void => {
      w.remove();
      if (said === w) said = null;
    };
    w.addEventListener('animationend', gone);
    window.setTimeout(gone, 4000);
  };
  const land = (kind: string): void => {
    const i = now.indexOf(kind);
    if (i >= 0) now.splice(i, 1);
    mark();
    const n = to(kind);
    if (n) {
      bump(n);
      words(kind, centre(n.getBoundingClientRect()));
    }
    // The next kind once this one is told.
    busy = false;
    if (queue.length && !disposed) timer = window.setTimeout(next, NEXT_MS);
  };
  const fly = (kind: string): void => {
    const target = to(kind);
    if (!target || reduced()) return land(kind);
    const b = box();
    const [x0, y0] = from(kind);
    const [x1, y1] = centre(target.getBoundingClientRect());
    const pic = el('div', { class: 'lc-new-block-pic', html: icon(kind), attrs: { 'aria-hidden': 'true' } });
    layer.append(pic);
    const at = (x: number, y: number, s: number): string => `translate(${(x - b.left - SIZE / 2).toFixed(1)}px, ${(y - b.top - SIZE / 2).toFixed(1)}px) scale(${s})`;
    // A gentle arc: up a little, then down onto the bar.
    const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 60;
    const a = pic.animate(
      [
        { transform: at(x0, y0, 0.6), opacity: 0 },
        { transform: at(x0, y0, 1.25), opacity: 1, offset: 0.18 },
        { transform: at(mx, my, 1.15), opacity: 1, offset: 0.58 },
        { transform: at(x1, y1, 1), opacity: 1 },
      ],
      { duration: FLY_MS, easing: 'ease-in-out', fill: 'forwards' },
    );
    let done = false;
    const end = (): void => {
      if (done) return;
      done = true;
      pic.remove();
      if (!disposed) land(kind);
    };
    a.addEventListener('finish', end);
    window.setTimeout(end, FLY_MS + 300);
  };
  const next = (): void => {
    timer = 0;
    const kind = queue.shift();
    if (kind === undefined || disposed) return;
    busy = true;
    // (A frame for the bar to draw the new button before it is flown to.)
    requestAnimationFrame(() => requestAnimationFrame(() => !disposed && fly(kind)));
  };
  return {
    el: layer,
    show(kinds, say) {
      if (!kinds.length) return;
      for (const k of kinds) if (say) says.set(k, say);
      for (const k of kinds) if (!queue.includes(k) && !now.includes(k)) {
        queue.push(k);
        now.push(k);
      }
      mark();
      if (!timer && !busy) next();
    },
    flying: () => [...now],
    telling: () => now.length > 0 || queue.length > 0 || said !== null,
    dispose() {
      disposed = true;
      if (timer) window.clearTimeout(timer);
      now.length = 0;
      mark();
      layer.remove();
    },
  };
}
