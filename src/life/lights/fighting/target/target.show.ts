// Her fleet's target as it is seen (Fighting 17), on the fleet's rules (../fleet/fleet.rules.ts `focused`, picked with
// T: ./pick.ts). At the helm only, never over the map:
//
//   the crosshair  (Fighting 35, Derek: "T to target would have like a red crosshair over the top, not a flag") a thin red
//                  crosshair over its hull (a gun of a tower: over the gun), in screen space on the sea's layer, one size
//                  however far it lies; it drops in once when picked, follows it, and is gone when the target is beaten,
//                  gone or let go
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
import { appView, mapK } from '@/life/lights/view';
import fleet from '../fleet/fleet.rules';
import lines from './target.lines';
import './target.css';
import { seaLayer } from '@/life/page';

/** How high over the water a hull's crosshair is laid (world units, and a share of its length); seconds the line stands. */
const OVER = { y: 0.5, long: 0.16 } as const;
const ART = 'M-19 0A19 19 0 0 1 19 0A19 19 0 0 1 -19 0M-25 0H-9M9 0H25M0 -25V-9M0 9V25';
const SAY = 7;

interface State {
  stage: LifeStage;
  cross: HTMLElement | null;
  /** The target the crosshair was put up for (a new one drops it in again). */
  on: string | null;
}

const layerOf = seaLayer;
/** Where on a foe its crosshair lies: the middle of its hull as seen, or its gun up on a tower. */
const heightOf = (f: { muzzle?: number; long?: number; heading: number | null }): number =>
  f.muzzle !== undefined && f.long === undefined ? f.muzzle : SEA_Y + OVER.y + (f.long ?? 3) * OVER.long;

function make(st: State, layer: HTMLElement): HTMLElement {
  if (st.cross?.isConnected) return st.cross;
  const el = document.createElement('div');
  el.className = 'lc-target-cross';
  el.dataset.ui = 'fleet-target';
  el.innerHTML = `<svg viewBox="-26 -26 52 52"><path class="lc-target-cross-under" d="${ART}"/><path class="lc-target-cross-line" d="${ART}"/></svg>`;
  layer.appendChild(el);
  st.on = null;
  return (st.cross = el);
}

function hide(st: State): void {
  if (st.cross) st.cross.hidden = true;
  st.on = null;
}

export default defineSystem<State>({
  id: 'lights.fighting.target',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, cross: null, on: null }),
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
    const cross = make(st, layer);
    const w = view.canvas.clientWidth, h = view.canvas.clientHeight;
    const at = eyeToScreen(eye, [foe.x, heightOf(foe), foe.z], w, h);
    const on = !!at && at[0] >= 0 && at[0] <= w && at[1] >= 0 && at[1] <= h;
    cross.hidden = !on;
    if (!on) return;
    cross.style.transform = `translate(${at[0].toFixed(1)}px, ${at[1].toFixed(1)}px)`;
    if (st.on !== id) {
      st.on = id;
      cross.classList.remove('lc-target-in');
      void cross.offsetWidth;
      cross.classList.add('lc-target-in');
    }
  },
  dispose(st) {
    st.cross?.remove();
    Object.assign(st, { cross: null, on: null });
  },
});
