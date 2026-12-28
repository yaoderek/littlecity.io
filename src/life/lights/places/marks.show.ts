// The chart's ordinary places on her map (World 07). Owner: World.
//
// A place she has marked (its region's chart bought at a trading post, named by a hermit, or done) is written on the
// map as the lighthouses of the chain are (src/ui/lights/finds.ts `drawChain`): a small dot where it lies and its name
// beside it, in the chain's pencil. Only on the map (the interface's `lc-lights-map`): at sea a place says its name on
// its hover tag alone. Read a few times a second, placed every frame while the map is open. Nothing here is saved.
//
// (World 08) A guarded place (an outpost, an armed watchtower, a raider camp) is always marked: a red dot and what it
// is under its name till it is taken or done, then a gold dot.
//
// (World 11) A lookout tower is marked once it has seen her (../fighting/towers): a red dot and its people's name
// ("Red Sails lookout"), a gold dot once it is taken.
//
// (World 16; Derek, 2026-12-20: "The red sails indicators show even when you haven't even discovered them yet.") Only
// what she has found: a place once she has explored the ground round it (the light field's own record, through the
// sea's `seen`; src/render/maplabels.ts `placeFound`), its chart bought or it named, or done or taken; a guarded
// place or a lookout the same (never before). Every name is laid with the map's others (src/render/maplabels.ts): none over another or a mark, the least
// hiding first. Home's name is handed to the map's renderer here (`nameHome`).
//
// (Sea 49) The large names are the areas', each once she has discovered it: a region's name is its area's, in her gold
// once the region is hers (the conquest rules' `region:<id>`, ../fighting/conquest).

import { contentOf } from '@/empire/lights/shared/content';
import places from '@/empire/lights/places/places.rules';
import { t } from '@/i18n';
import { REGIONS } from '@/world/big/regions';
import type { WorldPlace } from '@/world/big/places';
import conquest, { regionConquest } from '../fighting/conquest/conquest.rules';
import { isArmedTower } from './guarded.rules';
import towers from '../fighting/towers/towers.rules';
import towerLines from '../fighting/towers/towers.lines';
import { LOOKOUT, towerSite } from '@/world/big/towers';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { placeName } from '@/life/lights/sea/acts/place.act';
import { seenOnScreen } from '@/life/lights/sea/eye';
import { appView } from '@/life/lights/view';
import { seaOf } from '@/life/lights/sea/show';
import chartLines from '@/life/lights/sea/chart/chart.lines';
import races from '@/life/lights/sea/race/race.rules';
import raceLines from '@/life/lights/sea/race/race.lines';
import { DOCK } from '@/life/lights/sea/race/dock';
import { areasOnMap } from '@/life/lights/sea/areas/names';
import { nameHome, writtenLarge } from '@/render/mapmarks';
import { besideMark, labelChoice, placeFound, publishLabels, RANK, type Box, type LabelAsk } from '@/render/maplabels';
import { onPage } from '@/life/page';
import { mapWhirlReach } from '@/render/map-whirls';
import { whirlName, whirlsFound } from '@/life/lights/sea/hostile/whirlpool/on-map';

/** Seconds between two reads of which places are marked. */
const READ = 0.3;
const DOT = 7;
const RED = '#c8412f';
const GOLD = 'rgb(214, 146, 28)';

/** A guarded place's tag (what it is), or null: not guarded. */
const guardTag = (p: WorldPlace): string | null =>
  p.kind === 'outpost' ? 'outpost.tag' : p.kind === 'raider-camp' ? 'raider-camp.tag' : isArmedTower(p) ? 'watchtower.armed' : null;
const cap = (s: string): string => s.charAt(0).toLocaleUpperCase() + s.slice(1);

interface Mark {
  id: string;
  x: number;
  z: number;
  el: HTMLElement;
  /** Its name's lettering (hidden when crowded out), its size once measured (CSS pixels), its place as last laid. */
  label: HTMLElement | null;
  w: number;
  h: number;
  /** An area's name (over its middle), not a place's (beside its dot). */
  area: boolean;
  /** Ranked as (src/render/maplabels.ts RANK). */
  rank: number;
  /** (Look 12b) A whirlpool's reach (columns): the map paints it, its name stands beside it, no dot. */
  r?: number;
  /** Where its name was last put ('': hidden; 'new': not yet, so one with no room from the first is hidden too). */
  shown: string;
}

interface State {
  stage: LifeStage;
  layer: HTMLElement | null;
  marks: Mark[];
  key: string;
  readIn: number;
}

function layerOf(st: State): HTMLElement | null {
  if (st.layer?.isConnected) return st.layer;
  const host = document.querySelector<HTMLElement>('[data-ui="finds"]');
  if (!host) return null;
  const layer = document.createElement('div');
  layer.dataset.ui = 'place-marks';
  layer.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none';
  host.prepend(layer);
  st.layer = layer;
  st.key = '';
  return layer;
}

