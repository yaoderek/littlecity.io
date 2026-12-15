// The chart's ordinary places on her map (World 07). Owner: World.
//
// A place she has marked (its region's chart bought at a trading post, named by a hermit, or done) is written on the
// map as the lighthouses of the chain are (src/ui/lights/finds.ts `drawChain`): a small dot where it lies and its name
// beside it, in the chain's pencil. Only on the map (the interface's `lc-lights-map`): at sea a place says its name on
// its hover tag alone. Read a few times a second, placed every frame while the map is open. Nothing here is saved.

import { contentOf } from '@/empire/lights/shared/content';
import places from '@/empire/lights/places/places.rules';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { placeName } from '@/life/lights/sea/acts/place.act';
import { seenOnScreen } from '@/life/lights/sea/eye';
import { appView } from '@/life/lights/view';

/** Seconds between two reads of which places are marked. */
const READ = 0.3;
const DOT = 7;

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
  const list = api ? api.all().filter((p) => api.marked(p.id)) : [];
  const key = list.map((p) => `${p.id}:${api!.done(p.id) ? 1 : 0}`).join('|');
  if (key === st.key) return;
  st.key = key;
  for (const m of st.marks) m.el.remove();
  st.marks = list.map((p) => {
    const el = document.createElement('div');
    el.dataset.ui = 'place-mark';
    el.dataset.place = p.id;
    el.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0';
    const done = api!.done(p.id);
    el.innerHTML =
      `<span style="position:absolute;left:${-DOT / 2}px;top:${-DOT / 2}px;width:${DOT}px;height:${DOT}px;border-radius:50%;` +
      `background:${done ? '#a99c8c' : '#3a2f2a'};box-shadow:0 0 0 2px #fbf7ee"></span>` +
      `<span class="lc-chain-label" style="left:${DOT}px;top:0;font-weight:500;opacity:${done ? 0.7 : 0.95}"></span>`;
    el.querySelector('.lc-chain-label')!.textContent = placeName(p);
    layer.append(el);
    return { id: p.id, x: p.x, z: p.z, el };
  });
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
