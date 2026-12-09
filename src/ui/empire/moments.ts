// The interface's part in Empire's moments. Owner: Interface.
//
//   the rank        a few words over the town, as the unlock moment's: "Hamlet!", "The gift ship is on its
//                   way" (the festival on the square and the gift ship are the town owner's)
//   the keel        a price tag where the empty slip was tapped (design 8.2): lay a cog keel, a galleon keel
//   a new island    one line to name it, prefilled with the chart's name (design 8.3), at the top
//
// None of them is a panel: the words fade by themselves, the tag closes with any other tap.

import type { EmpireStage, Rank } from '@/empire/api';
import { t } from '@/i18n';
import { el } from '../dom';
import { COIN, coins } from './counts';
import { SHIPS } from '@/empire/tuning';
import { rankName } from './ranks';
import './empire.css';

/** How long the rank's words stay, ms (the unlock moment's animation, ui.css lc-unlock). */
const WORDS_MS = 3400;

/** "Hamlet!" and the line under it, floating over the middle of the town. */
export function rankWords(layer: HTMLElement, rank: Rank): HTMLElement {
  const node = el('div', { class: 'lc-unlock lc-rank-words', attrs: { 'data-ui': 'rank-words', 'data-rank': String(rank), role: 'status' } }, [
    // Landing is the founding: the settlers' cog is already here, and its crew carry the crates ashore. That is
    // said by the line under the coins until the crates open (index.ts): said here too, it was on screen twice.
    el('strong', { text: rank === 0 ? t('Your town is founded!') : t('{rank}!', { rank: rankName(rank) }) }),
    ...(rank === 0 ? [] : [el('span', { text: t('The gift ship is on its way') })]),
  ]);
  node.addEventListener('animationend', () => node.remove());
  window.setTimeout(() => node.remove(), WORDS_MS + 400);
  layer.append(node);
  return node;
}

export interface KeelTag {
  readonly el: HTMLElement;
  /** Opens the tag for a shipyard's slip at a point of the page (CSS pixels). */
  open(yard: string, x: number, y: number): void;
  close(): boolean;
  readonly isOpen: boolean;
}

export function createKeelTag(stage: EmpireStage, opts: { laid?(kind: 'cog' | 'galleon', cost: number): void; short?(): void }): KeelTag {
  const price = (kind: 'cog' | 'galleon'): number => SHIPS[kind].keel;
  const tag = el('div', { class: 'lc-pop lc-price-tag lc-keel-tag', attrs: { 'data-ui': 'keel-tag', role: 'group', hidden: '' } });
  const api: KeelTag = {
    el: tag,
    open(yard, x, y) {
      const row = (kind: 'cog' | 'galleon'): HTMLElement =>
        el('button', {
          class: 'lc-text-btn lc-buy',
          attrs: { type: 'button', 'data-ui': `keel-${kind}`, 'aria-disabled': String(stage.state.coins < price(kind)) },
          html: `<span>${kind === 'cog' ? t("Lay a cog's keel") : t("Lay a galleon's keel")}</span><span class="lc-buy-cost">${COIN}${coins(price(kind))}</span>`,
          on: {
            click: (e) => {
              e.stopPropagation();
              if (stage.layKeel(yard, kind)) {
                opts.laid?.(kind, price(kind));
                api.close();
                return;
              }
              const me = e.currentTarget as HTMLElement;
              me.classList.remove('lc-shake');
              void me.offsetWidth;
              me.classList.add('lc-shake');
              opts.short?.();
            },
          },
        });
      tag.replaceChildren(el('div', { class: 'lc-tag-name', text: t('The slip') }), row('cog'), row('galleon'));
      tag.removeAttribute('hidden');
      const w = tag.offsetWidth, h = tag.offsetHeight;
      const left = Math.min(Math.max(6, x - w / 2), window.innerWidth - w - 6);
      const top = Math.max(6, y - h - 14);
      tag.style.left = `${Math.round(left)}px`;
      tag.style.top = `${Math.round(top)}px`;
      tag.style.setProperty('--lc-tag-arrow', `${Math.round(x - left)}px`);
    },
    close() {
      if (tag.hasAttribute('hidden')) return false;
      tag.setAttribute('hidden', '');
      return true;
    },
    get isOpen() {
      return !tag.hasAttribute('hidden');
    },
  };
  return api;
}

/**
 * The field to name an island: opened only when the player asks (a tap on its name, or "Rename this island"
 * in the menu). Done names it; Cancel, Escape or a press anywhere else closes it with nothing changed.
 */
export function nameIsland(layer: HTMLElement, now: string, named: (name: string) => void): HTMLElement {
  layer.querySelector('[data-ui="name-island"]')?.remove();
  const input = el('input', { attrs: { type: 'text', maxlength: '32', value: now, 'aria-label': t('Name this island'), 'data-ui': 'island-name' } });
  const close = (): void => {
    node.remove();
    window.removeEventListener('pointerdown', outside, true);
  };
  const outside = (e: Event): void => {
    if (!(e.target instanceof Node && node.contains(e.target))) close();
  };
  const node = el('form', { class: 'lc-card lc-banner lc-name-island', attrs: { 'data-ui': 'name-island' } }, [
    el('span', { text: t('Name this island:') }),
    input,
    el('button', { class: 'lc-text-btn lc-primary', text: t('Done'), attrs: { type: 'submit' } }),
    el('button', { class: 'lc-text-btn', text: t('Cancel'), attrs: { type: 'button', 'data-ui': 'island-name-cancel' }, on: { click: close } }),
  ]);
  node.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = input.value.trim();
    close();
    if (name && name !== now) named(name);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    }
  });
  layer.append(node);
  window.addEventListener('pointerdown', outside, true);
  input.select();
  return node;
}

/**
 * A colony just settled (design 8.3): its name written over the town for a few seconds, the unlock
 * moment's words, with a small pencil mark. A tap on it opens the field; left alone it fades. Never waits.
 */
export function islandName(layer: HTMLElement, name: string, rename: () => void): HTMLElement {
  const node = el(
    'button',
    {
      class: 'lc-unlock lc-rank-words lc-island-name',
      attrs: { type: 'button', 'data-ui': 'island-name-words', 'aria-label': t('{name}. Rename this island', { name }) },
      on: {
        click: () => {
          node.remove();
          rename();
        },
      },
    },
    [el('strong', {}, [el('span', { text: name }), el('i', { class: 'lc-pencil', text: '✎', attrs: { 'aria-hidden': 'true' } })]), el('span', { text: t('A new island of yours') })],
  );
  node.addEventListener('animationend', () => node.remove());
  window.setTimeout(() => node.remove(), WORDS_MS + 400);
  layer.append(node);
  return node;
}
