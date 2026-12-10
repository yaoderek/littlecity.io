// The tray in Empire (design 7.1, 13): one Blocks count, shown once at the tray's start; ground and greenery
// free; the special pieces of this chapter, each with its price in gold on its button; the Mischief drawer
// gone. Tapping the Blocks count opens a small tag to buy more with gold. Owner: Interface.
//
//   ┌──────────────┐
//   │ Blocks       │
//   │ Buy 1    ●10 │     the tag, over the count
//   │ Buy 10  ●105 │
//   └╲╱────────────┘
//   ┌──────┬────────────────────────────────┬────────┐
//   │  8   ┊ Auto House Tower …  ●40 Stall  ┊ Colour │
//   │Blocks┊                                ┊        │
//
// Nothing here decides anything: counts, prices and buying are the Empire's.

import { t } from '@/i18n';
import { el } from '../dom';
import type { DrawerId, ItemId } from '../pieces';
import type { TrayOptions } from '../tray';
import type { Empire, SpecialPiece } from './api';
import { COIN } from './count';
import { goldText, onTray, SPECIAL } from './words';
import './lights.css';

export interface LightsTray extends TrayOptions {
  /** The Blocks count (at the tray card's start, in its own side like the Colour button's) and its tag. */
  readonly count: HTMLElement;
  readonly side: HTMLElement;
  readonly tag: HTMLElement;
  /** Counts and prices again. */
  paint(): void;
  /** The Blocks count shakes (an edit refused for want of blocks). */
  shake(): void;
  /** The Blocks count bumps (blocks arrived). */
  bump(): void;
  /** A special piece's price shakes (not enough gold for it). */
  shakePrice(piece: SpecialPiece | null): void;
  openTag(): void;
  close(): boolean;
  readonly isOpen: boolean;
  /** Puts the count and the tag on the tray. */
  attach(trayEl: HTMLElement): void;
  /** True once after the chapter's specials changed (the caller draws the tray again). */
  specialsChanged(): boolean;
  /** What is on it (tests, the console). */
  debug(): { blocks: string; prices: Record<string, string>; tag: boolean };
}

export function createLightsTray(empire: () => Empire, opts: { bought?(n: number, gold: number): void; opened?(): void } = {}): LightsTray {
  let trayEl: HTMLElement | null = null;
  const countN = el('span', { class: 'lc-blocks-n', attrs: { 'data-ui': 'blocks' } });
  const count = el(
    'button',
    {
      class: 'lc-btn lc-blocks',
      attrs: { type: 'button', 'data-ui': 'blocks-open', 'aria-label': t('Blocks: buy more') },
      on: {
        pointerdown: (e) => e.stopPropagation(),
        click: (e) => {
          e.stopPropagation();
          if (api.isOpen) api.close();
          else api.openTag();
        },
      },
    },
    [countN, el('span', { class: 'lc-btn-label', text: t('Blocks') })],
  );
  const side = el('div', { class: 'lc-tray-side lc-blocks-side' }, [count]);
  const tag = el('div', { class: 'lc-pop lc-blocks-tag', attrs: { 'data-ui': 'blocks-tag', role: 'group', hidden: '' } });
  const outside = (e: Event): void => {
    const target = e.target instanceof Element ? e.target : null;
    if (target && (tag.contains(target) || count.contains(target))) return;
    api.close();
  };

  const fillTag = (): void => {
    const e = empire();
    const row = (n: number): HTMLElement => {
      const cost = e.blockPrice(n);
      return el('button', {
        class: 'lc-text-btn lc-buy',
        attrs: { type: 'button', 'data-ui': `buy-blocks-${n}`, 'aria-disabled': String(e.gold < cost) },
        on: {
          click: (ev) => {
            ev.stopPropagation();
            if (!empire().buyBlocks(n)) {
              const me = ev.currentTarget as HTMLElement;
              me.classList.remove('lc-shake');
              void me.offsetWidth;
              me.classList.add('lc-shake');
              return;
            }
            opts.bought?.(n, cost);
            api.paint();
            api.bump();
          },
        },
        html: `<span>${t('Buy {n}', { n })}</span><span class="lc-buy-cost">${COIN}${goldText(cost)}</span>`,
      });
    };
    tag.replaceChildren(el('div', { class: 'lc-tag-name', text: t('Blocks') }), row(1), row(10));
  };

  const offerOf = (id: ItemId): { price: number; held: number } | null => (SPECIAL.has(id) ? (empire().specials().find((s) => s.piece === id) ?? null) : null);
  /** A special piece's button: its price in gold, or (one bought and not yet placed) how many are held. */
  const paintButton = (button: HTMLElement, id: ItemId): void => {
    const offer = offerOf(id);
    let pill = button.querySelector<HTMLElement>(':scope > .lc-price');
    if (offer === null) return void pill?.remove();
    if (!pill) button.append((pill = el('span', { class: 'lc-price', attrs: { 'data-ui': 'price' } })));
    const html = offer.held > 0 ? `<span>×${offer.held}</span>` : `${COIN}<span>${goldText(offer.price)}</span>`;
    if (pill.innerHTML !== html) pill.innerHTML = html;
    pill.classList.toggle('lc-price-short', offer.held === 0 && empire().gold < offer.price);
  };
  /** What the specials were when the tray was last drawn: a new chapter's pieces redraw it. */
  let specialsKey = '';

  const restart = (node: Element | null | undefined, cls: string): void => {
    if (!node) return;
    node.classList.remove('lc-bump', 'lc-shake');
    void (node as HTMLElement).offsetWidth;
    node.classList.add(cls);
  };

  const api: LightsTray = {
    count,
    side,
    tag,
    empirePieces: true,
    shows: (id) => onTray(id, empire().specials()),
    decorate: (button, id) => paintButton(button, id),
    drawerLabel: (_id: DrawerId) => null,
    attach(t0) {
      trayEl = t0;
      t0.querySelector('.lc-tray-card')?.prepend(side);
      t0.append(tag);
      specialsKey = JSON.stringify(empire().specials());
      api.paint();
    },
    paint() {
      const e = empire();
      const n = goldText(e.blocks);
      if (countN.textContent !== n) countN.textContent = n;
      count.classList.toggle('lc-blocks-empty', e.blocks <= 0);
      for (const b of trayEl?.querySelectorAll<HTMLElement>('.lc-item[data-item]') ?? []) paintButton(b, b.dataset.item as ItemId);
      if (!tag.hidden) fillTag();
    },
    shake: () => restart(count, 'lc-shake'),
    bump: () => restart(count, 'lc-bump'),
    shakePrice(piece) {
      if (piece) restart(trayEl?.querySelector(`.lc-item[data-item="${piece}"] > .lc-price`), 'lc-shake');
    },
    openTag() {
      opts.opened?.();
      fillTag();
      tag.hidden = false;
      window.addEventListener('pointerdown', outside, true);
    },
    close() {
      if (tag.hidden) return false;
      tag.hidden = true;
      window.removeEventListener('pointerdown', outside, true);
      return true;
    },
    get isOpen() {
      return !tag.hidden;
    },
    specialsChanged() {
      const k = JSON.stringify(empire().specials());
      if (k === specialsKey) return false;
      specialsKey = k;
      return true;
    },
    debug() {
      const prices: Record<string, string> = {};
      for (const b of trayEl?.querySelectorAll<HTMLElement>('.lc-item[data-item]') ?? []) {
        const p = b.querySelector('.lc-price');
        if (p) prices[b.dataset.item!] = p.textContent ?? '';
      }
      return { blocks: countN.textContent ?? '', prices, tag: !tag.hidden };
    },
  };
  return api;
}

