// Mending what an attack broke (Fighting 30; src/life/lights/raid/mending). Owner: Fighting.
//
//   the tag    over each broken building, a hammer and its price: a click mends that one
//   the word   at the top while anything is broken: how many, the gold a second it costs her, "Mend all" with the whole
//              price, and Automend at its price till it is bought
//
//      ┌───────────────────────────────────────────────────────────────┐
//      │ 🔨 3 broken  −1.2/s   [ Mend all ▣6 ]  [ Automend ●5,000 ]     │
//      └───────────────────────────────────────────────────────────────┘
//
//   the row    Automend in the gold's card: its price, then its switch
//   Missions   "Mend: Bakery", "Mend your town: 3 broken"
//
// Nothing here decides anything: prices are the rules' `mendPrice`, paid as Mend's own click pays them.

import type { Vec3 } from '@/core/mat4';
import { CELL_H } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import type { LifeStage } from '@/life/api';
import { billOf, type Broken } from '@/life/lights/raid/mending/broken';
import lines from '@/life/lights/raid/mending/mending.lines';
import rules, { type Mending } from '@/life/lights/raid/mending/mending.rules';
import { brokenOf, mendNow } from '@/life/lights/raid/mending/mending.show';
import { actTag } from '@/life/lights/tag/tag';
import { addTodos } from '@/life/lights/todo';
import { el } from '../../dom';
import type { Empire } from '../api';
import { blockIcon } from '../block-icon';
import { COIN } from '../count';
import { goldText, kindName, rateText } from '../words';
import { shake } from './beside';

const BLOCK = blockIcon('lc-works-block');
const HAMMER = '<svg class="lc-mend-hammer" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20 13 9.500l1.800 1.600L5.800 21.500z" fill="#c99a62"/><path d="M10.500 6.500 15 3l6 5.500-2.300 2.700-2-1-1.600 1.600z" fill="#8d95a3"/></svg>'.replace(/(\.\d)00/g, '$1');
/** Tags at once. */
const TAGS = 12;

export interface MendingUi {
  readonly el: HTMLElement;
  /** The word at the top. */
  readonly bar: HTMLElement;
  frame(o: { map: boolean }): void;
  dispose(): void;
}
type Price = { blocks: number; gold: number };
const priceHtml = (p: Price, short: boolean): string => {
  const b = (n: number): string => `<b${short ? ' class="lc-short"' : ''}>${goldText(n)}</b>`;
  if (p.blocks <= 0 && p.gold <= 0) return `<b>${lines.line('mending.free')}</b>`;
  return `${p.blocks > 0 ? BLOCK + b(p.blocks) : ''}${p.gold > 0 ? COIN + b(p.gold) : ''}`;
};
/** What one building is mended with now: Blocks while she has them, else gold. */
export const payFor = (p: Price, has: Price): { price: Price; short: boolean } =>
  has.blocks >= p.blocks ? { price: { blocks: p.blocks, gold: 0 }, short: false } : { price: { blocks: 0, gold: p.gold }, short: has.gold < p.gold };

export const mendingOf = (e: Empire): Mending | null => contentOf(e, rules);

/** Automend's row in the gold's card: bought there, then switched. Null: not yet a thing she knows (nothing of hers has ever broken). */
export function automendRow(e: Empire, o: { short(): void; track(event: string, props: Record<string, string | number>): void }): HTMLElement | null {
  const m = mendingOf(e);
  if (!m || (!m.auto.owned && m.lost.length === 0 && e.gold < m.auto.price / 2)) return null;
  const { owned, on, price } = m.auto;
  const b = el('button', { class: 'lc-text-btn lc-automend', attrs: { type: 'button', 'data-act': 'automend', ...(owned ? { role: 'switch', 'aria-checked': String(on), 'aria-label': lines.line('mending.auto') } : {}) } }, [
    el('span', { class: 'lc-works-price', html: owned ? `<b>${lines.line(on ? 'mending.on' : 'mending.off')}</b>` : priceHtml({ blocks: 0, gold: price }, e.gold < price) }),
  ]);
  b.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (owned) return m.turn(!on);
    if (m.buy() === null) o.track('empire_automend', { gold: price });
    else {
      shake(b);
      o.short();
    }
  });
  return el('div', { class: 'lc-automend-row' }, [el('div', {}, [el('strong', { text: lines.line('mending.auto') }), el('p', { text: lines.line('mending.auto-what') })]), b]);
}

