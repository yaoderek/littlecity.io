// Driftwood as it is seen: a small bleached log lying in the water, rocking gently and turning slowly where
// it floats. When the boat comes within reach (the rules say so, driftwood.rules.ts) it rises out of the
// water and goes aboard, a block card flies to the Blocks count, and the sea's paper pill over the spot says
// "Driftwood: 1 block" for a moment. Nothing to tap: the pill is the sea's own, shown, not pressed.

import { SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { riseTo } from '@/life/lights/gold.system';
import { seenOnScreen } from '@/life/lights/sea/eye';
import { seaOf } from '@/life/lights/sea/show';
import { appView } from '@/life/lights/view';
import { arc, easeInOut } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { mixColor, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';
import lines from './driftwood.lines';
import driftwood, { DRIFT } from './driftwood.rules';

/** Seconds: the log going aboard, and the pill shown (fading over its last quarter second). */
const UP = 1.1;
const PILL = 2.5;
const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);
/** The wreck's bleached planks' colour (FINDS_LOOK.bleached): wood long in the sea. */
const BLEACHED = '#a69078';

/** A sea-bleached log about 1.1 long, a broken stub of a branch on it; along x, its middle at the origin. */
function logMesh(): MeshData {
  return cached('driftwood-log', () => {
    const b = new MeshBuilder({ ink: 'driftwood' });
    b.with({ color: mixColor(BLEACHED, PALETTE.wood, 0.25), pattern: PATTERN.bark, ink: 'log' }, () => {
      tube(b, [[-0.55, 0, 0.015], [-0.08, 0.015, -0.02], [0.55, 0, 0.015]], [0.11, 0.1, 0.08], { seg: 8, capStart: true, capEnd: true });
      tube(b, [[0.1, 0.05, 0.03], [0.27, 0.11, 0.18]], [0.05, 0.025], { seg: 6, capEnd: true });
    });
    return b.build();
  });
}

interface State {
  stage: LifeStage;
  log: InstanceHandle | null;
  /** Going aboard: from where it lay (world), seconds since. */
  up: { x: number; z: number; t: number } | null;
  pill: { el: HTMLElement; x: number; z: number; t: number } | null;
}

function showPill(st: State, x: number, z: number): void {
  if (typeof document === 'undefined') return;
  const layer = document.querySelector<HTMLElement>('[data-ui="sea"]');
  if (!layer) return;
  st.pill?.el.remove();
  const el = document.createElement('div');
  el.className = 'lc-sea-bubble lc-sea-pop';
  el.dataset.ui = 'sea-driftwood';
  el.style.pointerEvents = 'none';
  const b = document.createElement('b');
  b.textContent = lines.line('driftwood.found', { n: DRIFT.blocks });
  el.appendChild(b);
  layer.appendChild(el);
  st.pill = { el, x, z, t: 0 };
}

function movePill(st: State, dt: number): void {
  const p = st.pill;
  if (!p) return;
  p.t += dt;
  const view = appView();
  if (p.t >= PILL || !view?.worldToScreen) {
    p.el.remove();
    st.pill = null;
    return;
  }
  const [sx, sy] = seenOnScreen(view as Parameters<typeof seenOnScreen>[0], [p.x, SEA_Y + 0.5, p.z]);
  p.el.style.transform = `translate(${Math.round(sx)}px, ${Math.round(sy)}px)`;
  p.el.style.opacity = p.t > PILL - 0.25 ? '0' : '';
}

export default defineSystem<State>({
  id: 'lights.driftwood',
  create: (ctx) => ({ stage: ctx.stage, log: null, up: null, pill: null }),
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const drift = empire ? contentOf(empire, driftwood) : null;
    movePill(st, dt);
    if (!drift) {
      st.log?.setMatrix(HIDDEN);
      return;
    }
    const lay = drift.at;
    const voyage = seaOf(st.stage)?.voyage;
    if (lay && voyage?.repaired && drift.sail(voyage.boat.x, voyage.boat.z)) {
      const x = lay.x + 0.5, z = lay.z + 0.5;
      st.up = { x, z, t: 0 };
      riseTo(st.stage, x, SEA_Y + 0.3, z, DRIFT.blocks, { card: 'blocks' });
      showPill(st, x, z);
    }
    const log = (st.log ??= st.stage.spawnMesh(logMesh(), HIDDEN));
    const t = signals.time.seconds;
    if (drift.at) {
      // Afloat: rocking on the swell, turning slowly where it lies.
      const x = drift.at.x + 0.5, z = drift.at.z + 0.5;
      log.setMatrix(fly(x, SEA_Y - 0.04 + Math.sin(t * 1.3 + x) * 0.025, z, 0.6 + Math.sin(t * 0.12 + z) * 0.5, Math.sin(t * 1.1) * 0.05, Math.cos(t * 0.9) * 0.07, 1, M));
    } else if (st.up && voyage) {
      // Picked up: out of the water and aboard, as the sea's bottle goes.
      const u = st.up;
      u.t += dt;
      const k = Math.min(1, u.t / UP);
      const tx = voyage.boat.x + 0.5, tz = voyage.boat.z + 0.5;
      log.setMatrix(k >= 1 ? HIDDEN : place(u.x + (tx - u.x) * easeInOut(k), SEA_Y + arc(k) * 1.1, u.z + (tz - u.z) * easeInOut(k), t * 0.5, 1 - k * 0.4, 1 - k * 0.4, 1 - k * 0.4, M));
      if (k >= 1) st.up = null;
    } else log.setMatrix(HIDDEN);
  },
  dispose(st) {
    st.log?.release();
    st.pill?.el.remove();
  },
});
