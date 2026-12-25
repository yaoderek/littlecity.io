// Over the water to and from the shipwrecked (Sea 46): the one with the lantern calls "Ahoy!" to her at the helm till she comes
// (the word stands over them, or at the picture's edge on their side; a ship's bell with it), oftener at first than later; and
// with their cannon aboard, how to fire it stays said till she has fired. Owner: Sea.

import { contentOf } from '@/empire/lights/shared/content';
import { CELL_H } from '@/core/grid';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '../../empire';
import { soundAt } from '../../sound/hooks';
import { appView } from '../../view';
import { seenOnScreen } from '../eye';
import { sayAtSea, seaOf } from '../show';
import { layRescue, type Lay } from './lay';
import lines from './rescue.lines';
import rescue, { RESCUE } from './rescue.rules';
import { talkOf } from './talk';
import './talk.css';

/** Seconds at the helm before each call (the last again and again), how long one stands, and from how far off she is called. */
const CALL = { gaps: [0.8, 7, 9, 14, 25], stays: 2.8, far: 60 } as const;
/** The word is kept this far inside the picture, CSS pixels. */
const EDGE = 64;
/** Seconds after which how to fire is said again (one line stands under a minute: ../start.ts). */
const AGAIN = 40;

interface State {
  stage: LifeStage;
  lay: Lay | null;
  el: HTMLElement | null;
  /** Seconds to the next call, and since the last. */
  wait: number;
  since: number;
  calls: number;
  /** How to fire: seconds since it was said, and its taking back. */
  told: number;
  untell: (() => void) | null;
}

export default defineSystem<State>({
  id: 'lights.sea.rescue-call',
  order: 49,
  create: (ctx) => ({ stage: ctx.stage, lay: null, el: null, wait: CALL.gaps[0], since: 99, calls: 0, told: 0, untell: null }),
  sync() {},
  update(st, dt) {
    const show = seaOf(st.stage), e = empireOf(st.stage), r = e ? contentOf(e, rescue) : null;
    if (!show?.rocks || !r || !e) return;
    // ── how to fire, till she has ──
    if (r.trying && show.voyage.helm && talkOf(st.stage).beat === null) {
      st.told -= dt;
      if (st.told <= 0) {
        const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
        st.untell = sayAtSea({ ui: 'rescue-fire', text: lines.line(touch ? 'rescue.fire-tap' : 'rescue.fire'), x: 0, y: 0, z: 0, life: AGAIN + 2 }, st.stage);
        st.told = AGAIN;
      }
    } else if (st.untell) {
      st.untell();
      st.untell = null;
      st.told = 0;
    }
    // ── the call ──
    const b = show.voyage.boat, l = (st.lay ??= layRescue(show.rocks.find)), off = Math.hypot(b.x - l.high.x, b.z - l.high.z);
    const calls = r.state === 'waiting' && show.voyage.helm && talkOf(st.stage).beat === null && off > RESCUE.talk && off < CALL.far && !document.documentElement.classList.contains('lc-filming');
    st.since += dt;
    if (calls && (st.wait -= dt) <= 0) {
      st.calls++;
      st.wait = CALL.gaps[Math.min(st.calls, CALL.gaps.length - 1)]! + CALL.stays;
      st.since = 0;
      soundAt(st.stage, 'bell', b, { gain: 0.35, rate: 1.5 });
    }
    const up = calls ? Math.max(0, Math.min(1, st.since / 0.25, (CALL.stays - st.since) / 0.5)) : 0;
    const view = appView() as Parameters<typeof seenOnScreen>[0] | undefined;
    if (up <= 0 || !view?.canvas) {
      if (st.el) st.el.style.opacity = '0';
      return;
    }
    if (!st.el) {
      st.el = document.createElement('div');
      st.el.className = 'lc-rescue-call';
      st.el.textContent = lines.line('rescue.call');
      document.body.appendChild(st.el);
    }
    const [x, y] = seenOnScreen(view, [l.high.x, CELL_H + 2.1, l.high.z]), w = view.canvas.clientWidth, h = view.canvas.clientHeight;
    const rise = 6 * Math.min(1, st.since / 0.25), say = 1 + 0.12 * Math.max(0, 1 - st.since / 0.35);
    st.el.style.opacity = String(up);
    st.el.style.transform = `translate(${Math.max(EDGE, Math.min(w - EDGE, x)).toFixed(1)}px, ${(Math.max(EDGE, Math.min(h - EDGE, y)) - rise).toFixed(1)}px) translate(-50%, -100%) scale(${say.toFixed(3)})`;
  },
  dispose(st) {
    st.el?.remove();
    st.untell?.();
  },
});