function read(st: State, layer: HTMLElement): void {
  const empire = empireOf(st.stage);
  const api = empire ? contentOf(empire, places) : null;
  const won = empire ? contentOf(empire, conquest) : null;
  const watch = empire ? contentOf(empire, towers) : null;
  const seenRaw = seaOf(st.stage)?.seen;
  const seen = seenRaw ? (x: number, z: number): boolean => seenRaw(x, z) : (): boolean => false;
  nameHome(chartLines.line('chart.home'));
  const lookout = (p: WorldPlace): boolean => p.kind === LOOKOUT;
  const over = (p: WorldPlace): boolean => !!api && (api.done(p.id) || api.taken(p.id) || (lookout(p) && !!watch?.taken(p.id)));
  // (World 16) Only what she has found: explored round it, or marked (a chart bought, a hermit's word), or hers.
  const list = api ? api.all().filter((p) => api.marked(p.id) || over(p) || placeFound(p, seen)) : [];
  const hers = new Set(REGIONS.filter((q) => won?.isWon(regionConquest(q.id))).map((q) => `area:${q.id}`));
  // (Sea 44) The racers' dock, once she has come upon it.
  const dock = !!empire && !!contentOf(empire, races)?.seen;
  // (Sea 49) The areas discovered, each name large over its middle; the town, the fort or the house of that name says it no more.
  const areas = areasOnMap(empire);
  writtenLarge(areas?.named.map((a) => a.name) ?? []);
  const whirls = whirlsFound(seen);
  const key = `${whirls.length}~${areas?.count ?? ''}+${areas?.charted.length ?? 0}${dock ? 'races|' : ''}` + list.map((p) => `${p.id}:${over(p) ? 1 : 0}`).join('|') + `/${[...hers].join(',')}`;
  if (key === st.key) return;
  st.key = key;
  for (const m of st.marks) m.el.remove();
  st.marks = [];
  // (Sea 50) An old chart's: written lighter, a dotted ring where it lies, till she has sailed there.
  const charted = areas?.charted ?? [];
  for (const a of [...(areas?.named ?? []), ...charted]) {
    const old = charted.some((q) => q.id === a.id);
    const el = document.createElement('div');
    el.dataset.ui = 'area-mark';
    el.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0';
    el.innerHTML = '<span class="lc-chain-label" style="left:0;top:0;transform:none;font-size:19px;font-weight:700;letter-spacing:0.03em"></span>';
    const label = el.querySelector<HTMLElement>('.lc-chain-label')!;
    label.textContent = a.name;
    if (hers.has(a.id)) label.style.color = GOLD;
    if (old) {
      label.style.cssText += ';font-size:15px;font-style:italic;opacity:0.8';
      const ring = document.createElement('span');
      ring.style.cssText = `position:absolute;left:-27px;top:-27px;width:50px;height:50px;border-radius:50%;border:2px dotted ${RED};opacity:0.75`;
      el.prepend(ring);
    }
    layer.append(el);
    st.marks.push({ id: a.id, x: a.x, z: a.z, el, label, w: 0, h: 0, area: true, rank: RANK.area, shown: 'new' });
  }
  layer.querySelector('.lc-area-count')?.remove();
  if (areas) {
    const n = document.createElement('div');
    n.className = 'lc-area-count';
    n.dataset.ui = 'area-count';
    n.textContent = areas.count;
    layer.append(n);
  }
  if (dock) {
    const el = document.createElement('div');
    el.dataset.ui = 'race-mark';
    el.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0';
    el.innerHTML =
      `<span style="position:absolute;left:${-DOT / 2}px;top:${-DOT / 2}px;width:${DOT}px;height:${DOT}px;border-radius:50%;background:${GOLD};box-shadow:0 0 0 2px #fbf7ee"></span>` +
      `<span class="lc-chain-label" style="left:${DOT}px;top:0;transform:none;font-weight:500;opacity:0.95"></span>`;
    const label = el.querySelector<HTMLElement>('.lc-chain-label')!;
    label.textContent = raceLines.line('race.dock');
    layer.append(el);
    st.marks.push({ id: 'race-dock', x: DOCK.x, z: DOCK.z, el, label, w: 0, h: 0, area: false, rank: RANK.town, shown: 'new' });
  }
  for (const p of whirls) {
    const el = document.createElement('div');
    el.dataset.ui = 'whirl-mark';
    el.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0';
    el.innerHTML = '<span class="lc-chain-label" style="left:0;top:0;transform:none;font-weight:500;opacity:0.95"></span>';
    const label = el.querySelector<HTMLElement>('.lc-chain-label')!;
    label.textContent = whirlName(p.id);
    layer.append(el);
    st.marks.push({ id: `whirl:${p.id}`, x: p.x - 0.5, z: p.z - 0.5, el, label, w: 0, h: 0, area: false, rank: RANK.town, r: p.r, shown: 'new' });
  }
  for (const p of list) {
    const el = document.createElement('div');
    el.dataset.ui = 'place-mark';
    el.dataset.place = p.id;
    el.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0';
    const done = over(p);
    const tag = lookout(p) ? null : guardTag(p);
    const dot = tag || lookout(p) ? (done ? GOLD : RED) : done ? '#a99c8c' : '#3a2f2a';
    el.innerHTML =
      `<span style="position:absolute;left:${-DOT / 2}px;top:${-DOT / 2}px;width:${DOT}px;height:${DOT}px;border-radius:50%;` +
      `background:${dot};box-shadow:0 0 0 2px #fbf7ee"></span>` +
      `<span class="lc-chain-label" style="left:${DOT}px;top:0;transform:none;font-weight:500;opacity:${done && !tag ? 0.7 : 0.95}"><span class="lc-place-name"></span>` +
      (tag && !done ? `<span class="lc-place-tag" style="font-size:10px;color:${RED}"></span>` : '') +
      `</span>`;
    el.querySelector('.lc-place-name')!.textContent = cap(lookout(p) ? towerLines.line(`towers.${towerSite(p.id)?.people ?? 'red-sails'}`) : placeName(p));
    const tg = el.querySelector('.lc-place-tag');
    if (tg && tag) tg.textContent = t(tag);
    layer.append(el);
    st.marks.push({ id: p.id, x: p.x, z: p.z, el, label: el.querySelector<HTMLElement>('.lc-chain-label'), w: 0, h: 0, area: false, rank: p.signature ? RANK.town : RANK.place, shown: 'new' });
  }
}

