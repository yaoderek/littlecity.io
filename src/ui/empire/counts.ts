// The tray in Empire (design 6.1, 6.7): each piece's button carries its stock's count, a power's button its
// cost or charges; only what the rank has brought is on the tray; tapping a count opens a small price tag on
// the button (buy 1, buy 10). Owner: Interface.
//
//      ┌──────────┐
//      │ Buy 1  ●5 │      the price tag, over the button whose count was tapped
//      │ Buy 10 ●50│
//      └────╲╱────┘
//   [ House 12 ]          the count sits on the button's shoulder; 0 shows a small plus
//
// Nothing here decides anything: counts, prices and buying are the gate's (src/empire/api.ts EmpireGate).

import type { EmpireStage, StockId } from '@/empire/api';
import { num, t } from '@/i18n';
import { el } from '../dom';
import { icon } from '../icons';
import { isLandTool, trayItem, type DrawerId, type ItemId } from '../pieces';
import type { TrayOptions } from '../tray';
import { landKnown, pieceKnown } from '@/empire/rank';
import { LAND_FROM, PIECE_FROM, POWER_FROM, STOCK_FROM } from '@/empire/tuning';
import { powerOfItem, stockOfItem } from './stock';
import './empire.css';

/** A coin, drawn in ink like the tray's icons. */
export const COIN = `<svg class="lc-coin" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.6" fill="#f2c14e" stroke="currentColor" stroke-width="1.8"/><path d="M9.2 9.6c0-1.3 1.2-2 2.8-2s2.8.7 2.8 1.9M14.8 14.4c0 1.3-1.2 2-2.8 2s-2.8-.7-2.8-1.9M12 6v12" fill="none" stroke="#9a6a12" stroke-width="1.4" stroke-linecap="round"/></svg>`;

/** "1 200": the language's own grouping, plain digits under a thousand. */
export const coins = (n: number): string => (n > -1000 && n < 1000 ? String(Math.round(n)) : num(Math.round(n)));

/** The name of a stock as the player knows it: Blocks, or its piece's name on the tray. */
export function stockName(stock: StockId): string {
  return stock === 'blocks' ? t('Blocks') : trayItem(stock as ItemId, true).label;
}

/** The picture of a stock: the Auto block for Blocks, otherwise its piece's tray icon. */
export function stockIcon(stock: StockId): string {
  return icon(stock === 'blocks' ? 'auto' : stock);
}

export interface StockTray extends TrayOptions {
  /** The price tag (it lives in the tray, over the button). */
  readonly tag: HTMLElement;
  /** Counts and costs again (the stock or the coins changed). */
  paint(): void;
  /** Opens the price tag on this stock's button (a tap on its count, or an edit refused for want of it): the one given, else the one in hand. */
  openTag(stock: StockId, button?: HTMLElement): void;
  /** Closes the tag; true if it was open. */
  close(): boolean;
  /** The count on this stock's button shakes (an edit refused for want of it). */
  shake(stock: StockId): void;
  readonly isOpen: boolean;
}

