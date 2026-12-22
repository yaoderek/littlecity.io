// The great works' tags and their card (Home 18, part 2). Owner: Home.
//
//   the tag    over the ground staked out on the water: the work's name. While one is being built its tag carries the
//              price of its next stage, and the others' stakes are gone. A click opens the card.
//   the card   what it gives her, four pips for its four stages, and one button that buys the next with gold and Blocks
//
//      ┌───────────────────────────────┐
//      │ ⚓ Sea fort                  ✕ │
//      │ Raiders keep away from your harbour │
//      │ ▰▰▱▱                          │
//      │ [ Build on    ●1,800 ▣30 ]    │
//      └───────────────────────────────┘
//
//   standing   it glows under the pointer; a click opens the same card, saying what it gives.
//
// Nothing here decides anything: prices, stages and which may be built are the rules' (src/empire/lights/home/realm.ts);
// where each stands is ../../../life/lights/home/great/great.show.ts.

import type { Vec3 } from '@/core/mat4';
import { FOOTPRINT, type Site } from '@/empire/lights/home/great-sites';
import type { GreatKind, GreatState } from '@/empire/lights/home/realm';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { greatAt } from '@/life/lights/home/great/great.show';
import { rayBox, YardHover, type Box3 } from '@/life/lights/ships/yard-hover';
import { actTag } from '@/life/lights/tag/tag';
import { addTapTargets } from '@/life/lights/taps';
import { GREAT_TOP } from '@/parts/lights/great-works';
import { el, iconButton } from '../../dom';
import type { Empire } from '../api';
import { blockIcon } from '../block-icon';
import { COIN } from '../count';
import { goldText } from '../words';
import { boxOnScreen, shake, standBeside } from './beside';
import blockLines from './blockworks.lines';
import lines from './great.lines';

