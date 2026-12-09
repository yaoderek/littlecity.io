// "The town asks" (design 6.3, 6.4): one small card, the size of the welcome card, opened by a tap on the
// people count or on a request's resident. At the top the next rank's needs, ticked as they are met, with
// pictures of what its gift ship brings; under them the open requests in words with their rewards. A done
// request is taken from here too. Owner: Interface.

import type { EarnerKind, EmpireStage, OpenRequest, Reward, StockId } from '@/empire/api';
import { ENTRIES } from '@/guide/entries';
import { t } from '@/i18n';
import { el, iconButton } from '../dom';
import { icon } from '../icons';
import { coins, COIN, stockIcon, stockName } from './counts';
import { RANK_TABLE, rankName } from './ranks';
import './empire.css';

const entryName = (id: string): string => {
  const e = ENTRIES.find((x) => x.id === id);
  return e ? t(e.name) : id;
};

/** An earner in a few words. */
export function earnerName(kind: EarnerKind): string {
  const names: Record<EarnerKind, string> = {
    stall: t('A market stall with somebody at it'),
    shop: t('A shop'),
    inn: t('An inn'),
    windmill: t('A windmill'),
    'wheat-field': t('A wheat field'),
    pier: t('A fisher’s pier'),
    orchard: t('An orchard'),
    smithy: t('A smithy'),
    watermill: t('A watermill'),
    barn: t('A barn'),
    greenhouse: t('A greenhouse'),
    bandstand: t('A bandstand'),
    theatre: t('A theatre'),
    quay: t('A quay'),
    port: t('A container port'),
    shipyard: t('A shipyard'),
    chest: t('A harbour chest'),
  };
  return names[kind];
}

/** What a request asks, in words. */
export function requestWords(r: OpenRequest): string {
  const w = r.want;
  switch (w.type) {
    case 'lesson':
      return {
        homes: t('Homes for three families'),
        stall: t('Set the market stall beside a path'),
        purse: t('Collect the stall’s first purse'),
        buy: t('Buy ten Blocks'),
        pier: t('Make the pier longer, then try the fisher’s job'),
      }[w.id];
    case 'build':
      return t('Build this: {name}', { name: entryName(w.entry) });
    case 'job': {
      const left = Math.max(0, w.count - w.done);
      if (w.job === 'fishing') return t({ one: 'Land {n} more fish', other: 'Land {n} more fish' }, { n: left });
      if (w.job === 'harvest') return t({ one: 'Mow {n} more square of wheat', other: 'Mow {n} more squares of wheat' }, { n: left });
      if (w.job === 'cannon') return t({ one: 'Hit a longship {n} more time', other: 'Hit a longship {n} more times' }, { n: left });
      return t('Take the helm of your ship');
    }
    case 'collect':
      return t('Collect {coins} coins from this: {earner}', { coins: coins(Math.max(0, w.coins - w.done)), earner: earnerName(w.from) });
  }
}

/** A reward as small pictures and numbers: coins first, then pieces. */
function rewardRow(reward: Reward | { stock: Partial<Record<StockId, number>> }): HTMLElement {
  const row = el('span', { class: 'lc-reward' });
  if ('coins' in reward && reward.coins) row.append(el('span', { class: 'lc-reward-item', html: `${COIN}<b>${coins(reward.coins)}</b>`, attrs: { title: t('Coins') } }));
  for (const [stock, n] of Object.entries(reward.stock ?? {}) as [StockId, number][]) {
    if (!n) continue;
    row.append(el('span', { class: 'lc-reward-item', html: `${stockIcon(stock)}<b>${coins(n)}</b>`, attrs: { title: stockName(stock) } }));
  }
  return row;
}

export interface Asks {
  readonly el: HTMLElement;
  readonly isOpen: boolean;
  open(): void;
  close(): boolean;
  /** Draws it again if it is open (the requests, the people or the earners changed). */
  refresh(): void;
}

export function createAsks(stage: EmpireStage, opts: { taken?(r: OpenRequest): void } = {}): Asks {
  const body = el('div', { class: 'lc-asks-body' });
  const card = el('div', { class: 'lc-card lc-welcome lc-asks', attrs: { 'data-ui': 'asks', role: 'dialog', 'aria-label': t('The town asks'), hidden: '' } }, [
    iconButton('close', t('Close'), { class: 'lc-welcome-close', attrs: { 'data-ui': 'asks-close' }, on: { click: () => api.close() } }),
    el('strong', { text: t('The town asks') }),
    body,
  ]);

  const need = (done: boolean, text: string): HTMLElement =>
    el('li', { class: `lc-need${done ? ' lc-need-done' : ''}`, attrs: { 'data-done': String(done) } }, [el('span', { class: 'lc-need-tick', html: done ? icon('tick') : '' }), el('span', { text })]);

  const draw = (): void => {
    const rank = stage.state.rank;
    const next = RANK_TABLE[rank + 1];
    const parts: HTMLElement[] = [];
    if (next) {
      const earners = stage.earners();
      const holds = new Set(stage.state.built);
      const needs: HTMLElement[] = [];
      needs.push(need(stage.people >= next.people, t('{n} people (now {have})', { n: next.people, have: stage.people })));
      for (const kind of next.earners) needs.push(need(earners.some((e) => e.kind === kind && e.staffed && !e.damaged), earnerName(kind)));
      for (const any of next.buildings) needs.push(need(any.some((id) => holds.has(id)), any.map(entryName).join(t(' or '))));
      if (next.ship) needs.push(need(stage.state.ships.length > 0, t('A ship launched from your shipyard')));
      if (next.islands) needs.push(need(Object.values(stage.state.regions).filter((r) => r.world !== null).length >= next.islands, t('{n} islands settled', { n: next.islands })));
      parts.push(
        el('div', { class: 'lc-asks-rank', attrs: { 'data-ui': 'asks-rank' } }, [
          el('p', { text: t('To become a {rank}:', { rank: rankName(next.rank) }) }),
          el('ul', { class: 'lc-needs' }, needs),
          el('p', { class: 'lc-gift-line', text: t('Its gift ship brings:') }),
          rewardRow({ stock: next.gift }),
        ]),
      );
    }
    const open = stage.requests().filter((r) => r.region === stage.state.at);
    const list = el('ul', { class: 'lc-requests', attrs: { 'data-ui': 'asks-requests' } });
    for (const r of open) {
      const take = r.done
        ? el('button', {
            class: 'lc-text-btn lc-primary',
            text: t('Take it'),
            attrs: { type: 'button', 'data-ui': 'request-take', 'data-n': String(r.n) },
            on: {
              click: () => {
                opts.taken?.(r);
                stage.requestSeen(r.n);
                draw();
              },
            },
          })
        : null;
      list.append(el('li', { class: `lc-request${r.done ? ' lc-request-done' : ''}`, attrs: { 'data-n': String(r.n) } }, [el('span', { class: 'lc-request-words', text: requestWords(r) }), rewardRow(r.reward), take]));
    }
    if (open.length > 0) parts.push(list);
    else parts.push(el('p', { class: 'lc-asks-none', text: t('Nothing just now. Keep building!') }));
    body.replaceChildren(...parts);
  };

  const api: Asks = {
    el: card,
    get isOpen() {
      return !card.hasAttribute('hidden');
    },
    open() {
      draw();
      card.removeAttribute('hidden');
    },
    close() {
      if (card.hasAttribute('hidden')) return false;
      card.setAttribute('hidden', '');
      return true;
    },
    refresh() {
      if (api.isOpen) draw();
    },
  };
  return api;
}