/** Half a mark's own box: its dot's, or a whirlpool's as the map paints it (`k`: CSS pixels a column). */
const halfOf = (m: Mark, k: number): number => (m.r === undefined ? DOT / 2 + 2 : mapWhirlReach(m.r, k) * k);

/** A mark's name's places (CSS pixels, about the screen): a place's beside its dot, an area's over its middle, a row or two up or down. */
function placesOf(m: Mark, x: number, y: number, half: number): Box[] {
  if (m.area) return [0, 1, -1, 2, -2].map((k) => ({ x: x - m.w / 2, y: y - m.h / 2 + k * (m.h + 4), w: m.w, h: m.h }));
  return besideMark({ x: x - half, y: y - half, w: 2 * half, h: 2 * half }, m.w, m.h, 1);
}

export default defineSystem<State>({
  id: 'lights.place-marks',
  create: (ctx) => ({ stage: ctx.stage, layer: null, marks: [], key: '', readIn: 0 }),
  update(st, dt) {
    if (typeof document === 'undefined') return;
    const map = onPage('lc-lights-map');
    if (!map) {
      if (st.layer && !st.layer.hidden) {
        st.layer.hidden = true;
        publishLabels('places', [], []);
      }
      st.readIn = 0;
      return;
    }
    const layer = layerOf(st);
    const view = appView();
    if (!layer || !view?.worldToScreen) return;
    layer.hidden = false;
    if ((st.readIn -= dt) <= 0) {
      st.readIn = READ;
      read(st, layer);
    }
    // (World 16) Each name laid with the map's others: handed to the board, placed where it was laid last frame.
    const asks: LabelAsk[] = [], boxes: Box[] = [];
    const W = view.canvas?.clientWidth ?? 1e5, H = view.canvas?.clientHeight ?? 1e5;
    const eye = view as Parameters<typeof seenOnScreen>[0], [ox, oy] = seenOnScreen(eye, [0, 0, 0]), [ux, uy] = seenOnScreen(eye, [1, 0, 0]), k0 = Math.hypot(ux - ox, uy - oy);
    for (const m of st.marks) {
      const [x, y] = seenOnScreen(view as Parameters<typeof seenOnScreen>[0], [m.x + 0.5, 0, m.z + 0.5]);
      m.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      if (!m.label) continue;
      if (m.w === 0) {
        m.w = m.label.offsetWidth;
        m.h = m.label.offsetHeight;
        if (m.w === 0) continue;
      }
      if (x < -200 || y < -60 || x > W + 200 || y > H + 60) continue;
      const half = halfOf(m, k0), at = placesOf(m, x, y, half);
      if (!m.area) boxes.push({ x: x - half, y: y - half, w: 2 * half, h: 2 * half });
      asks.push({ id: m.id, rank: m.rank, at });
      const k = labelChoice(m.id);
      const b = k === undefined ? null : at[k];
      const shown = b ? `${(b.x - x).toFixed(0)},${(b.y - y).toFixed(0)}` : '';
      if (shown === m.shown) continue;
      m.shown = shown;
      m.label.style.visibility = b ? '' : 'hidden';
      if (b) {
        m.label.style.left = `${(b.x - x).toFixed(0)}px`;
        m.label.style.top = `${(b.y - y).toFixed(0)}px`;
      }
    }
    publishLabels('places', asks, boxes);
  },
  dispose(st) {
    st.layer?.remove();
    publishLabels('places', [], []);
  },
});
