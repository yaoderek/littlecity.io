// The almanac's Fish page (design 10): every kind a line can bring up, each drawn as a small ink fish in
// its own colours once it has been landed (how many, and the longest), and as a pencilled shape with a
// word on where and when it bites until then. The almanac (src/ui/guide.ts, the interface's) shows the
// element `fishPage(empire)` returns as one of its pages (docs/empire/requests/jobs.md asks for the hook).

import { t } from '@/i18n';
import { mixColor } from '@/parts/ground/kit';
import { PALETTE } from '@/style/palette';
import type { EmpireStage } from '../api';
import { catchName, FISH, ODDITIES, type CatchKind, type FishSpec } from './catch';
import { el } from './dom';
import { fishRecord } from './record';
import './jobs.css';

const css = (c: string | readonly [number, number, number]): string => (typeof c === 'string' ? c : `rgb(${c.map((v) => Math.round(v)).join(',')})`);

/** A fish drawn in a few strokes: its body in two colours, a tail, an eye. Grey and dashed until landed. */
function fishPicture(f: FishSpec | null, kind: CatchKind, landed: boolean): string {
  const ink = PALETTE.ink;
  if (!f) {
    // The oddities: a boot, a bottle, a chest.
    const fill = landed ? PALETTE.wood : 'none';
    const dash = landed ? '' : ' stroke-dasharray="3 3"';
    const shape =
      kind === 'boot'
        ? `<path d="M20 8h12v18l12 4v8H18z" fill="${landed ? PALETTE.trunk : 'none'}"/>`
        : kind === 'bottle'
          ? `<path d="M28 6h6v8l4 6v18H24V20l4-6z" fill="${landed ? css(mixColor(PALETTE.leafDark, PALETTE.glass, 0.4)) : 'none'}"/><path d="M28 26h6v8h-6z" fill="${landed ? PALETTE.paper : 'none'}"/>`
          : `<path d="M14 18h34v20H14z" fill="${fill}"/><path d="M14 18c0-8 34-8 34 0" fill="${fill}"/><path d="M29 24h4v6h-4z" fill="${landed ? PALETTE.yellow : 'none'}"/>`;
    return `<svg viewBox="0 0 62 44" aria-hidden="true" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"${dash}>${shape}</svg>`;
  }
  const deep = f.look.shape === 'flat' ? 13 : f.look.shape === 'long' ? 5 : 9;
  const back = landed ? css(f.look.back) : 'none';
  const belly = landed ? css(f.look.belly) : 'none';
  const dash = landed ? '' : ' stroke-dasharray="3 3"';
  const top = 22 - deep, bottom = 22 + deep;
  const bars = landed && f.look.bars ? [24, 30, 36, 42].map((x) => `<path d="M${x} ${top + 3}v${deep - 2}" stroke-width="2.2" stroke="${ink}" opacity="0.45"/>`).join('') : '';
  return (
    `<svg viewBox="0 0 62 44" aria-hidden="true" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"${dash}>` +
    `<path d="M6 22 L1 ${22 - deep * 0.9} L3 22 L1 ${22 + deep * 0.9} Z" fill="${back}"/>` +
    `<path d="M8 22 C16 ${top} 40 ${top - 2} 56 22 Z" fill="${back}"/>` +
    `<path d="M8 22 C16 ${bottom} 40 ${bottom + 2} 56 22 Z" fill="${belly}"/>` +
    bars +
    `<circle cx="49" cy="${22 - deep * 0.3}" r="1.6" fill="${landed ? ink : 'none'}"/>` +
    `</svg>`
  );
}

/** Where and when a kind bites, in a few words. */
function whenItBites(f: FishSpec | null, kind: CatchKind): string {
  if (!f) return kind === 'chest' ? t('Rarely, anywhere') : t('Now and then, anywhere');
  if (f.shoals) return t('Off a Rich shoals island, or at a shoal at sea');
  if (f.parts?.length === 1 && f.parts[0] === 'night') return t('At night');
  if (f.rain) return t('At dusk and dawn, and in the rain');
  if (f.parts && !f.parts.includes('day')) return t('From dusk to dawn');
  if (f.seasons?.length === 2 && f.seasons.includes('summer') && f.seasons.includes('autumn')) return t('In summer and autumn');
  if (f.seasons?.includes('winter')) return t('In the cold months');
  return t('All year');
}

/** The Fish page: an element for the almanac to show. Read again each time it is opened. */
export function fishPage(empire: EmpireStage): HTMLElement {
  const record = fishRecord(empire);
  const kinds: { kind: CatchKind; spec: FishSpec | null }[] = [...FISH.map((f) => ({ kind: f.kind as CatchKind, spec: f })), ...ODDITIES.map((o) => ({ kind: o.kind as CatchKind, spec: null }))];
  const landedKinds = FISH.filter((f) => (record[f.kind]?.n ?? 0) > 0).length;
  const cards = kinds.map(({ kind, spec }) => {
    const r = record[kind];
    const landed = (r?.n ?? 0) > 0;
    const picture = el('div', { class: 'lc-fishpage-pic' });
    picture.innerHTML = fishPicture(spec, kind, landed);
    const lines: (Node | string)[] = [picture, el('b', { text: landed ? catchName(kind) : t('Not landed yet') })];
    if (landed && spec) lines.push(el('span', { text: t({ one: '{n} landed, the longest {cm} cm', other: '{n} landed, the longest {cm} cm' }, { n: r!.n, cm: r!.best }) }));
    else if (landed) lines.push(el('span', { text: t({ one: 'Found once', other: 'Found {n} times' }, { n: r!.n }) }));
    else lines.push(el('span', { text: whenItBites(spec, kind) }));
    return el('li', { class: `lc-fishpage-card${landed ? '' : ' lc-fishpage-unknown'}`, attrs: { 'data-kind': kind } }, lines);
  });
  return el('section', { class: 'lc-fishpage', attrs: { 'data-ui': 'fish-page' } }, [
    el('h2', { text: t('Fish') }),
    el('p', { text: t('{n} of {all} kinds landed. Fish from the pier yourself: tap the hand over the fisher.', { n: landedKinds, all: FISH.length }) }),
    el('ul', {}, cards),
  ]);
}
