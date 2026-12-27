// The chart's ordinary places on her map (World 07). Owner: World.
//
// A place she has marked (its region's chart bought at a trading post, named by a hermit, or done) is written on the
// map as the lighthouses of the chain are (src/ui/lights/finds.ts `drawChain`): a small dot where it lies and its name
// beside it, in the chain's pencil. Only on the map (the interface's `lc-lights-map`): at sea a place says its name on
// its hover tag alone. Read a few times a second, placed every frame while the map is open. Nothing here is saved.
//
// (World 08) A guarded place (an outpost, an armed watchtower, a raider camp) is always marked: a red dot and what it
// is under its name till it is taken or done, then a gold dot. Each region with a table has its name written large
// over its block, in ink, or in her gold once the region is hers (the conquest rules' `region:<id>`, ../fighting/
// conquest): the wash there says the same.
//
// (World 11) A lookout tower is marked once it has seen her (../fighting/towers): a red dot and its people's name
// ("Red Sails lookout"), a gold dot once it is taken.
//
// (World 16; Derek, 2026-12-20: "The red sails indicators show even when you haven't even discovered them yet.") Only
// what she has found: a place once she has explored the ground round it (the light field's own record, through the
// sea's `seen`; src/render/maplabels.ts `placeFound`), its chart bought or it named, or done or taken; a guarded
// place or a lookout the same (never before). A region's name once any of its block was explored or a place in it
// marked. Every name is laid with the map's others (src/render/maplabels.ts): none over another or a mark, the least
// hiding first. Home's name is handed to the map's renderer here (`nameHome`).

import { contentOf } from '@/empire/lights/shared/content';
import places from '@/empire/lights/places/places.rules';
import { t } from '@/i18n';
import { BLOCK } from '@/world/big/chart';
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
  /** A region's name (centred over its block) or a place's (beside its dot). */
  region: boolean;
  /** Ranked as (src/render/maplabels.ts RANK). */
  rank: number;
  shown: string;
}

interface State {
  stage: LifeStage;
  layer: HTMLElement | null;
  marks: Mark[];
  key: string;
  readIn: number;
  /** Regions she has found (never lost). */
  regions: Set<string>;
}

/** Columns between the samples of a region's block when looking for any of it explored. */
const REGION_STEP = 8;

/** A region found: any of its block explored (sampled every REGION_STEP columns). */
export function regionFound(block: readonly [number, number], seen: (x: number, z: number) => boolean): boolean {
  const x0 = block[0] * BLOCK, z0 = block[1] * BLOCK;
  for (let z = z0 + REGION_STEP / 2; z < z0 + BLOCK; z += REGION_STEP) for (let x = x0 + REGION_STEP / 2; x < x0 + BLOCK; x += REGION_STEP) if (seen(x, z)) return true;
  return false;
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
  const hers = REGIONS.map((r) => !!won?.isWon(regionConquest(r.id)));
  REGIONS.forEach((r, i) => {
    if (st.regions.has(r.id)) return;
    if (hers[i] || list.some((p) => p.region === r.id) || regionFound(r.block, seen)) st.regions.add(r.id);
  });
  const shownRegions = REGIONS.filter((r) => st.regions.has(r.id));
  // (Sea 44) The racers' dock, once she has come upon it.
  const dock = !!empire && !!contentOf(empire, races)?.seen;
  // (Sea 49) The areas discovered, each name large over its middle; the town, the fort or the house of that name says it no more.
  const areas = areasOnMap(empire);
  writtenLarge(areas?.named.map((a) => a.name) ?? []);
  const key = `${areas?.count ?? ''}${dock ? 'races|' : ''}` + list.map((p) => `${p.id}:${over(p) ? 1 : 0}`).join('|') + `/${hers.join(',')}/${shownRegions.map((r) => r.id).join(',')}`;
  if (key === st.key) return;
  st.key = key;
  for (const m of st.marks) m.el.remove();
  st.marks = shownRegions.map((r) => {
    const i = REGIONS.indexOf(r);
    const el = document.createElement('div');
    el.dataset.ui = 'region-mark';
    el.dataset.region = r.id;
    el.dataset.hers = hers[i] ? '1' : '0';
    el.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0';
    el.innerHTML =
      `<span class="lc-chain-label" style="left:0;top:0;transform:none;font-size:17px;letter-spacing:0.06em;` +
      `font-style:italic;color:${hers[i] ? GOLD : '#3a2f2a'};opacity:${hers[i] ? 1 : 0.62}"></span>`;
    const label = el.querySelector<HTMLElement>('.lc-chain-label')!;
    label.textContent = cap(t(`${r.id}.name`));
    layer.append(el);
    return { id: `region:${r.id}`, x: r.title?.x ?? r.block[0] * BLOCK + BLOCK / 2, z: r.title?.z ?? r.block[1] * BLOCK + BLOCK / 2, el, label, w: 0, h: 0, region: true, rank: RANK.region, shown: '' };
  });
  for (const a of areas?.named ?? []) {
    const el = document.createElement('div');
    el.dataset.ui = 'area-mark';
    el.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0';
    el.innerHTML = '<span class="lc-chain-label" style="left:0;top:0;transform:none;font-size:19px;font-weight:700;letter-spacing:0.03em"></span>';
    const label = el.querySelector<HTMLElement>('.lc-chain-label')!;
    label.textContent = a.name;
    layer.append(el);
    st.marks.push({ id: a.id, x: a.x, z: a.z, el, label, w: 0, h: 0, region: true, rank: RANK.area, shown: '' });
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
    st.marks.push({ id: 'race-dock', x: DOCK.x, z: DOCK.z, el, label, w: 0, h: 0, region: false, rank: RANK.town, shown: '' });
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
    st.marks.push({ id: p.id, x: p.x, z: p.z, el, label: el.querySelector<HTMLElement>('.lc-chain-label'), w: 0, h: 0, region: false, rank: p.signature ? RANK.town : RANK.place, shown: '' });
  }
}

/** A mark's name's places (CSS pixels, about the screen): a place's beside its dot, a region's over its middle, a row up or down. */
function placesOf(m: Mark, x: number, y: number): Box[] {
  if (m.region) return (m.rank === RANK.area ? [0, 1, -1, 2, -2] : [0, -1, 1]).map((k) => ({ x: x - m.w / 2, y: y - m.h / 2 + k * (m.h + 4), w: m.w, h: m.h }));
  return besideMark({ x: x - DOT / 2 - 2, y: y - DOT / 2 - 2, w: DOT + 4, h: DOT + 4 }, m.w, m.h, 1);
}

export default defineSystem<State>({
  id: 'lights.place-marks',
  create: (ctx) => ({ stage: ctx.stage, layer: null, marks: [], key: '', readIn: 0, regions: new Set() }),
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
      const at = placesOf(m, x, y);
      if (!m.region) boxes.push({ x: x - DOT / 2 - 2, y: y - DOT / 2 - 2, w: DOT + 4, h: DOT + 4 });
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
