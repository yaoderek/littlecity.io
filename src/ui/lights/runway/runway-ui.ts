// The runway's card (Fighting 48): the shipyard's shop, for planes. Owner: Fighting.
//
//   ┌────────────────────────────┐    pointing at the runway: it glows, with its name
//   │ Runway                   ✕ │    a click: this card beside it. A tile for each plane: not hers yet, "Build" and its
//   │ ┌───────┐┌───────┐┌──────┐ │    price; hers, "Fly" (F); on its way back, the seconds left, and "Now" for a little gold
//   │ │ (pic) ││ (pic) ││ (pic)│ │
//   │ │Glider ││Biplane││Blimp │ │
//   │ │  Fly  ││ Build ││Build │ │
//   │ └───────┘└───────┘└──────┘ │
//   └────────────────────────────┘
// Nothing here decides anything: the planes are src/life/lights/sky/planes.rules.ts's.

import { CELL_H, type CellKey } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import type { World } from '@/core/world';
import { contentOf } from '@/empire/lights/shared/content';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { rayBox, YardHover, type Box3 } from '@/life/lights/ships/yard-hover';
import { setCard, takeUp } from '@/life/lights/sky/hook';
import planesRules, { PLANE_LIST, type Planes } from '@/life/lights/sky/planes.rules';
import lines from '@/life/lights/sky/sky.lines';
import { onStrip, STRIP, stripsOf, type Strip } from '@/life/lights/sky/strip';
import { addTapTargets } from '@/life/lights/taps';
import type { PlaneKind } from '@/parts/lights/planes/planes';
import { el, iconButton } from '../../dom';
import type { Empire } from '../api';
import { blockIcon } from '../block-icon';
import { COIN } from '../count';
import { boxOnScreen, shake, standBeside } from '../works/beside';
import yardLines from '../yard.lines';
import '../shipyard.css';
import './runway.css';

export interface RunwayUi {
  readonly el: HTMLElement;
  readonly open: boolean;
  at(x: number | null, y?: number): void;
  over(x: number, y: number): boolean;
  /** Opens the card of her first runway; false: none stands. */
  show(): boolean;
  close(): boolean;
  /** F: the plane on the strip takes off; none there, or on her way back: the card. False: she has no runway. */
  fly(): boolean;
  /** A runway stands. */
  readonly stands: boolean;
  frame(o: { map: boolean; free: boolean }): void;
  dispose(): void;
}

/** The hangar's box and the strip's, in the world. */
export function boxesOf(s: Strip): Box3[] {
  const box = (from: number, to: number, high: number): Box3 => {
    const a = onStrip(s, from, -STRIP.wide / 2), b = onStrip(s, to, STRIP.wide / 2);
    return { x0: Math.min(a.x, b.x), z0: Math.min(a.z, b.z), x1: Math.max(a.x, b.x), z1: Math.max(a.z, b.z), y0: s.y, y1: s.y + high };
  };
  return [box(-0.5, STRIP.shed - 0.5, 2.6 * CELL_H), box(STRIP.shed - 0.5, STRIP.long - 0.5, 0.14)];
}

