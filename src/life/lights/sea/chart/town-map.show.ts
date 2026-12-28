// Her ships and her missions on the town's own map (Sea 47): the same boats, numbers and pins as on the helm's
// (./her-ships.ts, ./goals.ts), laid over the map while it shows. Owner: Sea.
//
// The voyage's own craft is the map's own boat (src/render/mapmarks.ts): here only the gold ring round it and the number
// of those lying by her. A ship clicked says her name and offers her helm; a number clicked says who is there.

import type { Empire } from '@/empire/lights-api';
import { defineSystem, type LifeStage } from '@/life/api';
import { t } from '@/i18n';
import { onPage } from '@/life/page';
import { drawArt } from '@/render/mapmarks';
import { labelChoice, publishLabels, type Box, type LabelAsk } from '@/render/maplabels';
import { shipsOf } from '../../ships/show';
import { appView } from '../../view';
import { empireOf } from '../../empire';
import { homeButton } from '../../fighting/fleet/home-acts';
import { seenOnScreen } from '../eye';
import { seaOf } from '../show';
import { besidePin, goalName, goalsOf, isPicked, PIN_BOX, pinSvg, type Goal } from './goals';
import { countOf, gathered, herShips, SHIP_MARK, type HerShip } from './her-ships';
import './world-map.css';

const READ = 0.3;

interface Pin {
  goal: Goal;
  el: HTMLElement;
  label: HTMLElement;
  w: number;
  h: number;
  /** Where its name was last put ('': hidden; 'new': not yet, so one with no room from the first is hidden too). */
  shown: string;
}

interface State {
  stage: LifeStage;
  layer: HTMLElement | null;
  boats: HTMLElement[];
  pins: Pin[];
  ships: HerShip[];
  tag: HTMLElement | null;
  back?: ReturnType<typeof homeButton>;
  chosen: HerShip['ship'] | null;
  key: string;
  readIn: number;
  picture: string;
}

/** The map's boat as a picture, painted once. */
function boatPicture(): string {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (!g) return '';
  g.scale(2, 2);
  drawArt(g, 'boat');
  return c.toDataURL();
}

function layerOf(st: State): HTMLElement | null {
  if (st.layer?.isConnected) return st.layer;
  const host = document.querySelector<HTMLElement>('[data-ui="finds"]');
  if (!host) return null;
  const layer = document.createElement('div');
  layer.dataset.ui = 'her-marks';
  layer.className = 'lc-her-marks';
  host.append(layer);
  const tag = document.createElement('div');
  tag.className = 'lc-card lc-world-map-ship';
  tag.dataset.ui = 'map-ship';
  tag.hidden = true;
  const name = document.createElement('b'), helm = document.createElement('button');
  helm.type = 'button';
  helm.className = 'lc-text-btn lc-primary';
  helm.textContent = t('Take the helm');
  helm.addEventListener('click', () => {
    if (st.chosen !== null && shipsOf(st.stage)?.helm?.(st.chosen)) st.chosen = null;
  });
  const back = homeButton(() => empireOf(st.stage), () => st.chosen);
  st.back = back;
  tag.append(name, helm, back.bar, back.el);
  for (const what of ['pointerdown', 'pointerup', 'click'] as const) tag.addEventListener(what, (e) => e.stopPropagation());
  layer.append(tag);
  Object.assign(st, { layer, tag, boats: [], pins: [], key: '' });
  return layer;
}

function read(st: State, layer: HTMLElement): void {
  const e = empireOf(st.stage) as unknown as Empire | null, v = seaOf(st.stage)?.voyage;
  st.ships = e && v?.repaired ? herShips(st.stage, e, v) : [];
  const goals = v ? goalsOf() : [];
  const key = goals.map((g) => `${g.id}:${g.text}:${isPicked(g.id) ? 1 : 0}`).join('|');
  if (key === st.key) return void st.pins.forEach((p, i) => (p.goal = goals[i]!));
  st.key = key;
  for (const p of st.pins) p.el.remove();
  st.pins = goals.map((goal) => {
    const el = document.createElement('div');
    el.className = 'lc-map-pin';
    el.dataset.ui = 'map-pin';
    el.dataset.goal = goal.id;
    el.innerHTML = `${pinSvg()}<span class="lc-chain-label"></span>`;
    const label = el.querySelector<HTMLElement>('span')!;
    label.textContent = goalName(goal.text);
    layer.append(el);
    return { goal, el, label, w: 0, h: 0, shown: 'new' };
  });
}

/** A ship's mark on the page: her boat, the ring of the one at hand, the number. */
function boatEl(st: State, layer: HTMLElement): HTMLElement {
  const el = document.createElement('div');
  el.className = 'lc-map-boat';
  el.dataset.ui = 'map-boat';
  el.innerHTML = `<img alt="" draggable="false" src="${(st.picture ||= boatPicture())}"><i></i>`;
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    const id = el.dataset.ship;
    const ship = id === undefined || id === '' ? null : id === 'first' ? 'first' : Number(id);
    st.chosen = ship === st.chosen ? null : ship;
  });
  layer.append(el);
  return el;
}

