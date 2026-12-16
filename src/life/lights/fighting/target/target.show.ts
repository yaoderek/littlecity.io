// Her fleet's target as it is seen (Fighting 17), on the fleet's rules (../fleet/fleet.rules.ts `focused`, picked with
// T: ./pick.ts). At the helm only, never over the map:
//
//   the ring    a ring on the water round its hull in her own gold (the gold her conquered waters wear on the map),
//               over the fleet's red rings, so it is told apart from every foe merely in reach
//   the flag    a small gold pennant on a staff over it, in screen space on the sea's layer like the pins; it drops in
//               once when picked, and is gone when the target is beaten, gone or let go
//   the line    the first time her ships fight beside her: "Press T over a ship: your fleet fires on it", said over
//               her ship once in a game (the fleet's `taught`)
//
// Nothing loops and nothing here is saved.

import { SEA_Y } from '@/core/grid';
import type { EyePose } from '@/render/api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import gun from '@/life/lights/sea/acts/gun.rules';
import { eyeToScreen } from '@/life/lights/sea/eye';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { appView } from '@/life/lights/view';
import fleet from '../fleet/fleet.rules';
import lines from './target.lines';
import './target.css';

const NS = 'http://www.w3.org/2000/svg';
/** The ring's water round the hull (columns), its points; the flag's height over the water (world units), and seconds the line stands. */
const RING = { clear: 0.9, points: 40 } as const;
const FLAG = { y: 3.2 } as const;
const SAY = 7;

interface State {
  stage: LifeStage;
  ring: SVGSVGElement | null;
  path: SVGPathElement | null;
  under: SVGPathElement | null;
  flag: HTMLElement | null;
  /** The target the flag was put up for (a new one drops it in again). */
  on: string | null;
}

const layerOf = (): HTMLElement | null => (typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('[data-ui="sea"]'));
const mapK = (): number => (appView() as { nav?: { map(): { k: number } } } | undefined)?.nav?.map().k ?? 0;

function make(st: State, layer: HTMLElement): void {
  if (st.ring?.isConnected && st.flag?.isConnected) return;
  st.ring?.remove();
  st.flag?.remove();
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'lc-target-ring');
  svg.dataset.ui = 'fleet-target-ring';
  const under = document.createElementNS(NS, 'path');
  under.setAttribute('class', 'lc-target-ring-under');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('class', 'lc-target-ring-line');
  svg.append(under, path);
  layer.appendChild(svg);
  const flag = document.createElement('div');
  flag.className = 'lc-target-flag';
  flag.dataset.ui = 'fleet-target';
  flag.innerHTML =
    '<div class="lc-target-flag-body"><svg viewBox="0 0 22 30"><path class="lc-target-staff" d="M3 29V2"/><path class="lc-target-pennant" d="M3.6 2.6 L20 7.4 L13 9.6 L20 12.6 L3.6 15.6 Z"/><circle cx="3" cy="2" r="1.6"/></svg></div>';
  layer.appendChild(flag);
  Object.assign(st, { ring: svg, path, under, flag, on: null });
}

function hide(st: State): void {
  if (st.ring) st.ring.style.display = 'none';
  if (st.flag) st.flag.hidden = true;
  st.on = null;
}

export default defineSystem<State>({
  id: 'lights.fighting.target',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, ring: null, path: null, under: null, flag: null, on: null }),
  update(st) {
    const e = empireOf(st.stage);
    const voyage = seaOf(st.stage)?.voyage;
    const view = appView();
    const layer = layerOf();
    const eye = (view?.getEyeCamera?.() as EyePose | null | undefined) ?? null;
    const f = e ? contentOf(e, fleet) : null;
    if (!e || !f || !voyage?.helm || !view?.canvas || !eye || !layer || mapK() > 0.05) return hide(st);

    // The one line, the first time her ships fight beside her.
    if (!f.taught && f.said && f.ships().some((s) => s.following && s.order?.kind === 'fire')) {
      const b = voyage.boat;
      sayAtSea({ ui: 'fleet-target-teach', text: lines.line('target.teach'), x: b.x, y: SEA_Y + 3.4, z: b.z, life: SAY, follow: () => ({ x: voyage.boat.x, y: SEA_Y + 3.4, z: voyage.boat.z }) }, st.stage);
      f.teach();
    }

    const id = f.focused;
    const foe = id ? contentOf(e, gun)?.foes().find((x) => x.id === id) : undefined;
    if (!foe) return hide(st);
    make(st, layer);
    const w = view.canvas.clientWidth, h = view.canvas.clientHeight;
    // The ring round its hull on the water.
    const r = (foe.long ?? foe.r * 4.3) / 2 + RING.clear;
    let d = '';
    for (let i = 0; i <= RING.points; i++) {
      const a = (i / RING.points) * Math.PI * 2;
      const p = eyeToScreen(eye, [foe.x + Math.cos(a) * r, SEA_Y + 0.05, foe.z + Math.sin(a) * r], w, h);
      if (!p) {
        d = '';
        break;
      }
      d += `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    }
    st.ring!.style.display = d ? 'block' : 'none';
    st.path!.setAttribute('d', d);
    st.under!.setAttribute('d', d);
    // The flag over it.
    const at = eyeToScreen(eye, [foe.x, SEA_Y + FLAG.y + (foe.long ?? 3) * 0.35, foe.z], w, h);
    const flag = st.flag!;
    const on = !!at && at[0] >= 0 && at[0] <= w && at[1] >= 0 && at[1] <= h;
    flag.hidden = !on;
    if (on) flag.style.transform = `translate(${Math.round(at[0])}px, ${Math.round(at[1])}px)`;
    if (on && st.on !== id) {
      st.on = id;
      flag.classList.remove('lc-target-in');
      void flag.offsetWidth;
      flag.classList.add('lc-target-in');
    }
  },
  dispose(st) {
    st.ring?.remove();
    st.flag?.remove();
    Object.assign(st, { ring: null, path: null, under: null, flag: null, on: null });
  },
});