export function createRunwayUi(o: {
  empire(): Empire;
  stage: LifeStage;
  world(): World;
  worldToScreen(p: Vec3): readonly [number, number];
  screenToRay?(x: number, y: number): { origin: Vec3; dir: Vec3 } | undefined;
  only(): void;
  shortGold(): void;
  track?(event: string, props: Record<string, string | number>): void;
}): RunwayUi {
  const root = el('div', { class: 'lc-survivors lc-runway', attrs: { 'data-ui': 'runway' } });
  const body = el('div', { class: 'lc-lights-card-body' });
  const shut = iconButton('close', t('Close'), { class: 'lc-welcome-close' });
  const card = el('div', { class: 'lc-card lc-welcome lc-lights-card lc-trade-card lc-yard-card lc-runway-card', attrs: { role: 'dialog', 'aria-labelledby': 'lc-runway-title', 'data-ui': 'runway-card', hidden: '' } }, [
    el('strong', { class: 'lc-town-title', text: lines.line('sky.runway'), attrs: { id: 'lc-runway-title' } }),
    shut,
    body,
  ]);
  root.append(card);
  const glow = new YardHover(root);
  let open: CellKey | null = null, drawn = '', pointer: { x: number; y: number } | null = null;
  let said: { kind: PlaneKind; until: number } | null = null;

  let seen: World | null = null, list: Strip[] = [];
  const strips = (): Strip[] => {
    const w = o.world();
    if (w !== seen) [seen, list] = [w, stripsOf(w)];
    return list;
  };
  const planes = (): Planes | null => contentOf(o.empire(), planesRules);
  type V = { x: number; y: number; z: number };
  const hits = (s: Strip, ro: V, d: V): number | null => boxesOf(s).reduce<number | null>((best, b) => {
    const at = rayBox(ro, d, b);
    return at !== null && (best === null || at < best) ? at : best;
  }, null);
  const under = (x: number, y: number): Strip | null => {
    const r = strips().length ? o.screenToRay?.(x, y) : undefined;
    if (!r) return null;
    const l = Math.hypot(...r.dir) || 1, ro = { x: r.origin[0], y: r.origin[1], z: r.origin[2] }, d = { x: r.dir[0] / l, y: r.dir[1] / l, z: r.dir[2] / l };
    let best: Strip | null = null, bd = Infinity;
    for (const s of strips()) {
      const at = hits(s, ro, d);
      if (at !== null && at < bd) [bd, best] = [at, s];
    }
    return best;
  };
  const offTaps = addTapTargets(o.stage, () => strips().map((s) => ({ hit: (ro: V, d: V) => hits(s, ro, d), act: () => opens(s), card: true })));

  const coins = (gold: number, blocks = 0): HTMLElement[] => [
    el('span', { class: 'lc-dock-ico', html: COIN }), el('span', { text: gold.toLocaleString() }),
    ...(blocks ? [el('span', { class: 'lc-dock-ico lc-yard-tile-blocks', html: blockIcon('lc-dock-block') }), el('span', { class: 'lc-yard-tile-n', text: blocks.toLocaleString() })] : []),
  ];
  const now = (): number => performance.now();
  const tooDear = (kind: PlaneKind, gold: boolean): void => {
    said = { kind, until: now() + 1800 };
    if (gold) o.shortGold();
    fill();
    shake(body.querySelector(`[data-ui="plane-price-${kind}"]`));
  };
  const flies = (kind: PlaneKind, from: CellKey | null = open): void => {
    const s = strips().find((q) => q.first === from), p = planes();
    if (!s || !p?.has(kind) || p.waits(kind) > 0) return;
    p.choose(kind);
    if (takeUp(o.stage, kind, s)) {
      o.track?.('empire_plane_flown', { kind, flight: p.flown(kind) + 1 });
      api.close();
    }
  };
  const press = (kind: PlaneKind): void => {
    const p = planes(), e = o.empire();
    if (!p) return;
    if (!p.has(kind)) {
      const { gold, blocks } = p.price(kind);
      if (e.gold < gold || e.blocks < blocks) return tooDear(kind, e.gold < gold);
      if (p.build(kind)) o.track?.('empire_plane_built', { kind, gold });
      return fill();
    }
    if (p.waits(kind) <= 0) return flies(kind);
    if (e.gold < p.hurryFor(kind)) return tooDear(kind, true);
    p.hurry(kind);
    fill();
  };
  const tile = (kind: PlaneKind): HTMLElement => {
    const p = planes()!, e = o.empire(), has = p.has(kind), waits = Math.ceil(p.waits(kind)), away = has && waits > 0, price = p.price(kind);
    const gold = has ? (away ? p.hurryFor(kind) : 0) : price.gold, blocks = has ? 0 : price.blocks, fewGold = Math.max(0, gold - e.gold), fewBlocks = Math.max(0, blocks - e.blocks), few = fewGold > 0 || fewBlocks > 0;
    const tells = few && said?.kind === kind && now() < said.until;
    const word = !has ? t('Build') : away ? lines.line('sky.hurry') : lines.line('sky.fly');
    const cost = gold || blocks ? el('span', { class: 'lc-dock-cost lc-ship-price', attrs: { 'data-ui': `plane-price-${kind}` } }, tells ? [el('span', { text: fewGold ? yardLines.line('yard.more-gold', { gold: fewGold.toLocaleString() }) : yardLines.line('yard.more-blocks', { n: fewBlocks.toLocaleString() }) })] : coins(gold, blocks)) : null;
    const b = el('button', { class: `lc-text-btn lc-ship-build lc-yard-tile-buy${has && !away ? ' lc-primary' : ''}${tells ? ' lc-yard-tile-short' : ''}${few && !tells ? ' lc-yard-few' : ''}${fewGold ? ' lc-yard-few-gold' : ''}${fewBlocks ? ' lc-yard-few-blocks' : ''}`, attrs: { type: 'button', 'data-ui': `plane-${kind}`, 'aria-label': `${word}: ${lines.line(`sky.${kind}`)}`, ...(few ? { 'aria-disabled': 'true' } : {}) } }, [el('span', { class: 'lc-yard-tile-word', text: word }), ...(cost ? [cost] : [])]);
    b.addEventListener('click', () => press(kind));
    return el('div', { class: `lc-yard-tile${has ? ' lc-runway-hers' : ''}${away ? ' lc-runway-away' : ''}`, attrs: { 'data-plane': kind } }, [
      el('span', { class: 'lc-yard-tile-pic' }, [el('img', { class: 'lc-ship-portrait', attrs: { src: `${import.meta.env.BASE_URL}ships/plane-${kind}.webp`, alt: '', width: '640', height: '480', decoding: 'sync', draggable: 'false' } })]),
      el('span', { class: 'lc-ship-name lc-yard-tile-name', text: lines.line(`sky.${kind}`) }),
      el('span', { class: 'lc-yard-tile-role', text: away ? lines.line('sky.back-in', { s: waits }) : lines.line(`sky.${kind}-for`) }),
      b,
    ]);
  };
  const fill = (): void => {
    const p = planes(), e = o.empire();
    if (!p) return;
    const k = PLANE_LIST.map((q) => `${p.has(q)}${Math.ceil(p.waits(q))}${e.gold >= (p.has(q) ? p.hurryFor(q) : p.price(q).gold)}${e.blocks >= p.price(q).blocks}`).join() + (said && now() < said.until ? `${said.kind}${e.gold}` : '');
    if (k === drawn) return;
    drawn = k;
    // (The button in use keeps the keys as the tiles are drawn anew.)
    const at = (document.activeElement as HTMLElement | null)?.dataset?.ui;
    body.replaceChildren(el('div', { class: 'lc-yard-tiles' }, PLANE_LIST.map(tile)), ...(p.have.length ? [] : [el('p', { class: 'lc-yard-slip-free', text: lines.line('sky.lead') })]));
    if (at?.startsWith('plane-')) body.querySelector<HTMLElement>(`[data-ui="${at}"]`)?.focus();
  };
  const opens = (s: Strip): void => {
    o.only();
    open = s.first;
    drawn = '';
    card.hidden = false;
    fill();
  };
  shut.addEventListener('click', (ev) => {
    ev.stopPropagation();
    api.close();
  });
  card.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  card.addEventListener('click', (ev) => ev.stopPropagation());
  const onKey = (ev: KeyboardEvent): void => {
    if (open === null || ev.metaKey || ev.ctrlKey || ev.altKey || ev.repeat) return;
    if (ev.key === 'Escape') api.close();
    else if (ev.code === 'KeyF' && planes()?.out) flies(planes()!.out!);
    else return;
    ev.stopImmediatePropagation();
    ev.preventDefault();
  };
  window.addEventListener('keydown', onKey, true);

  const api: RunwayUi = {
    el: root,
    get open() {
      return open !== null;
    },
    at(x, y) {
      pointer = x === null ? null : { x, y: y ?? 0 };
    },
    over: (x, y) => under(x, y) !== null,
    show() {
      const s = strips()[0];
      if (s) opens(s);
      return !!s;
    },
    get stands() {
      return strips().length > 0;
    },
    fly() {
      const s = strips()[0], p = planes(), k = p?.out;
      if (!s) return false;
      if (p && k && p.waits(k) <= 0) flies(k, s.first);
      else opens(s);
      return true;
    },
    close() {
      if (open === null) return false;
      open = null;
      card.hidden = true;
      return true;
    },
    frame({ map, free }) {
      const s = open !== null ? strips().find((q) => q.first === open) : free && !map && pointer ? under(pointer.x, pointer.y) : null;
      const parts = s && !map ? boxesOf(s).map((b) => boxOnScreen(b, o.worldToScreen)) : [], shape = parts.length && parts.every(Boolean) ? { shapes: parts.flatMap((q) => q!.shapes), tag: parts[0]!.tag } : null;
      glow.paint(shape && s ? `runway-${s.first}` : null, shape, open === null ? lines.line('sky.runway') : '');
      if (open === null) return;
      if (map || !s || root.parentElement?.querySelector('.lc-lights-card:not([hidden]):not(.lc-runway-card)')) return void api.close();
      fill();
      if (shape) standBeside(root, card, shape.shapes.flat());
    },
    dispose() {
      window.removeEventListener('keydown', onKey, true);
      offTaps();
      setCard(o.stage, null);
      glow.dispose();
      root.remove();
    },
  };
  setCard(o.stage, api.show);
  return api;
}