const BLOCK = blockIcon('lc-works-block');
const svg = (d: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const GREAT_ICON: Readonly<Record<GreatKind, string>> = {
  market: svg('<path d="M3 11 12 4l9 7zM5 11v9M10 11v9M14 11v9M19 11v9M3 20h18"/><path d="M12 4V1.6l3 1-3 1"/>'),
  dock: svg('<path d="M2 20V9h4v7h12V9h4v11z"/><path d="M8 12h8l-1.4 3H9.4zM12 12V4l4 5h-4"/>'),
  fort: svg('<path d="M4 20V9h3v2h2V9h2v2h2V9h2v2h2V9h3v11z"/><path d="M12 9V3l4 1.5L12 6M10 20v-3.5a2 2 0 0 1 4 0V20"/>'),
};

export interface GreatUi {
  readonly el: HTMLElement;
  readonly open: GreatKind | null;
  at(x: number | null, y?: number): void;
  over(x: number, y: number): boolean;
  openWork(kind: GreatKind): boolean;
  close(): boolean;
  frame(o: { map: boolean; free: boolean }): void;
  dispose(): void;
}

/** A work's box in the world (its footprint, up to its top at this stage). */
export function boxOf(kind: GreatKind, s: Site, stage: number): Box3 {
  const { w, l } = FOOTPRINT[kind], ax = Math.abs(s.dz) * (w / 2), az = Math.abs(s.dx) * (w / 2);
  const x1 = s.x + s.dx * l, z1 = s.z + s.dz * l;
  return { x0: Math.min(s.x, x1) - ax, y0: 0.4, z0: Math.min(s.z, z1) - az, x1: Math.max(s.x, x1) + ax, y1: GREAT_TOP[kind][stage]!, z1: Math.max(s.z, z1) + az };
}

export function createGreatUi(o: {
  empire(): Empire;
  stage: LifeStage;
  worldToScreen(p: Vec3): readonly [number, number];
  screenToRay?(x: number, y: number): { origin: Vec3; dir: Vec3 } | undefined;
  only(): void;
  shortGold(): void;
  shortBlocks(): void;
  /** Blocks were paid by the card: the count shows them at once. */
  paid(): void;
  track(event: string, props: Record<string, string | number>): void;
}): GreatUi {
  const root = el('div', { class: 'lc-survivors lc-great', attrs: { 'data-ui': 'great' } });
  const title = el('strong', { attrs: { id: 'lc-great-title' } });
  const body = el('div', { class: 'lc-lights-card-body' });
  const shut = iconButton('close', t('Close'), { class: 'lc-welcome-close' });
  const card = el('div', { class: 'lc-card lc-welcome lc-lights-card lc-trade-card lc-works-card lc-great-card', attrs: { role: 'dialog', 'aria-labelledby': 'lc-great-title', 'data-ui': 'great-card', hidden: '' } }, [title, shut, body]);
  const lack = el('p', { class: 'lc-works-lack', attrs: { role: 'status' } });
  const glow = new YardHover(root);
  let open: GreatKind | null = null, drawn = '';
  let pointer: { x: number; y: number } | null = null;

  const works = (): readonly GreatState[] => o.empire().realm?.greats() ?? [];
  const work = (k: GreatKind): GreatState | undefined => works().find((g) => g.kind === k);
  const tags = new Map<GreatKind, { el: HTMLElement; key: string }>();
  for (const kind of ['market', 'dock', 'fort'] as const) {
    const b = actTag({ ui: `great-tag-${kind}`, picture: GREAT_ICON[kind], words: '', how: 'click', act: () => void api.openWork(kind) });
    b.classList.add('lc-market-tag', 'lc-great-tag');
    tags.set(kind, { el: b, key: '' });
    root.append(b);
  }
  root.append(card);

  const boxNow = (g: GreatState): Box3 | null => {
    const s = greatAt(o.stage, g.kind);
    return s ? boxOf(g.kind, s, g.stage) : null;
  };
  type V = { x: number; y: number; z: number };
  const met = (ro: V, d: V, begun = true): { kind: GreatKind; at: number } | null => {
    let best: { kind: GreatKind; at: number } | null = null;
    for (const g of works()) {
      if (begun && g.stage === 0) continue;
      const b = boxNow(g), at = b && rayBox(ro, d, b);
      if (at !== null && at !== undefined && (!best || at < best.at)) best = { kind: g.kind, at };
    }
    return best;
  };
  const under = (x: number, y: number): GreatKind | null => {
    const r = o.screenToRay?.(x, y);
    if (!r) return null;
    const l = Math.hypot(...r.dir) || 1;
    return met({ x: r.origin[0], y: r.origin[1], z: r.origin[2] }, { x: r.dir[0] / l, y: r.dir[1] / l, z: r.dir[2] / l })?.kind ?? null;
  };
  const offTaps = addTapTargets(o.stage, () =>
    works()
      .filter((g) => g.stage > 0)
      .map((g) => ({ hit: (ro: V, d: V) => { const b = boxNow(g); return b && rayBox(ro, d, b); }, act: () => void api.openWork(g.kind), card: true })),
  );

  const priceHtml = (g: GreatState, e: Empire): string =>
    `${COIN}<b${e.gold < g.price.gold ? ' class="lc-short"' : ''}>${goldText(g.price.gold)}</b>${BLOCK}<b${e.blocks < g.price.blocks ? ' class="lc-short"' : ''}>${goldText(g.price.blocks)}</b>`;

  const fill = (kind: GreatKind): void => {
    const g = work(kind), e = o.empire();
    if (!g || (!g.offered && g.stage === 0)) return void api.close();
    const done = g.stage >= 4;
    const k = `${kind}|${g.stage}|${g.waits}|${e.gold < g.price.gold}|${e.blocks < g.price.blocks}`;
    if (k === drawn) return;
    drawn = k;
    title.replaceChildren(el('span', { class: 'lc-works-pic lc-market-pic', html: GREAT_ICON[kind] }), el('span', { text: lines.line(`great.${kind}`) }));
    const rows: HTMLElement[] = [
      el('p', { class: 'lc-great-what', text: lines.line(`great.${kind}-what`) }),
      el('div', { class: 'lc-works-pips', attrs: { role: 'img', 'aria-label': `${g.stage}/4` } }, [1, 2, 3, 4].map((n) => el('i', { class: n <= g.stage ? 'lc-pip-on' : '' }))),
    ];
    if (done) rows.push(el('p', { class: 'lc-works-top', text: lines.line('great.done') }));
    else {
      const lacks = e.gold < g.price.gold || e.blocks < g.price.blocks;
      const b = el('button', { class: 'lc-text-btn lc-primary lc-works-grow', attrs: { type: 'button', 'data-act': 'build', 'aria-disabled': String(lacks) } }, [
        el('span', { text: lines.line(g.stage === 0 ? 'great.begin' : g.stage === 3 ? 'great.finish' : 'great.on') }),
        el('span', { class: 'lc-works-price', html: priceHtml(g, e) }),
      ]);
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        build(kind, b);
      });
      rows.push(el('div', { class: 'lc-find-acts' }, [b]), lack);
    }
    body.replaceChildren(...rows);
  };
  const build = (kind: GreatKind, b: HTMLElement): void => {
    const e = o.empire(), g = work(kind);
    if (!g) return;
    const why = e.realm.buildGreat(kind, greatAt(o.stage, kind));
    if (why === null) {
      lack.textContent = '';
      o.paid();
      o.track('empire_great_built', { kind, stage: g.stage + 1 });
      fill(kind);
      return;
    }
    const gold = Math.ceil(g.price.gold - e.gold), blocks = Math.ceil(g.price.blocks - e.blocks);
    lack.textContent = [gold > 0 ? blockLines.line('blockworks.short-gold', { n: goldText(gold) }) : '', blocks > 0 ? blockLines.line('blockworks.short-blocks', { n: blocks }) : ''].filter(Boolean).join(' · ');
    shake(b.querySelector('.lc-works-price'));
    if (gold > 0) o.shortGold();
    if (blocks > 0) o.shortBlocks();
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
    const e = o.empire();
    for (const g of works()) {
      const tag = tags.get(g.kind)!, s = greatAt(o.stage, g.kind);
      const show = !map && open !== g.kind && g.offered && !g.waits && g.stage < 4 && s !== null;
      if (show) {
        const { l } = FOOTPRINT[g.kind];
        const [x, y] = o.worldToScreen([s.x + (s.dx * l) / 2, g.stage === 0 ? 0.7 : GREAT_TOP[g.kind][g.stage]!, s.z + (s.dz * l) / 2]);
        const k = `${g.stage > 0}`;
        if (k !== tag.key) {
          tag.key = k;
          const how = tag.el.querySelector('.lc-act-how');
          const price = g.stage > 0 ? [el('span', { class: 'lc-market-price', html: `${COIN}<b>${goldText(g.price.gold)}</b>${BLOCK}<b>${g.price.blocks}</b>` })] : [];
          tag.el.replaceChildren(...[...tag.el.querySelectorAll('svg')].slice(0, 1), el('b', { text: lines.line(`great.${g.kind}`) }), ...price, ...(how ? [how] : []));
          tag.el.classList.remove('lc-act-wordless', 'lc-act-picture');
          tag.el.title = lines.line(`great.${g.kind}-what`);
          tag.el.setAttribute('aria-label', `${lines.line(`great.${g.kind}`)}. ${lines.line(`great.${g.kind}-what`)}`);
        }
        const poor = g.stage > 0 && (e.gold < g.price.gold || e.blocks < g.price.blocks);
        if (tag.el.classList.contains('lc-sea-lacking') !== poor) tag.el.classList.toggle('lc-sea-lacking', poor);
        const to = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`;
        if (tag.el.style.transform !== to) tag.el.style.transform = to;
      }
      if (tag.el.hidden === show) tag.el.hidden = !show;
    }
  };

  const api: GreatUi = {
    el: root,
    get open() {
      return open;
    },
    at(x, y) {
      pointer = x === null ? null : { x, y: y ?? 0 };
    },
    over: (x, y) => under(x, y) !== null,
    openWork(kind) {
      if (!work(kind) || !greatAt(o.stage, kind)) return false;
      o.only();
      open = kind;
      drawn = '';
      lack.textContent = '';
      card.hidden = false;
      fill(kind);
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
      const kind = open ?? (free && !map && pointer ? under(pointer.x, pointer.y) : null);
      const g = kind ? work(kind) : undefined, b = g ? boxNow(g) : null;
      const shape = b && !map ? boxOnScreen(b, o.worldToScreen) : null;
      glow.paint(shape && kind && g!.stage > 0 ? kind : null, g && g.stage > 0 ? shape : null, open || !kind ? '' : lines.line(`great.${kind}`));
      if (!open) return;
      if (map || root.parentElement?.querySelector('.lc-lights-card:not([hidden]):not(.lc-great-card)')) return void api.close();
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