export function createStockTray(host: {
  stage: EmpireStage;
  /** The tray's root element (the tag is positioned in it). */
  trayEl(): HTMLElement;
  /** Something was bought (analytics, the coin count). */
  bought?(stock: StockId, n: number, cost: number): void;
  /** The tag opened (the tray's own pop-ups close). */
  opened?(): void;
}): StockTray {
  const { stage } = host;
  const { gate } = stage;
  let tagFor: StockId | null = null;
  let tagOn: HTMLElement | null = null;
  const tag = el('div', { class: 'lc-pop lc-price-tag', attrs: { 'data-ui': 'price-tag', role: 'group', hidden: '' } });
  /** A press anywhere but the tag (or a count, which opens or closes it itself) closes it: it never sits over the tabs. */
  const outside = (e: Event): void => {
    const target = e.target instanceof Element ? e.target : null;
    if (target && (tag.contains(target) || target.closest('.lc-stock'))) return;
    // A press on the town is the interface's: it closes the tag there and builds nothing with that press (its
    // `closePopups`). Closed here first, the interface saw nothing open, and the tap that shut the tag built a block.
    if (target instanceof HTMLCanvasElement) return;
    api.close();
  };

  /** The stock or power behind a button: what its badge says. */
  const badgeText = (id: ItemId): { text: string; coin: boolean; empty: boolean } | null => {
    const stock = stockOfItem(id);
    if (stock) {
      const n = gate.left(stock);
      return { text: coins(n), coin: false, empty: n <= 0 };
    }
    const power = powerOfItem(id);
    if (!power) return null;
    const p = gate.power(power);
    if (p.charges !== undefined) return { text: String(p.charges), coin: false, empty: p.charges <= 0 };
    if (p.cost <= 0) return null;
    return { text: coins(p.cost), coin: true, empty: stage.state.coins < p.cost };
  };

  const paintButton = (button: HTMLElement, id: ItemId): void => {
    const b = badgeText(id);
    let badge = button.querySelector<HTMLElement>(':scope > .lc-stock');
    if (!b) {
      badge?.remove();
      return;
    }
    if (!badge) {
      const stock = stockOfItem(id);
      badge = el('span', { class: 'lc-stock', attrs: { 'data-ui': stock ? 'stock-count' : 'power-cost', 'data-stock': stock ?? '' } });
      if (stock) {
        // Tapping the count opens the price tag; the button under it is not chosen by that tap.
        badge.setAttribute('role', 'button');
        badge.setAttribute('aria-label', t('Buy more {what}', { what: stockName(stock) }));
        badge.addEventListener('pointerdown', (e) => e.stopPropagation());
        badge.addEventListener('click', (e) => {
          e.stopPropagation();
          if (tagFor === stock && tagOn === button) api.close();
          else api.openTag(stock, button);
        });
      }
      button.append(badge);
    }
    const html = (b.coin ? COIN : '') + `<span>${b.text}</span>` + (b.empty && stockOfItem(id) ? '<i class="lc-stock-plus">+</i>' : '');
    if (badge.innerHTML !== html) badge.innerHTML = html;
    badge.classList.toggle('lc-stock-empty', b.empty);
  };

  const buttonOf = (stock: StockId): HTMLElement | null => {
    const held = host.trayEl().querySelector<HTMLElement>('.lc-item[aria-pressed="true"][data-item]');
    if (held && stockOfItem(held.dataset.item!) === stock) return held;
    for (const b of host.trayEl().querySelectorAll<HTMLElement>('.lc-item[data-item]')) if (stockOfItem(b.dataset.item!) === stock) return b;
    return null;
  };

  const place = (): void => {
    if (!tagFor) return;
    const button = tagOn?.isConnected ? tagOn : buttonOf(tagFor);
    if (!button) return void api.close();
    const tray = host.trayEl().getBoundingClientRect();
    const r = button.getBoundingClientRect();
    const w = tag.offsetWidth;
    // Over the button, kept on the screen.
    const mid = r.left + r.width / 2;
    const left = Math.min(Math.max(6, mid - w / 2), window.innerWidth - w - 6);
    tag.style.left = `${Math.round(left - tray.left)}px`;
    tag.style.bottom = `${Math.round(tray.bottom - r.top + 8)}px`;
    tag.style.setProperty('--lc-tag-arrow', `${Math.round(mid - left)}px`);
  };

  const fillTag = (stock: StockId): void => {
    const row = (n: number): HTMLElement => {
      const cost = gate.price(stock, n);
      const short = stage.state.coins < cost;
      return el('button', {
        class: 'lc-text-btn lc-buy',
        attrs: { type: 'button', 'data-ui': `buy-${n}`, 'aria-disabled': String(short), 'aria-label': t('Buy {n} for {coins} coins', { n, coins: coins(cost) }) },
        on: {
          click: (e) => {
            e.stopPropagation();
            if (!gate.buy(stock, n)) {
              // Not enough coins: the row shakes its head.
              const me = e.currentTarget as HTMLElement;
              me.classList.remove('lc-shake');
              void me.offsetWidth;
              me.classList.add('lc-shake');
              return;
            }
            host.bought?.(stock, n, cost);
            api.paint();
            fillTag(stock);
          },
        },
        html: `<span>${t('Buy {n}', { n })}</span><span class="lc-buy-cost">${COIN}${coins(cost)}</span>`,
      });
    };
    tag.replaceChildren(el('div', { class: 'lc-tag-name', text: stockName(stock) }), row(1), row(10));
  };

  const api: StockTray = {
    tag,
    shows(id) {
      // Not the player's yet (an empire's first moment, a new island): the Flag is the one thing to place (design 6.4, 8.3).
      if (!stage.settled) return id === 'flag';
      // What a rank brings is on the tray once its crates are open, not before (no row of grey 0s while the
      // gift ship is still on its way): a button whose rank's gift is still due waits.
      const due = stage.state.giftDue;
      const landed = (from: number): boolean => due === null || from < due;
      if (isLandTool(id)) return landKnown(stage.state.rank) && landed(LAND_FROM);
      const stock = stockOfItem(id);
      // Blocks' buttons come one rank at a time (Tower at Hamlet, Arch and Light at Village): the ledger's pieceKnown.
      // A gift lands crate by crate: a stock whose crate has opened is on the tray at once.
      const opened = (stage.state.giftOpened ?? []).includes(stock as StockId);
      if (stock) return id === 'flag' ? gate.known(stock) : gate.known(stock) && pieceKnown(stage.state.rank, id, stock) && (landed(PIECE_FROM[id] ?? STOCK_FROM[stock]) || opened);
      if (id === 'ufo' || id === 'raid') return false;
      const power = powerOfItem(id);
      if (power) return gate.power(power).known && landed(POWER_FROM[power]);
      return true;
    },
    decorate: (button, id) => paintButton(button, id),
    drawerLabel: (id: DrawerId) => (id === 'mischief' ? t('Powers') : null),
    paint() {
      for (const b of host.trayEl().querySelectorAll<HTMLElement>('.lc-item[data-item]')) paintButton(b, b.dataset.item as ItemId);
      if (tagFor) {
        fillTag(tagFor);
        place();
      }
    },
    openTag(stock, button) {
      tagFor = stock;
      tagOn = button ?? buttonOf(stock);
      host.opened?.();
      fillTag(stock);
      tag.removeAttribute('hidden');
      place();
      window.addEventListener('pointerdown', outside, true);
    },
    close() {
      if (!tagFor) return false;
      tagFor = null;
      tagOn = null;
      tag.setAttribute('hidden', '');
      window.removeEventListener('pointerdown', outside, true);
      return true;
    },
    shake(stock) {
      const badge = buttonOf(stock)?.querySelector<HTMLElement>(':scope > .lc-stock');
      if (!badge) return;
      badge.classList.remove('lc-shake');
      void badge.offsetWidth;
      badge.classList.add('lc-shake');
    },
    get isOpen() {
      return tagFor !== null;
    },
  };
  return api;
}
