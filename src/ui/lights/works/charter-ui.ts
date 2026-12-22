// A settlement's charter: the tag over its undyed standard, and the card (Home 18, part 2). Owner: Home.
//
//      ┌──────────────────────────────────┐
//      │ ⚑ Sandwick  Settlement charter  ✕ │
//      │ [▲ Timber    +50% Blocks …     ] │
//      │ [● Trade     +25% gold …       ] │
//      │ [⚓ Harbour   Ships cost …      ] │
//      └──────────────────────────────────┘
//
//   One press takes a charter: the first is free. Later the standard itself opens the card (it glows under the pointer);
//   the charter that flies is marked, the others carry the price of a change. What each gives is the rules' own numbers
//   (src/empire/lights/home/tuning.ts CHARTER); the standard is ../../../life/lights/home/charter/charter.show.ts.

import { CELL_H, keyX, keyY, keyZ } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { CHARTERS, settlementName, type CharterKind, type Settlement } from '@/empire/lights/home/realm';
import { CHARTER } from '@/empire/lights/home/tuning';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { standardAt, STANDARD_TOP } from '@/life/lights/home/charter/charter.show';
import { rayBox, YardHover, type Box3 } from '@/life/lights/ships/yard-hover';
import { actTag } from '@/life/lights/tag/tag';
import { addTapTargets } from '@/life/lights/taps';
import { el, iconButton } from '../../dom';
import type { Empire } from '../api';
import { COIN } from '../count';
import { goldText } from '../words';
import { boxOnScreen, shake, standBeside } from './beside';
import blockLines from './blockworks.lines';
import lines from './charter.lines';

