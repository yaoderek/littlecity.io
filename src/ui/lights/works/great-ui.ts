// The great works that stand on her harbour's water (Home 18, part 2; Home 30: set down from the build bar): each glows under
// the pointer with its name; a click says what it does for her. Nothing here decides anything. Owner: Home.
//
//   dry dock         (Home 46) the shipyard's card with one ship in it: the dock free, or the ship in it with her bar; the
//                    container ship's tile, her price, her minutes; "Needs a container port" when none has room for her
//   container port   how many of its two ships are at work, and what they bring; "Needs container ships" with none

import type { Vec3 } from '@/core/mat4';
import { WATER_SIZE } from '@/core/whole';
import type { CellKey } from '@/core/grid';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { greatWorks, type GreatWork } from '@/life/lights/home/great/great.show';
import { rayBox, YardHover, type Box3 } from '@/life/lights/ships/yard-hover';
import { herName } from '@/life/lights/ships/names';
import { addTapTargets } from '@/life/lights/taps';
import { GREAT_TOP } from '@/parts/lights/great-works';
import { el, iconButton } from '../../dom';
import { icon } from '../../icons';
import { trayItem } from '../../pieces';
import { GREAT } from '@/empire/lights/home/tuning';
import type { Empire } from '../api';
import { blockIcon } from '../block-icon';
import { COIN } from '../count';
import dockLines from '../dock.lines';
import { shipFor, shipName, shipPortrait, slipLine } from '../shipyard';
import { rateText } from '../words';
import yardLines from '../yard.lines';
import { boxOnScreen, shake, standBeside } from './beside';
import greatLines from './great.lines';
import routeLines from './route.lines';
import '../shipyard.css';
import { givesText } from './works-ui';

export interface GreatUi {
  readonly el: HTMLElement;
  at(x: number | null, y?: number): void;
  over(x: number, y: number): boolean;
  /** Opens the card of the work with its first square here; false: none stands. */
  show(first: CellKey): boolean;
  close(): boolean;
  frame(o: { map: boolean; free: boolean }): void;
  dispose(): void;
}

const CLOCK = '<svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.6"/><path d="M7 3.8V7l2.2 1.6"/></svg>';

/** A work's box in the world: its footprint, up to its top. */
export function boxOf({ kind, site: s }: Pick<GreatWork, 'kind' | 'site'>): Box3 {
  const { w, l } = WATER_SIZE[kind], ax = Math.abs(s.dz) * (w / 2), az = Math.abs(s.dx) * (w / 2);
  const x1 = s.x + s.dx * l, z1 = s.z + s.dz * l;
  return { x0: Math.min(s.x, x1) - ax, y0: 0.4, z0: Math.min(s.z, z1) - az, x1: Math.max(s.x, x1) + ax, y1: GREAT_TOP[kind][4]!, z1: Math.max(s.z, z1) + az };
}

