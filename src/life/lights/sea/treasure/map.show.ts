// The treasure hunt on the big map (Sea 42): the route drawn over it in ink from her to the red X, what it goes by ringed;
// or, while none is in hand, a little rolled chart where the next one lies; and the Moon Pool by its name once it is hers.
// Owner: Sea.
//
// One canvas under the map's marks and names, drawn again only when the map has moved under it or the line has changed.

import { defineSystem, type LifeStage } from '@/life/api';
import { seenOnScreen } from '@/life/lights/sea/eye';
import { appView } from '@/life/lights/view';
import { onPage } from '@/life/page';
import { besideMark, labelChoice, publishLabels, RANK } from '@/render/maplabels';
import { huntOf } from './hunt';
import { inkCross, inkRoute, inkScroll } from './ink';
import { ROUTE } from './route';
import { trailButton, trailOn } from './trail-toggle';
import lines from './treasure.lines';

interface State {
  stage: LifeStage;
  canvas: HTMLCanvasElement | null;
  label: HTMLElement | null;
  toggle: HTMLButtonElement | null;
  key: string;
}

export default defineSystem<State>({
  id: 'lights.treasure-map',
  create: (ctx) => ({ stage: ctx.stage, canvas: null, label: null, toggle: null, key: '' }),
  update(st) {
    if (typeof document === 'undefined') return;
    const map = onPage('lc-lights-map');
    const hunt = huntOf(st.stage);
    const some = hunt.route || hunt.lead || hunt.pool || hunt.x;
    if (!map || !some) {
      if (st.canvas && !st.canvas.hidden) {
        st.canvas.hidden = st.label!.hidden = st.toggle!.hidden = true;
        publishLabels('treasure', [], []);
        st.key = '';
      }
      return;
    }
    const view = appView();
    if (!view?.worldToScreen) return;
    if (!st.canvas?.isConnected) {
      const host = document.querySelector<HTMLElement>('[data-ui="finds"]');
      if (!host) return;
      st.canvas = document.createElement('canvas');
      st.canvas.dataset.ui = 'treasure-map-line';
      st.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
      st.label = document.createElement('span');
      st.label.className = 'lc-chain-label';
      st.label.style.cssText = 'left:0;top:0;transform:none;visibility:hidden';
      st.label.textContent = lines.line('treasure.moonpool');
      st.toggle?.remove();
      st.toggle = trailButton(() => void (st.key = ''));
      st.toggle.style.cssText = 'left:18px;bottom:84px';
      host.prepend(st.canvas, st.label);
      host.append(st.toggle);
      st.key = '';
    }
    st.canvas.hidden = st.label!.hidden = false;
    st.toggle!.hidden = !(hunt.route || hunt.lead || hunt.x);
    const see = (x: number, z: number): [number, number] => seenOnScreen(view as Parameters<typeof seenOnScreen>[0], [x, 0, z]) as [number, number];
    // The map lies flat: three points of it say where every other falls.
    const [ox, oy] = see(0, 0), [ax, ay] = see(1000, 0), [bx, by] = see(0, 1000);
    const W = view.canvas?.clientWidth ?? 0, H = view.canvas?.clientHeight ?? 0, dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    const shown = trailOn(), r = shown ? hunt.route : null, goal = shown ? (hunt.x ?? hunt.lead) : null;
    const key = [ox, oy, ax, ay, bx, by, W, H].map((n) => n.toFixed(1)).join() + `/${r?.at ?? -1},${r?.pts.length ?? 0}/${shown}${hunt.x?.x ?? 0},${hunt.lead?.x ?? 0},${hunt.pool?.x ?? 0}`;
    const at = (x: number, z: number, out: [number, number]): void => {
      out[0] = ox + ((ax - ox) * x + (bx - ox) * z) / 1000;
      out[1] = oy + ((ay - oy) * x + (by - oy) * z) / 1000;
    };
    const p: [number, number] = [0, 0];
    if (key !== st.key) {
      st.key = key;
      const c = st.canvas;
      const w = Math.round(W * dpr), h = Math.round(H * dpr);
      if (c.width !== w || c.height !== h) [c.width, c.height] = [w, h];
      const g = c.getContext('2d');
      if (!g) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      const k = Math.hypot(ax - ox, ay - oy) / 1000;
      if (r) inkRoute(g, r.pts, r.at, at, 2.6, ROUTE.pitch * k, Math.max(1, Math.round(2 / (k * ROUTE.pitch))));
      if (goal) {
        at(goal.x, goal.z, p);
        if (hunt.x) inkCross(g, p[0], p[1], 10);
        else inkScroll(g, p[0], p[1], 9);
      }
      if (hunt.pool) {
        at(hunt.pool.x, hunt.pool.z, p);
        g.beginPath();
        g.arc(p[0], p[1], 5.5, 0, 7);
        g.fillStyle = '#fdf6dc';
        g.fill();
        g.lineWidth = 1.6;
        g.strokeStyle = '#3a2f2a';
        g.stroke();
      }
    }
    const boxes = [];
    if (goal) {
      at(goal.x, goal.z, p);
      boxes.push({ x: p[0] - 11, y: p[1] - 11, w: 22, h: 22 });
    }
    if (hunt.pool) {
      at(hunt.pool.x, hunt.pool.z, p);
      const box = { x: p[0] - 7, y: p[1] - 7, w: 14, h: 14 };
      const el = st.label!, places = besideMark(box, el.offsetWidth, el.offsetHeight, 1);
      publishLabels('treasure', [{ id: 'treasure-pool', rank: RANK.place, at: places }], [...boxes, box]);
      const n = labelChoice('treasure-pool'), b = n === undefined ? null : places[n];
      el.style.visibility = b ? '' : 'hidden';
      if (b) el.style.transform = `translate(${b.x.toFixed(0)}px, ${b.y.toFixed(0)}px)`;
    } else publishLabels('treasure', [], boxes);
  },
  dispose(st) {
    st.canvas?.remove();
    st.label?.remove();
    st.toggle?.remove();
    publishLabels('treasure', [], []);
  },
});
