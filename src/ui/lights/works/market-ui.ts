// The market post's tag and card (Home 18). Owner: Home.
//
//   the tag    once she has a pier and knows gold, over the square by it where the post will stand: "Market post", its
//              price in gold and Blocks; a click builds it (src/life/lights/home/market/market.show.ts draws it)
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

import { CELL_H, keyX, keyY, keyZ } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { marketAt } from '@/life/lights/home/market/market.show';
import { rayBox, YardHover, type Box3 } from '@/life/lights/ships/yard-hover';
import { outline, type Pt } from '@/life/lights/sea/tag-spots';
import { actTag } from '@/life/lights/tag/tag';
import { addTapTargets } from '@/life/lights/taps';
import { el, iconButton } from '../../dom';
import type { Empire } from '../api';
import { blockIcon } from '../block-icon';
import { cardBandIn } from '../bounds';
import { COIN } from '../count';
import { goldText } from '../words';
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

  const tag = actTag({
    ui: 'market-tag',
    picture: SCALES_SVG,
    words: '',
    how: 'click',
    act: () => {
      const e = o.empire(), m = e.market();
      if (e.buildMarket()) {
        o.swapped();
        o.track('empire_market_built', { gold: m.price.gold });
        return;
      }
      tag.classList.remove('lc-shake');
      void tag.offsetWidth;
      tag.classList.add('lc-shake');
      if (e.gold < m.price.gold) o.shortGold();
      if (e.blocks < m.price.blocks) o.shortBlocks();
    },
  });
  tag.classList.add('lc-market-tag');
  root.append(tag, card);
  let tagWas = '';

  /** The post's box: the stall, and the scales beside it. */
  const box = (): Box3 | null => {
    const c = marketAt(o.stage);
    if (c === null) return null;
    return { x0: keyX(c) - 0.1, y0: keyY(c) * CELL_H, z0: keyZ(c), x1: keyX(c) + 1.75, y1: keyY(c) * CELL_H + 1.2, z1: keyZ(c) + 1 };
  };
  const hit = (ro: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }): number | null => {
    const b = o.empire().market().stands ? box() : null;
    return b && rayBox(ro, d, b);
  };
  const over = (x: number, y: number): boolean => {
    const r = o.screenToRay?.(x, y);
    if (!r) return false;
    const l = Math.hypot(...r.dir) || 1;
    return hit({ x: r.origin[0], y: r.origin[1], z: r.origin[2] }, { x: r.dir[0] / l, y: r.dir[1] / l, z: r.dir[2] / l }) !== null;
  };
  const shape = (): { shapes: Pt[][]; tag: Pt } | null => {
    const b = box();
    if (!b) return null;
    const pts: Pt[] = [];
    for (const x of [b.x0, b.x1]) for (const y of [b.y0, b.y1]) for (const z of [b.z0, b.z1]) pts.push(o.worldToScreen([x, y, z]) as Pt);
    if (pts.some((q) => !Number.isFinite(q[0]) || !Number.isFinite(q[1]))) return null;
    const s = outline(pts);
    return { shapes: [s], tag: s.reduce((a, q) => (q[1] < a[1] ? q : a), s[0]!) };
  };
  const offTaps = addTapTargets(o.stage, () => (o.empire().market?.().stands ? [{ hit, act: () => void api.open(), card: true }] : []));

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
    const cost = body.querySelector<HTMLElement>(`[data-act="${act}-${n}"] .lc-buy-cost`);
    if (cost) {
      cost.classList.remove('lc-shake');
      void cost.offsetWidth;
      cost.classList.add('lc-shake');
    }
    if (act === 'buy') o.shortGold();
    else o.shortBlocks();
  };
  const place = (): void => {
    const s = shape();
    if (!s) return;
    card.classList.add('lc-trade-card-beside');
    const pts = s.shapes.flat(), xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), W = root.clientWidth || window.innerWidth, w = card.offsetWidth || 290, h = card.offsetHeight || 170;
    const { ceiling, floor } = cardBandIn(root);
    const left = x1 + 20 + w <= W - 10 ? x1 + 20 : Math.max(10, x0 - 20 - w);
    const top = Math.min(Math.max(ceiling, (Math.min(...ys) + Math.max(...ys)) / 2 - h / 2), floor - h);
    const to = `translate(${left.toFixed(0)}px, ${top.toFixed(0)}px)`;
    if (card.style.transform !== to) card.style.transform = to;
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

  const paintTag = (map: boolean): void => {
    const e = o.empire(), m = e.market(), c = marketAt(o.stage);
    const show = !map && !m.stands && m.offered && c !== null;
    if (show) {
      const [x, y] = o.worldToScreen([keyX(c) + 0.5, keyY(c) * CELL_H + 0.25, keyZ(c) + 0.5]);
      const poor = e.gold < m.price.gold || e.blocks < m.price.blocks;
      const k = `${m.price.gold}|${m.price.blocks}`;
      if (k !== tagWas) {
        tagWas = k;
        tag.querySelector('.lc-market-price')?.remove();
        const price = el('span', { class: 'lc-market-price', html: `${COIN}<b>${goldText(m.price.gold)}</b>${BLOCK}<b>${m.price.blocks}</b>` });
        const name = el('b', { text: lines.line('market.name') });
        const how = tag.querySelector('.lc-act-how');
        tag.replaceChildren(...[...tag.querySelectorAll('svg')].slice(0, 1), name, price, ...(how ? [how] : []));
        tag.classList.remove('lc-act-wordless', 'lc-act-picture');
        tag.title = lines.line('market.what');
        tag.setAttribute('aria-label', `${lines.line('market.build', { gold: goldText(m.price.gold) })}. ${lines.line('market.what')}`);
      }
      if (tag.classList.contains('lc-sea-lacking') !== poor) tag.classList.toggle('lc-sea-lacking', poor);
      const to = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`;
      if (tag.style.transform !== to) tag.style.transform = to;
    }
    if (tag.hidden === show) tag.hidden = !show;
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
      if (!o.empire().market().stands) return false;
      o.only();
      isOpen = true;
      drawn = '';
      lack.textContent = '';
      card.hidden = false;
      fill();
      place();
      return true;
    },
    close() {
      if (!isOpen) return false;
      isOpen = false;
      card.hidden = true;
      return true;
    },
    frame({ map, free }) {
      if (!o.empire().market) return;
      paintTag(map);
      const lit = !map && (isOpen || (free && pointer !== null && over(pointer.x, pointer.y)));
      glow.paint(lit ? 'market' : null, lit ? shape() : null, isOpen ? '' : lines.line('market.name'));
      if (!isOpen) return;
      if (map || root.parentElement?.querySelector('.lc-lights-card:not([hidden]):not(.lc-market-card)')) return void api.close();
      fill();
      place();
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