const svg = (d: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const FLAG = svg('<path d="M12 2v20M5 5h14v11l-3.5-2.5L12 16l-3.5-2.5L5 16z"/>');
const MARK: Readonly<Record<CharterKind, string>> = {
  timber: svg('<path d="M12 3 7.5 9H10l-4 5h3.5L5 19h14l-4.5-5H18l-4-5h2.5zM12 19v3"/>'),
  trade: svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="5"/><path d="M12 9.5v5"/>'),
  harbour: svg('<circle cx="12" cy="5" r="2"/><path d="M12 7v14M8 10h8M4 14c.5 4 4 7 8 7s7.5-3 8-7M4 14l-1.5 2.5M4 14l2.8 1.5M20 14l1.5 2.5M20 14l-2.8 1.5"/>'),
};
const pct = (k: number): number => Math.round(Math.abs(k - 1) * 100);

export interface CharterUi {
  readonly el: HTMLElement;
  readonly open: string | null;
  at(x: number | null, y?: number): void;
  over(x: number, y: number): boolean;
  openTown(id: string): boolean;
  close(): boolean;
  frame(o: { map: boolean; free: boolean }): void;
  dispose(): void;
}

export function createCharterUi(o: {
  empire(): Empire;
  stage: LifeStage;
  worldToScreen(p: Vec3): readonly [number, number];
  screenToRay?(x: number, y: number): { origin: Vec3; dir: Vec3 } | undefined;
  only(): void;
  shortGold(): void;
  track(event: string, props: Record<string, string | number>): void;
}): CharterUi {
  const root = el('div', { class: 'lc-survivors lc-charter', attrs: { 'data-ui': 'charter' } });
  const title = el('strong', { attrs: { id: 'lc-charter-title' } });
  const body = el('div', { class: 'lc-lights-card-body' });
  const shut = iconButton('close', t('Close'), { class: 'lc-welcome-close' });
  const card = el('div', { class: 'lc-card lc-welcome lc-lights-card lc-trade-card lc-works-card lc-charter-card', attrs: { role: 'dialog', 'aria-labelledby': 'lc-charter-title', 'data-ui': 'charter-card', hidden: '' } }, [title, shut, body]);
  const lack = el('p', { class: 'lc-works-lack', attrs: { role: 'status' } });
  const glow = new YardHover(root);
  root.append(card);
  let open: string | null = null, drawn = '';
  let pointer: { x: number; y: number } | null = null;
  const tags = new Map<string, HTMLElement>();

  const towns = (): readonly Settlement[] => o.empire().realm?.settlements() ?? [];
  const boxNow = (id: string): Box3 | null => {
    const c = standardAt(o.stage, id);
    if (c === null) return null;
    const x = keyX(c) + 0.5, y = keyY(c) * CELL_H, z = keyZ(c) + 0.5;
    return { x0: x - 0.42, y0: y, z0: z - 0.42, x1: x + 0.42, y1: y + STANDARD_TOP, z1: z + 0.42 };
  };
  type V = { x: number; y: number; z: number };
  const under = (x: number, y: number): string | null => {
    const r = o.screenToRay?.(x, y);
    if (!r) return null;
    const l = Math.hypot(...r.dir) || 1;
    const ro = { x: r.origin[0], y: r.origin[1], z: r.origin[2] }, d = { x: r.dir[0] / l, y: r.dir[1] / l, z: r.dir[2] / l };
    let best: string | null = null, bd = Infinity;
    for (const s of towns()) {
      const b = boxNow(s.id), at = b && rayBox(ro, d, b);
      if (at !== null && at < bd) [bd, best] = [at, s.id];
    }
    return best;
  };
  const offTaps = addTapTargets(o.stage, () =>
    towns().map((s) => ({ hit: (ro: V, d: V) => { const b = boxNow(s.id); return b && rayBox(ro, d, b); }, act: () => void api.openTown(s.id), card: true })),
  );

  const what = (k: CharterKind): string =>
    k === 'harbour' ? lines.line('charter.harbour-what', { p: pct(CHARTER.harbour.price), r: pct(CHARTER.harbour.route) }) : lines.line(`charter.${k}-what`, { n: pct(CHARTER[k]) });

  const fill = (id: string): void => {
    const s = towns().find((x) => x.id === id), e = o.empire();
    if (!s) return void api.close();
    const poor = s.charter !== null && e.gold < CHARTER.change;
    const k = `${id}|${s.charter}|${poor}`;
    if (k === drawn) return;
    drawn = k;
    title.replaceChildren(el('span', { class: 'lc-works-pic lc-market-pic', html: FLAG }), el('span', {}, [el('span', { text: settlementName(towns(), id) }), el('small', { class: 'lc-charter-sub', text: lines.line('charter.title') })]));
    const rows: HTMLElement[] = CHARTERS.map((kind) => {
      const flies = s.charter === kind;
      const end = flies
        ? el('span', { class: 'lc-charter-flies', text: lines.line('charter.flies') })
        : s.charter !== null ? el('span', { class: 'lc-works-price', html: `${COIN}<b${poor ? ' class="lc-short"' : ''}>${goldText(CHARTER.change)}</b>` }) : null;
      const b = el('button', { class: 'lc-text-btn lc-charter-pick', attrs: { type: 'button', 'data-act': kind, 'aria-pressed': String(flies), ...(poor && !flies ? { 'aria-disabled': 'true' } : {}) } }, [
        el('span', { class: `lc-charter-cloth lc-charter-${kind}`, html: MARK[kind] }),
        el('span', { class: 'lc-charter-words' }, [el('span', { class: 'lc-charter-name' }, [el('b', { text: lines.line(`charter.${kind}`) }), ...(end ? [end] : [])]), el('span', { class: 'lc-charter-what', text: what(kind) })]),
      ]);
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (!flies) take(id, kind, b);
      });
      return b;
    });
    body.replaceChildren(el('div', { class: 'lc-charter-picks' }, rows), lack);
  };
  const take = (id: string, kind: CharterKind, b: HTMLElement): void => {
    const first = towns().find((x) => x.id === id)?.charter === null;
    const why = o.empire().realm.setCharter(id, kind);
    if (why === null) {
      lack.textContent = '';
      o.track('empire_charter', { kind, first: first ? 1 : 0 });
      // The first is taken and seen: the card steps out of the way of the cloth unrolling.
      if (first) return void api.close();
      return fill(id);
    }
    if (why !== 'gold') return;
    lack.textContent = blockLines.line('blockworks.short-gold', { n: goldText(Math.ceil(CHARTER.change - o.empire().gold)) });
    shake(b.querySelector('.lc-works-price'));
    o.shortGold();
  };

  shut.addEventListener('click', (ev) => {
    ev.stopPropagation();
    api.close();
  });
  card.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  card.addEventListener('click', (ev) => ev.stopPropagation());
  const onKey = (ev: KeyboardEvent): void => {
    if (ev.key !== 'Escape' || !open) return;
    ev.stopImmediatePropagation();
    api.close();
  };
  window.addEventListener('keydown', onKey, true);

  const paintTags = (map: boolean): void => {
    for (const s of towns()) {
      const b = !map && s.charter === null && open !== s.id ? boxNow(s.id) : null;
      let tag = tags.get(s.id);
      if (b && !tag) {
        tag = actTag({ ui: 'charter-tag', picture: FLAG, words: lines.line('charter.tag'), how: 'click', act: () => void api.openTown(s.id) });
        tag.classList.add('lc-market-tag', 'lc-charter-tag');
        tags.set(s.id, tag);
        root.insertBefore(tag, card);
      }
      if (!tag) continue;
      if (b) {
        const [x, y] = o.worldToScreen([(b.x0 + b.x1) / 2, b.y1, (b.z0 + b.z1) / 2]);
        const to = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`;
        if (tag.style.transform !== to) tag.style.transform = to;
      }
      if (tag.hidden === (b !== null)) tag.hidden = b === null;
    }
  };

  const api: CharterUi = {
    el: root,
    get open() {
      return open;
    },
    at(x, y) {
      pointer = x === null ? null : { x, y: y ?? 0 };
    },
    over: (x, y) => under(x, y) !== null,
    openTown(id) {
      if (!boxNow(id)) return false;
      o.only();
      open = id;
      drawn = '';
      lack.textContent = '';
      card.hidden = false;
      fill(id);
      return open !== null;
    },
    close() {
      if (!open) return false;
      open = null;
      card.hidden = true;
      return true;
    },
    frame({ map, free }) {
      if (!o.empire().realm) return;
      paintTags(map);
      const id = open ?? (free && !map && pointer ? under(pointer.x, pointer.y) : null);
      const b = id ? boxNow(id) : null, shape = b && !map ? boxOnScreen(b, o.worldToScreen) : null;
      glow.paint(shape && id ? id : null, shape, open || !id ? '' : settlementName(towns(), id));
      if (!open) return;
      if (map || !b || root.parentElement?.querySelector('.lc-lights-card:not([hidden]):not(.lc-charter-card)')) return void api.close();
      fill(open);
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
