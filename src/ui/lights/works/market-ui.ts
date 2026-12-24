// The market post's card (Home 18; Home 30: she sets a post down from the build bar, as many as she likes). Owner: Home.
//
//   the card   a click on the standing post: what a Block costs now with one arrow (up: dear for now, down: cheap for now;
//              it drifts home by itself), Blocks bought by one or ten, and sold by one or ten
//
//      ┌──────────────────────────┐
//      │ ⚖ Market post          ✕ │
//      │ A Block costs ●14  ▲ dear for now │
//      │ Buy Blocks    [1 ●14] [10 ●168] │
//      │ Sell Blocks   [1 ●11] [10 ●92]  │
//      └──────────────────────────┘
//
// Nothing here decides anything: every price is the rules' (src/empire/lights/home/works.ts).

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { marketPosts, type Post } from '@/life/lights/home/market/market.show';
import { rayBox, YardHover, type Box3 } from '@/life/lights/ships/yard-hover';
import { addTapTargets } from '@/life/lights/taps';
import { el, iconButton } from '../../dom';
import type { Empire } from '../api';
import { blockIcon } from '../block-icon';
import { COIN } from '../count';
import { goldText } from '../words';
import { boxOnScreen, shake, standBeside } from './beside';
import lines from './market.lines';
import blockLines from './blockworks.lines';

const SCALES_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v15M7 20h10M5 7h14"/><path d="M5 7l-3 6h6zM19 7l-3 6h6z"/><circle cx="12" cy="4" r="1"/></svg>';
const BLOCK = blockIcon('lc-works-block');
/** Under this lean the price is the usual one. */
const USUAL = 0.06;

/** Which way the arrow points. */
export const arrowOf = (lean: number): 'up' | 'down' | 'level' => (lean > USUAL ? 'up' : lean < -USUAL ? 'down' : 'level');

export interface MarketUi {
  readonly el: HTMLElement;
  readonly isOpen: boolean;
  at(x: number | null, y?: number): void;
  over(x: number, y: number): boolean;
  open(): boolean;
  close(): boolean;
  frame(o: { map: boolean; free: boolean }): void;
  dispose(): void;
}

