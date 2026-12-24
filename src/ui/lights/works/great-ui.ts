// The great works that stand on her harbour's water (Home 18, part 2; Home 30: set down from the build bar): each glows under
// the pointer with its name; a click says what it does for her. Nothing here decides anything. Owner: Home.

import type { Vec3 } from '@/core/mat4';
import { WATER_SIZE } from '@/core/whole';
import type { CellKey } from '@/core/grid';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { greatWorks, type GreatWork } from '@/life/lights/home/great/great.show';
import { rayBox, YardHover, type Box3 } from '@/life/lights/ships/yard-hover';
import { addTapTargets } from '@/life/lights/taps';
import { GREAT_TOP } from '@/parts/lights/great-works';
import { el, iconButton } from '../../dom';
import { icon } from '../../icons';
import { trayItem } from '../../pieces';
import type { Empire } from '../api';
import { boxOnScreen, standBeside } from './beside';
import { givesText } from './works-ui';

export interface GreatUi {
  readonly el: HTMLElement;
  at(x: number | null, y?: number): void;
  over(x: number, y: number): boolean;
  close(): boolean;
  frame(o: { map: boolean; free: boolean }): void;
  dispose(): void;
}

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

  const fill = (g: GreatWork): void => {
    // (What these give together: one that stands is not one more.)
    const n = Math.max(0, (o.empire().realm?.count(g.kind) ?? 1) - 1), k = `${g.kind}|${n}`;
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
