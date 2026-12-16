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
  const lookout = (p: WorldPlace): boolean => p.kind === LOOKOUT;
  const list = api ? api.all().filter((p) => (lookout(p) ? !!watch && (watch.seen(p.id) || watch.taken(p.id)) : api.marked(p.id) || guardTag(p) !== null)) : [];
  const over = (p: WorldPlace): boolean => !!api && (api.done(p.id) || api.taken(p.id) || (lookout(p) && !!watch?.taken(p.id)));
  const hers = REGIONS.map((r) => !!won?.isWon(regionConquest(r.id)));
  const key = list.map((p) => `${p.id}:${over(p) ? 1 : 0}`).join('|') + `/${hers.join(',')}`;
  if (key === st.key) return;
  st.key = key;
  for (const m of st.marks) m.el.remove();
  st.marks = REGIONS.map((r, i) => {
    const el = document.createElement('div');
    el.dataset.ui = 'region-mark';
    el.dataset.region = r.id;
    el.dataset.hers = hers[i] ? '1' : '0';
    el.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0';
    el.innerHTML =
      `<span class="lc-chain-label" style="left:0;top:0;transform:translate(-50%,-50%);font-size:17px;letter-spacing:0.06em;` +
      `font-style:italic;color:${hers[i] ? GOLD : '#3a2f2a'};opacity:${hers[i] ? 1 : 0.62}"></span>`;
    el.querySelector('.lc-chain-label')!.textContent = cap(t(`${r.id}.name`));
    layer.append(el);
    return { id: `region:${r.id}`, x: r.title?.x ?? r.block[0] * BLOCK + BLOCK / 2, z: r.title?.z ?? r.block[1] * BLOCK + BLOCK / 2, el };
  });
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
      `<span class="lc-chain-label" style="left:${DOT}px;top:0;font-weight:500;opacity:${done && !tag ? 0.7 : 0.95}"><span class="lc-place-name"></span>` +
      (tag && !done ? `<span class="lc-place-tag" style="font-size:10px;color:${RED}"></span>` : '') +
      `</span>`;
    el.querySelector('.lc-place-name')!.textContent = cap(lookout(p) ? towerLines.line(`towers.${towerSite(p.id)?.people ?? 'red-sails'}`) : placeName(p));
    const tg = el.querySelector('.lc-place-tag');
    if (tg && tag) tg.textContent = t(tag);
    layer.append(el);
    st.marks.push({ id: p.id, x: p.x, z: p.z, el });
  }
}

export default defineSystem<State>({
  id: 'lights.place-marks',
  create: (ctx) => ({ stage: ctx.stage, layer: null, marks: [], key: '', readIn: 0 }),
  update(st, dt) {
    if (typeof document === 'undefined') return;
    const map = !!document.querySelector('.lc-lights-map');
    if (!map) {
      if (st.layer) st.layer.hidden = true;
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
    for (const m of st.marks) {
      const [x, y] = seenOnScreen(view as Parameters<typeof seenOnScreen>[0], [m.x + 0.5, 0, m.z + 0.5]);
      m.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  },
  dispose(st) {
    st.layer?.remove();
  },
});