export function createMarketUi(o: {
  empire(): Empire;
  stage: LifeStage;
  worldToScreen(p: Vec3): readonly [number, number];
  screenToRay?(x: number, y: number): { origin: Vec3; dir: Vec3 } | undefined;
  only(): void;
  shortGold(): void;
  shortBlocks(): void;
  /** Blocks came or went by the card: the count shows them at once. */
  swapped(): void;
  track(event: string, props: Record<string, string | number>): void;
}): MarketUi {
  const root = el('div', { class: 'lc-survivors lc-market', attrs: { 'data-ui': 'market' } });
  const title = el('strong', { attrs: { id: 'lc-market-title' } }, [el('span', { class: 'lc-works-pic lc-market-pic', html: SCALES_SVG }), el('span', { text: lines.line('market.name') })]);
  const body = el('div', { class: 'lc-lights-card-body' });
  const shut = iconButton('close', t('Close'), { class: 'lc-welcome-close' });
  const card = el('div', { class: 'lc-card lc-welcome lc-lights-card lc-trade-card lc-works-card lc-market-card', attrs: { role: 'dialog', 'aria-labelledby': 'lc-market-title', 'data-ui': 'market-card', hidden: '' } }, [title, shut, body]);
  const lack = el('p', { class: 'lc-works-lack', attrs: { role: 'status' } });
  const glow = new YardHover(root);
  let isOpen = false, drawn = '';
  let pointer: { x: number; y: number } | null = null;

  root.append(card);
  /** The post whose card is open. */
  let openAt: CellKey | null = null;

  /** A post's box: the stall, and the scales beside it. */
  const boxOf = (p: Post): Box3 => {
    const xs = p.cells.map(keyX), zs = p.cells.map(keyZ), y = keyY(p.cells[0]!) * CELL_H;
    return { x0: Math.min(...xs), y0: y, z0: Math.min(...zs), x1: Math.max(...xs) + 1, y1: y + 1.25, z1: Math.max(...zs) + 1 };
  };
  const over = (x: number, y: number): boolean => under(x, y) !== null;
  const under = (x: number, y: number): Post | null => {
    const posts = marketPosts(o.stage), r = posts.length ? o.screenToRay?.(x, y) : undefined;
    if (!r) return null;
    const l = Math.hypot(...r.dir) || 1;
    const ro = { x: r.origin[0], y: r.origin[1], z: r.origin[2] }, d = { x: r.dir[0] / l, y: r.dir[1] / l, z: r.dir[2] / l };
    return posts.find((p) => rayBox(ro, d, boxOf(p)) !== null) ?? null;
  };
  const offTaps = addTapTargets(o.stage, () => marketPosts(o.stage).map((p) => ({ hit: (ro: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }) => rayBox(ro, d, boxOf(p)), act: () => void openPost(p), card: true })));

  const fill = (): void => {
    const e = o.empire(), m = e.market();
    const p = { b1: e.blockPrice(1), b10: e.blockPrice(10), s1: e.sellPrice(1), s10: e.sellPrice(10) };
    const way = arrowOf(m.lean);
    const k = `${Object.values(p).join()}|${way}|${e.gold >= p.b1}|${e.gold >= p.b10}|${e.blocks >= 1}|${e.blocks >= 10}`;
    if (k === drawn) return;
    drawn = k;
    const button = (act: 'buy' | 'sell', n: number, gold: number, can: boolean): HTMLElement => {
      const b = el('button', { class: 'lc-text-btn lc-market-swap', attrs: { type: 'button', 'data-act': `${act}-${n}`, 'aria-disabled': String(!can), 'aria-label': `${lines.line(act === 'buy' ? 'market.buy' : 'market.sell')} ${n}: ${goldText(gold)}` }, html: `<b>${n}</b><span class="lc-buy-cost">${COIN}${goldText(gold)}</span>` });
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        swap(act, n, gold);
      });
      return b;
    };
    const row = (act: 'buy' | 'sell', a: HTMLElement, b: HTMLElement): HTMLElement => el('div', { class: 'lc-market-row' }, [el('span', { text: lines.line(act === 'buy' ? 'market.buy' : 'market.sell') }), a, b]);
    body.replaceChildren(
      el('p', { class: 'lc-market-now', attrs: { 'data-way': way } }, [
        el('span', { class: 'lc-market-rate', html: `${BLOCK}<b>=</b>${COIN}<b>${goldText(p.b1)}</b>`, attrs: { role: 'img', 'aria-label': lines.line('market.one', { gold: goldText(p.b1) }) } }),
        el('span', { class: 'lc-market-arrow', attrs: { 'aria-hidden': 'true' }, html: '<svg viewBox="0 0 16 16"><path d="M8 2.4 L13.4 8.6 L10 8.6 L10 13.6 L6 13.6 L6 8.6 L2.6 8.6 Z"/></svg>' }),
        el('span', { class: 'lc-market-word', text: lines.line(way === 'up' ? 'market.dear' : way === 'down' ? 'market.cheap' : 'market.usual') }),
      ]),
      row('buy', button('buy', 1, p.b1, e.gold >= p.b1), button('buy', 10, p.b10, e.gold >= p.b10)),
      row('sell', button('sell', 1, p.s1, e.blocks >= 1), button('sell', 10, p.s10, e.blocks >= 10)),
      lack,
    );
  };
  const swap = (act: 'buy' | 'sell', n: number, gold: number): void => {
    const e = o.empire();
    const more = act === 'buy' ? Math.ceil(gold - e.gold) : n - e.blocks;
    if (act === 'buy' ? e.buyBlocks(n) : e.sellBlocks(n)) {
      lack.textContent = '';
      o.swapped();
      o.track('empire_market', { act, n, gold });
      fill();
      return;
    }
    lack.textContent = act === 'buy' ? blockLines.line('blockworks.short-gold', { n: more }) : blockLines.line('blockworks.short-blocks', { n: more });
    shake(body.querySelector(`[data-act="${act}-${n}"] .lc-buy-cost`));
    if (act === 'buy') o.shortGold();
    else o.shortBlocks();
  };
  shut.addEventListener('click', (ev) => {
    ev.stopPropagation();
    api.close();
  });
  card.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  card.addEventListener('click', (ev) => ev.stopPropagation());
  const onKey = (ev: KeyboardEvent): void => {
    if (ev.key !== 'Escape' || !isOpen) return;
    ev.stopImmediatePropagation();
    api.close();
  };
  window.addEventListener('keydown', onKey, true);

  const openPost = (p: Post): boolean => {
    if (!o.empire().market().stands) return false;
    o.only();
    isOpen = true;
    openAt = p.cells[0]!;
    drawn = '';
    lack.textContent = '';
    card.hidden = false;
    fill();
    return true;
  };

  const api: MarketUi = {
    el: root,
    get isOpen() {
      return isOpen;
    },
    at(x, y) {
      pointer = x === null ? null : { x, y: y ?? 0 };
    },
    over,
    open() {
      const p = marketPosts(o.stage)[0];
      return p ? openPost(p) : false;
    },
    close() {
      if (!isOpen) return false;
      isOpen = false;
      card.hidden = true;
      return true;
    },
    frame({ map, free }) {
      if (!o.empire().market) return;
      const p = isOpen ? (marketPosts(o.stage).find((q) => q.cells[0] === openAt) ?? null) : free && !map && pointer ? under(pointer.x, pointer.y) : null;
      const shape = p && !map ? boxOnScreen(boxOf(p), o.worldToScreen) : null;
      glow.paint(shape ? 'market' : null, shape, isOpen ? '' : lines.line('market.name'));
      if (!isOpen) return;
      if (map || !p || root.parentElement?.querySelector('.lc-lights-card:not([hidden]):not(.lc-market-card)')) return void api.close();
      fill();
      if (shape) standBeside(root, card, shape.shapes.flat());
    },
    dispose() {
      window.removeEventListener('keydown', onKey, true);
      offTaps();
      glow.dispose();
      root.remove();
    },
  };
  return api;
}