export default defineSystem<State>({
  id: 'lights.sea.town-map',
  order: 48,
  create: (ctx) => ({ stage: ctx.stage, layer: null, boats: [], pins: [], ships: [], tag: null, chosen: null, key: '', readIn: 0, picture: '' }),
  update(st, dt) {
    if (typeof document === 'undefined') return;
    if (!onPage('lc-lights-map')) {
      if (st.layer && !st.layer.hidden) {
        st.layer.hidden = true;
        st.chosen = null;
        publishLabels('goals', [], []);
      }
      st.readIn = 0;
      return;
    }
    const layer = layerOf(st), view = appView();
    if (!layer || !view?.worldToScreen) return;
    layer.hidden = false;
    if ((st.readIn -= dt) <= 0) {
      st.readIn = READ;
      read(st, layer);
    }
    const at = (x: number, z: number): readonly [number, number] => seenOnScreen(view as Parameters<typeof seenOnScreen>[0], [x, 0, z]);
    const v = seaOf(st.stage)?.voyage, her = v?.repaired ? at(v.boat.x, v.boat.z) : null;
    const boxes: Box[] = [], asks: LabelAsk[] = [];
    const marks = gathered(st.ships, at, her);
    while (st.boats.length < marks.length) st.boats.push(boatEl(st, layer));
    let tagAt: readonly [number, number] | null = null;
    st.boats.forEach((el, i) => {
      const m = marks[i];
      if (el.hidden !== !m) el.hidden = !m;
      if (!m) return;
      const n = countOf(m), first = m.ships[0];
      el.classList.toggle('lc-map-boat-hers', m.hers);
      el.dataset.ship = first ? String(first.ship) : '';
      el.style.transform = `translate(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px)`;
      (el.firstElementChild as HTMLElement).style.transform = first && !m.hers ? `rotate(${(-first.heading).toFixed(0)}deg)` : '';
      const badge = el.lastElementChild as HTMLElement, words = n > 1 ? String(n) : '';
      if (badge.textContent !== words) badge.textContent = words;
      boxes.push({ x: m.x - 10, y: m.y - 10, w: 20, h: 20 });
      if (st.chosen !== null && m.ships.some((s) => s.ship === st.chosen)) {
        tagAt = [m.x, m.y];
        const s = m.ships.find((q) => q.ship === st.chosen)!;
        const name = st.tag!.firstElementChild as HTMLElement, helm = st.tag!.children[1] as HTMLElement, all = m.ships.map((q) => q.name).join(', ');
        if (name.textContent !== all) name.textContent = all;
        helm.hidden = m.ships.length > 1 || s.route || !shipsOf(st.stage)?.helm;
        st.back?.set(m.ships.length > 1 ? null : s.ship);
      }
    });
    const where = tagAt as readonly [number, number] | null;
    if (st.tag!.hidden !== !where) st.tag!.hidden = !where;
    if (where) st.tag!.style.transform = `translate(${where[0].toFixed(1)}px, ${(where[1] - 14).toFixed(1)}px) translate(-50%, -100%)`;
    for (const p of st.pins) {
      const [x, y0] = at(p.goal.x, p.goal.z);
      // (The next lighthouse's own mark stands there: the pin over it.)
      const y = y0 - (p.goal.id.startsWith('next-light-') ? SHIP_MARK.size + 4 : 0);
      p.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      const box: Box = { x: x - PIN_BOX.half, y: y - PIN_BOX.h, w: PIN_BOX.half * 2, h: PIN_BOX.h };
      boxes.push(box);
      if (p.w === 0) [p.w, p.h] = [p.label.offsetWidth, p.label.offsetHeight];
      if (p.w === 0) continue;
      const spots = besidePin(box, p.w, p.h), id = `goal:${p.goal.id}`;
      asks.push({ id, rank: isPicked(p.goal.id) ? -2 : -1, at: spots });
      const k = labelChoice(id), b = k === undefined ? null : spots[k];
      const shown = b ? `${(b.x - x).toFixed(0)},${(b.y - y).toFixed(0)}` : '';
      if (shown === p.shown) continue;
      p.shown = shown;
      p.label.style.visibility = b ? '' : 'hidden';
      if (b) [p.label.style.left, p.label.style.top] = [`${(b.x - x).toFixed(0)}px`, `${(b.y - y).toFixed(0)}px`];
    }
    publishLabels('goals', asks, boxes);
  },
  dispose(st) {
    st.layer?.remove();
    publishLabels('goals', [], []);
  },
});