export function createGreatUi(o: {
  empire(): Empire;
  stage: LifeStage;
  worldToScreen(p: Vec3): readonly [number, number];
  screenToRay?(x: number, y: number): { origin: Vec3; dir: Vec3 } | undefined;
  only(): void;
  shortGold(): void;
  track?(event: string, props: Record<string, string | number>): void;
}): GreatUi {
  const root = el('div', { class: 'lc-survivors lc-great', attrs: { 'data-ui': 'great' } });
  const title = el('strong', { attrs: { id: 'lc-great-title' } });
  const body = el('div', { class: 'lc-lights-card-body' });
  const shut = iconButton('close', t('Close'), { class: 'lc-welcome-close' });
  const card = el('div', { class: 'lc-card lc-welcome lc-lights-card lc-trade-card lc-works-card lc-great-card', attrs: { role: 'dialog', 'aria-labelledby': 'lc-great-title', 'data-ui': 'great-card', hidden: '' } }, [title, shut, body]);
  root.append(card);
  const glow = new YardHover(root);
  let open: CellKey | null = null, drawn = '';
  let pointer: { x: number; y: number } | null = null;

  const work = (c: CellKey): GreatWork | undefined => greatWorks(o.stage).find((g) => g.first === c);
  type V = { x: number; y: number; z: number };
  const under = (x: number, y: number): CellKey | null => {
    const works = greatWorks(o.stage), r = works.length ? o.screenToRay?.(x, y) : undefined;
    if (!r) return null;
    const l = Math.hypot(...r.dir) || 1;
    const ro = { x: r.origin[0], y: r.origin[1], z: r.origin[2] }, d = { x: r.dir[0] / l, y: r.dir[1] / l, z: r.dir[2] / l };
    let best: CellKey | null = null, bd = Infinity;
    for (const g of works) {
      const at = rayBox(ro, d, boxOf(g));
      if (at !== null && at < bd) [bd, best] = [at, g.first];
    }
    return best;
  };
  const offTaps = addTapTargets(o.stage, () => greatWorks(o.stage).map((g) => ({ hit: (ro: V, d: V) => rayBox(ro, d, boxOf(g)), act: () => openWork(g.first), card: true })));

  // ── (Home 46) the dry dock: one ship, as the shipyard's shop shows her ──
  let bar: HTMLElement | null = null, saidTill = 0;
  const lay = (first: CellKey): void => {
    const e = o.empire(), d = e.realm?.dock(first);
    if (!d) return;
    const price = (): HTMLElement | null => body.querySelector('[data-ui="price-freighter"]');
    if (d.building !== null) return shake(price());
    if (e.realm.layDown(first)) {
      o.track?.('empire_ship_ordered', { kind: 'freighter', gold: d.price });
      drawn = '';
      return;
    }
    saidTill = performance.now() + 1800;
    if (e.gold < d.price) o.shortGold();
    drawn = '';
    const g = work(first);
    if (g) fill(g);
    shake(price());
  };
  const fillDock = (g: GreatWork, n: number): void => {
    const e = o.empire(), d = e.realm?.dock(g.first) ?? null, on = d && d.building !== null ? (e.ships().find((s) => s.id === d.building) ?? null) : null;
    const fewGold = d ? Math.max(0, d.price - e.gold) : 0, fewBlocks = d ? Math.max(0, d.blocks - e.blocks) : 0, few = fewGold > 0 || fewBlocks > 0, tells = few && performance.now() < saidTill;
    if (on && bar) bar.style.width = `${(Math.max(0, Math.min(1, on.progress)) * 100).toFixed(1)}%`;
    const k = `drydock|${g.first}|${n}|${d ? 1 : 0}${d?.port}|${on ? `${on.id}${slipLine(on.kind, on.progress)}` : ''}|${fewGold > 0}${fewBlocks > 0}${tells ? `${fewGold},${fewBlocks}` : ''}`;
    if (k === drawn) return;
    drawn = k;
    bar = null;
    const focus = (document.activeElement as HTMLElement | null)?.dataset?.ui === 'build-freighter';
    title.replaceChildren(el('span', { class: 'lc-works-pic', html: icon(g.kind), attrs: { 'aria-hidden': 'true' } }), el('span', { text: trayItem(g.kind, true).label }));
    const what = el('p', { class: 'lc-great-what', text: givesText(g.kind, n) });
    if (!d) return void body.replaceChildren(what);
    let slip: HTMLElement;
    if (on) {
      bar = el('span', { class: 'lc-yard-slip-fill', attrs: { style: `width:${(on.progress * 100).toFixed(1)}%` } });
      slip = el('div', { class: 'lc-yard-slip', attrs: { 'data-ui': 'dock-slip' } }, [
        el('p', { class: 'lc-deal-head lc-yard-slip-head' }, [el('span', { class: 'lc-deal-pic' }, [shipPortrait(on.kind)]), el('span', { class: 'lc-ship-name', text: herName(on.id) })]),
        el('p', { class: 'lc-yard-slip-bar' }, [el('span', { class: 'lc-yard-slip-track' }, [bar]), el('span', { class: 'lc-ship-stage', text: slipLine(on.kind, on.progress) })]),
      ]);
    } else slip = el('p', { class: 'lc-yard-slip lc-yard-slip-free', attrs: { 'data-ui': 'dock-slip' }, text: greatLines.line('great.dock-free') });
    const cost = el('span', { class: 'lc-dock-cost lc-ship-price', attrs: { 'data-ui': 'price-freighter' } }, tells
      ? [el('span', { text: fewGold ? yardLines.line('yard.more-gold', { gold: fewGold.toLocaleString() }) : yardLines.line('yard.more-blocks', { n: fewBlocks.toLocaleString() }) })]
      : [el('span', { class: 'lc-dock-ico', html: COIN }), el('span', { text: d.price.toLocaleString() }), el('span', { class: 'lc-dock-ico lc-yard-tile-blocks', html: blockIcon('lc-dock-block') }), el('span', { class: 'lc-yard-tile-n', text: d.blocks.toLocaleString() })]);
    const buy = el('button', { class: `lc-text-btn lc-ship-build lc-yard-tile-buy${tells ? ' lc-yard-tile-short' : few ? ' lc-yard-few' : ''}${fewGold ? ' lc-yard-few-gold' : ''}${fewBlocks ? ' lc-yard-few-blocks' : ''}`, attrs: { type: 'button', 'data-ui': 'build-freighter', 'aria-label': `${t('Build')}: ${shipName('freighter')} · ${dockLines.line('dock.price', { gold: d.price, blocks: d.blocks })}`, ...(few || on ? { 'aria-disabled': 'true' } : {}) } }, [el('span', { class: 'lc-yard-tile-word', text: t('Build') }), cost]);
    buy.addEventListener('click', () => lay(g.first));
    const earns = rateText(GREAT.greatmarket.pays / GREAT.greatmarket.trip);
    const tile = el('div', { class: 'lc-yard-tile', attrs: { 'data-offer': 'freighter' } }, [
      el('span', { class: 'lc-yard-tile-pic' }, [shipPortrait('freighter')]),
      el('span', { class: 'lc-ship-name lc-yard-tile-name', text: shipName('freighter') }),
      el('span', { class: 'lc-yard-tile-role', text: shipFor('freighter') }),
      el('span', { class: 'lc-great-facts' }, [el('span', { class: 'lc-route-pays', html: `${COIN}<span>${earns}</span>` }), el('span', { class: 'lc-great-time', html: `${CLOCK}<span>${d.minutes}:00</span>` })]),
      ...(d.port ? [] : [el('span', { class: 'lc-great-needs', attrs: { 'data-ui': 'needs-port' }, text: routeLines.line('route.needs-port') })]),
      buy,
    ]);
    body.replaceChildren(slip, tile, what);
    if (focus) buy.focus();
  };
  const fillPort = (g: GreatWork, n: number): void => {
    const e = o.empire(), at = e.realm?.ports().find((p) => p.first === g.first)?.ships.length ?? 0, k = `greatmarket|${g.first}|${n}|${at}`;
    if (k === drawn) return;
    drawn = k;
    title.replaceChildren(el('span', { class: 'lc-works-pic', html: icon(g.kind), attrs: { 'aria-hidden': 'true' } }), el('span', { text: trayItem(g.kind, true).label }));
    const { ships: most, pays, trip } = GREAT.greatmarket;
    body.replaceChildren(
      ...(at ? [el('p', { class: 'lc-great-now', attrs: { 'data-ui': 'port-now' } }, [el('span', { text: greatLines.line('great.at-work', { n: at, most }) }), el('span', { class: 'lc-route-pays', html: `${COIN}<span>${rateText((at * pays) / trip)}</span>` })])] : [el('p', { class: 'lc-great-needs', attrs: { 'data-ui': 'needs-ships' }, text: greatLines.line('great.needs-ships') })]),
      el('p', { class: 'lc-great-what', text: givesText(g.kind, n) }),
    );
  };

  const fill = (g: GreatWork): void => {
    // (What these give together: one that stands is not one more.)
    const n = Math.max(0, (o.empire().realm?.count(g.kind) ?? 1) - 1), k = `${g.kind}|${n}`;
    card.classList.toggle('lc-yard-card', g.kind === 'drydock');
    if (g.kind === 'drydock') return fillDock(g, n);
    if (g.kind === 'greatmarket') return fillPort(g, n);
    if (k === drawn) return;
    drawn = k;
    title.replaceChildren(el('span', { class: 'lc-works-pic', html: icon(g.kind), attrs: { 'aria-hidden': 'true' } }), el('span', { text: trayItem(g.kind, true).label }));
    body.replaceChildren(el('p', { class: 'lc-great-what', text: givesText(g.kind, n) }));
  };
  const openWork = (c: CellKey): void => {
    const g = work(c);
    if (!g) return;
    o.only();
    open = c;
    drawn = '';
    card.hidden = false;
    fill(g);
  };
  shut.addEventListener('click', (ev) => {
    ev.stopPropagation();
    api.close();
  });
  card.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  card.addEventListener('click', (ev) => ev.stopPropagation());
  const onKey = (ev: KeyboardEvent): void => {
    if (ev.key !== 'Escape' || open === null) return;
    ev.stopImmediatePropagation();
    api.close();
  };
  window.addEventListener('keydown', onKey, true);

  const api: GreatUi = {
    el: root,
    at(x, y) {
      pointer = x === null ? null : { x, y: y ?? 0 };
    },
    show: (first) => (openWork(first), open === first),
    over: (x, y) => under(x, y) !== null,
    close() {
      if (open === null) return false;
      open = null;
      card.hidden = true;
      return true;
    },
    frame({ map, free }) {
      const c = open ?? (free && !map && pointer ? under(pointer.x, pointer.y) : null), g = c === null ? undefined : work(c);
      const shape = g && !map ? boxOnScreen(boxOf(g), o.worldToScreen) : null;
      glow.paint(shape && g ? `great-${g.first}` : null, shape, g && open === null ? trayItem(g.kind, true).label : '');
      if (open === null) return;
      if (map || !g || root.parentElement?.querySelector('.lc-lights-card:not([hidden]):not(.lc-great-card)')) return void api.close();
      fill(g);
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
