// The way to the mission chosen, at the helm (Sea 47): the map's gold pin at the edge of the view, its tip the way the
// place lies, and how far it is; where the place is in the view, the pin stands over it. Owner: Sea.
//
// The chosen one is the nearest, or the one she clicked in the Missions or on the map (./goals.ts). It only points:
// nothing while she is fired at, in a race, a film or a flight, nothing once she is there, and nothing while the world map is up.

import { SEA_Y } from '@/core/grid';
import { defineSystem, type LifeStage } from '@/life/api';
import { appView } from '@/life/lights/view';
import { seaLayer, theOne } from '@/life/page';
import type { EyePose } from '@/render/api';
import { eyeToScreen } from '../eye';
import { raceNow } from '../race/race';
import { seaOf } from '../show';
import lines from './chart.lines';
import { goalsOf, pinSvg, tipTo, type Goal } from './goals';

/** Columns from the place within which nothing points any more; metres a column is said to be; seconds between reads; the room kept at the edges (CSS pixels). */
const ARROW = { there: 12, metres: 4, every: 0.3, side: 40, top: 96, bottom: 150 } as const;

/**
 * Where the pin stands on a w × h view: at the place itself (`on`), or at the edge the way it lies, with the way its tip
 * points there (dx, dy).
 */
export function arrowAt(eye: EyePose, x: number, z: number, w: number, h: number): { x: number; y: number; on: boolean; dx: number; dy: number } {
  const p = eyeToScreen(eye, [x, SEA_Y + 1.5, z], w, h);
  const l = ARROW.side, r = w - ARROW.side, t = Math.min(ARROW.top, h * 0.3), b = h - Math.min(ARROW.bottom, h * 0.35);
  if (p && p[0] >= l && p[0] <= r && p[1] <= b) return { x: p[0], y: Math.max(t, p[1]), on: true, dx: 0, dy: 1 };
  const a = (eye.yaw * Math.PI) / 180, dx = x - eye.eye[0], dz = z - eye.eye[2], d = Math.hypot(dx, dz) || 1;
  const across = (dx * Math.cos(a) - dz * Math.sin(a)) / d, ahead = (-dx * Math.sin(a) - dz * Math.cos(a)) / d;
  // (Beside her at the height of the sea's far edge, lower the further it lies behind.)
  const side = across >= 0 ? 1 : -1, y = Math.max(t + 40, h * 0.42) + (b - h * 0.42) * Math.max(0, -ahead) * 0.8;
  return { x: side > 0 ? r : l, y: Math.min(b, y), on: false, dx: side, dy: Math.max(0, -ahead) };
}

interface State {
  stage: LifeStage;
  el: HTMLElement | null;
  pin: SVGElement | null;
  far: HTMLElement | null;
  goal: Goal | null;
  readIn: number;
  drawn: string;
}

export default defineSystem<State>({
  id: 'lights.sea.goal-arrow',
  order: 48,
  create: (ctx) => ({ stage: ctx.stage, el: null, pin: null, far: null, goal: null, readIn: 0, drawn: '' }),
  update(st, dt) {
    if (typeof document === 'undefined') return;
    const sea = seaOf(st.stage), v = sea?.voyage, view = appView(), eye = (view?.getEyeCamera?.() ?? null) as EyePose | null;
    // (The small chart stands exactly while she steers: not in a glide, a film, a flight, or behind the world map.)
    const chart = theOne('[data-ui="helm-chart"]');
    const steering = !!v?.helm && !!eye && !!view?.canvas && !!chart && !chart.hidden && !sea?.underFire && !raceNow();
    if ((st.readIn -= dt) <= 0) {
      st.readIn = ARROW.every;
      st.goal = steering ? (goalsOf(st.stage, v.boat)[0] ?? null) : null;
    }
    const g = steering ? st.goal : null, d = g ? Math.hypot(g.x - v!.boat.x, g.z - v!.boat.z) : 0;
    if (!g || d < ARROW.there) {
      if (st.el && !st.el.hidden) st.el.hidden = true;
      return;
    }
    if (!st.el?.isConnected) {
      const layer = seaLayer();
      if (!layer) return;
      const el = document.createElement('div');
      el.className = 'lc-goal-arrow';
      el.dataset.ui = 'goal-arrow';
      el.innerHTML = `${pinSvg()}<span></span>`;
      layer.prepend(el);
      Object.assign(st, { el, pin: el.querySelector('svg'), far: el.querySelector('span'), drawn: '' });
    }
    st.el!.hidden = false;
    const at = arrowAt(eye!, g.x, g.z, view!.canvas!.clientWidth, view!.canvas!.clientHeight);
    const words = lines.line('chart.far', { n: Math.round((d * ARROW.metres) / 10) * 10 });
    const turn = at.on ? 0 : tipTo(at.dx, at.dy);
    const key = `${at.x.toFixed(1)},${at.y.toFixed(1)},${turn.toFixed(2)},${words}`;
    if (key === st.drawn) return;
    st.drawn = key;
    st.el!.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`;
    st.pin!.style.transform = `rotate(${turn.toFixed(2)}rad)`;
    // (Under a pin at the edge, over one on its place.)
    st.far!.style.transform = at.on ? 'translate(0, -32px)' : `translate(${(-at.dx * 8).toFixed(0)}px, 22px)`;
    if (st.far!.textContent !== words) st.far!.textContent = words;
  },
  dispose(st) {
    st.el?.remove();
  },
});