export function createMendingUi(o: {
  empire(): Empire;
  stage: LifeStage;
  worldToScreen(p: Vec3): readonly [number, number];
  say(text: string): void;
  shortGold(): void;
  paid(): void;
  track(event: string, props: Record<string, string | number>): void;
}): MendingUi {
  const root = el('div', { class: 'lc-survivors lc-mending', attrs: { 'data-ui': 'mending' } });
  const words = el('span', {}), less = el('span', { class: 'lc-mend-less' });
  const all = el('button', { class: 'lc-text-btn lc-primary', attrs: { type: 'button', 'data-act': 'mend-all' } });
  const auto = el('button', { class: 'lc-text-btn', attrs: { type: 'button', 'data-act': 'automend', title: lines.line('mending.auto-what') } });
  const bar = el('div', { class: 'lc-card lc-route-alert lc-mend-bar', attrs: { 'data-ui': 'mend-bar', role: 'status', hidden: '' } }, [el('span', { html: HAMMER, attrs: { style: 'display:inline-flex' } }), words, less, all, auto]);
  bar.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  const open = (): Broken[] => brokenOf(o.stage).filter((b) => !b.paid);
  const has = (): Price => ({ blocks: o.empire().blocks, gold: o.empire().gold });

  const mendAll = (): void => {
    const list = open();
    let n = 0;
    for (const b of list) if (mendNow(o.stage, b.cell) === null) n++;
    if (n > 0) o.paid();
    o.track('empire_mend_all', { n, of: list.length });
    if (n < list.length) {
      shake(all);
      o.shortGold();
      o.say(lines.line('mending.short'));
    }
  };
  all.addEventListener('click', (ev) => {
    ev.stopPropagation();
    mendAll();
  });
  auto.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const m = mendingOf(o.empire());
    if (!m) return;
    if (m.buy() === null) return o.track('empire_automend', { gold: m.auto.price });
    shake(auto);
    o.shortGold();
  });

  const tags: { el: HTMLButtonElement; key: string; cell: number; x: number; y: number }[] = [];
  const tagAt = (i: number): (typeof tags)[number] => {
    let tag = tags[i];
    if (tag) return tag;
    const made = { el: null as unknown as HTMLButtonElement, key: '', cell: 0, x: 0, y: 0 };
    made.el = actTag({
      ui: 'mend-tag', picture: HAMMER, words: '', how: 'click',
      act: () => {
        if (mendNow(o.stage, made.cell as never) === null) return o.paid();
        shake(made.el);
        o.shortGold();
      },
    });
    made.el.classList.add('lc-market-tag', 'lc-mend-tag');
    root.append(made.el);
    tags.push((tag = made));
    return tag;
  };
  const untodo = addTodos(o.stage, () => {
    const list = open(), b = list[0];
    const m = mendingOf(o.empire());
    if (!b || m?.auto.on) return [];
    return [{ id: 'mending', text: list.length === 1 ? lines.line('mending.todo-one', { name: kindName(b.kind) }) : lines.line('mending.todo', { n: list.length }), picture: 'mend', ...(m?.pier ? { hint: lines.line('mending.pier') } : {}), at: { x: b.x, z: b.z } }];
  });

  let key = '';
  return {
    el: root,
    bar,
    frame({ map }) {
      const e = o.empire(), m = mendingOf(e);
      const list = !m || e.raiding !== null ? [] : brokenOf(o.stage);
      let n = 0, waits = 0;
      if (list.length > 0) {
        const h = has();
        for (const b of list) {
          if (b.paid) continue;
          waits++;
          if (map || n >= TAGS) continue;
          const [x, sy] = o.worldToScreen([b.x, (b.top + 1.3) * CELL_H, b.z]);
          // (Two buildings side by side: the one behind has its tag above the other's.)
          let y = sy;
          for (let i = 0; i < n; i++) if (Math.abs(tags[i]!.x - x) < 70 && Math.abs(tags[i]!.y - y) < 30) [y, i] = [tags[i]!.y - 31, -1];
          const tag = tagAt(n++), { price, short } = payFor(e.mendPrice(b.squares), h);
          tag.cell = b.cell;
          tag.x = x;
          tag.y = y;
          const k = `${price.blocks}|${price.gold}|${short}|${b.kind}`;
          if (k !== tag.key) {
            tag.key = k;
            const how = tag.el.querySelector('.lc-act-how');
            tag.el.replaceChildren(tag.el.querySelector('svg')!, el('span', { class: 'lc-market-price', html: priceHtml(price, short) }), ...(how ? [how] : []));
            tag.el.classList.remove('lc-act-wordless', 'lc-act-picture');
            tag.el.title = lines.line('mending.todo-one', { name: kindName(b.kind) });
            tag.el.setAttribute('aria-label', tag.el.title);
          }
          tag.el.hidden = false;
          tag.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
        }
        const bill = billOf(list, (q) => e.mendPrice(q), h), rate = m!.rate, owned = m!.auto.owned;
        const k = `${waits}|${bill.blocks}|${bill.gold}|${bill.enough}|${rateText(rate)}|${owned}|${e.gold < m!.auto.price}`;
        if (k !== key && waits > 0) {
          key = k;
          words.textContent = lines.line('mending.broken', { n: waits });
          less.textContent = rate * 60 >= 0.05 ? rateText(rate).replace('+', '−') : '';
          all.innerHTML = `<span>${lines.line('mending.all')}</span><span class="lc-works-price">${priceHtml(bill, !bill.enough)}</span>`;
          auto.innerHTML = `<span>${lines.line('mending.auto')}</span><span class="lc-works-price">${priceHtml({ blocks: 0, gold: m!.auto.price }, e.gold < m!.auto.price)}</span>`;
          auto.hidden = owned;
        }
      }
      for (let i = n; i < tags.length; i++) if (!tags[i]!.el.hidden) tags[i]!.el.hidden = true;
      const hide = waits === 0 || map;
      if (bar.hidden !== hide) bar.hidden = hide;
    },
    dispose() {
      untodo();
      for (const t of tags) t.el.remove();
    },
  };
}
