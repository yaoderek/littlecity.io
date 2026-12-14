// Turn back (Sea, order 20): at the helm, before her boat takes water past her lamp's reach she is told so plainly,
// told again as it gets worse, and told "Safe water" when she is back. Owner: Sea.
//
//   the note    one line at the screen's centre-top, the look of the helm's keys line (`lc-card lc-job-hint`,
//               ./start.ts) set under the top edge where the frame's caption stands (`.lc-job-show`). It reads
//               only what the voyage says she feels (`lamp`, `heavy`, `taking`, src/empire/voyage/voyage.ts):
//                 near     lamp under TURNBACK.near (and no water taken): too rough beyond her light, turn back
//                 rough    heavy with her lamp left (a rough patch she does not ride): rough here
//                 taking   taking water, a quarter, half or nearly full (TURNBACK.half, .full): turn back now
//                 safe     the warning is over (lamp back over TURNBACK.clear, nothing heavy): "Safe water",
//                          TURNBACK.safe seconds, then nothing
//               The dinghy (no lamp, cannot founder) and anything but her helm: no note.
//   the way     while a warning is up, a small arrow at the screen's edge points the way to the nearest lit
//               water (`wayHome`: the voyage's own `darkAt`, sampled round her).
//
// Never two notes at once: one element, one line. It fades in and out; its words change in place.

import { SEA_Y } from '@/core/grid';
import type { EyePose } from '@/render/api';
import { eyeToScreen } from './eye';
import lines from './turnback.lines';
import './turnback.css';

/** The thresholds, on the voyage's own numbers. */
export const TURNBACK = {
  /** Her lamp under this: the water ahead is too rough for her light. */
  near: 0.25,
  /** Her lamp back over this (and nothing heavy): safe water again (a little over `near`, so it never flickers). */
  clear: 0.32,
  /** `taking` at which she is half full, and nearly full. */
  half: 0.4,
  full: 0.75,
  /** How far `taking` must fall back under a level before the words go back down. */
  give: 0.05,
  /** Seconds "Safe water" stays. */
  safe: 2.5,
  /** The arrow's margins from the screen's edges (pixels): clear of the note above and the keys and Leave below. */
  edge: { side: 34, top: 78, bottom: 86 },
} as const;

export type Warning = 'near' | 'rough' | 'taking-1' | 'taking-2' | 'taking-3';
export type Note = Warning | 'safe';

/** What she feels, as the voyage says it. */
export interface Felt {
  lamp: number;
  heavy: number;
  taking: number;
}

const levelOf = (w: Note | null): number => (w === 'taking-1' ? 1 : w === 'taking-2' ? 2 : w === 'taking-3' ? 3 : 0);

/**
 * The warning for what she feels, or null in safe water. `was`: the note up now (its words go down a level only
 * once `taking` is TURNBACK.give under it, and "near" holds until her lamp is back over TURNBACK.clear).
 */
export function warningOf(f: Felt, was: Note | null = null): Warning | null {
  if (f.taking > 0) {
    const prev = levelOf(was);
    const up = f.taking >= TURNBACK.full ? 3 : f.taking >= TURNBACK.half ? 2 : 1;
    const down = f.taking >= TURNBACK.full - TURNBACK.give ? 3 : f.taking >= TURNBACK.half - TURNBACK.give ? 2 : 1;
    const level = Math.max(up, Math.min(prev, down));
    return `taking-${level}` as Warning;
  }
  const warned = was !== null && was !== 'safe';
  const low = f.lamp < TURNBACK.near || (warned && f.lamp < TURNBACK.clear);
  if (f.heavy > 0) return low ? 'near' : 'rough';
  return low ? 'near' : null;
}

/** The words for a note. */
export function wordsOf(n: Note): string {
  return lines.line(`turnback.${n}`);
}

/**
 * The way to the nearest lit water from (x, z): a unit step on the water, or null when she is in lit water (or
 * no way is better than another). `darkAt` is the voyage's own (columns from the nearest lit water).
 */
export function wayHome(darkAt: (x: number, z: number) => number, x: number, z: number, n = 32, r = 3): { x: number; z: number } | null {
  const here = darkAt(x, z);
  if (!(here > 0)) return null;
  let best: { x: number; z: number } | null = null;
  let bd = here;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const dx = Math.cos(a), dz = Math.sin(a);
    const d = darkAt(x + dx * r, z + dz * r);
    if (d < bd - 1e-9) [best, bd] = [{ x: dx, z: dz }, d];
  }
  return best;
}

/**
 * Where the arrow stands: on the screen's border less TURNBACK.edge, along the screen's way `(vx, vy)` from its
 * middle, and the way it points (degrees clockwise from the screen's right). Null: no way.
 */
export function edgeAlong(vx: number, vy: number, w: number, h: number): { x: number; y: number; turn: number } | null {
  const n = Math.hypot(vx, vy);
  if (!(n > 1e-9)) return null;
  const m = TURNBACK.edge;
  const cx = w / 2, cy = (m.top + h - m.bottom) / 2;
  const hw = Math.max(1, w / 2 - m.side), hh = Math.max(1, (h - m.top - m.bottom) / 2);
  const k = Math.min(hw / Math.max(1e-9, Math.abs(vx)), hh / Math.max(1e-9, Math.abs(vy)));
  return { x: cx + vx * k, y: cy + vy * k, turn: (Math.atan2(vy, vx) * 180) / Math.PI };
}

/** The note's course over time: the warning while there is one, then "Safe water" for a moment, then nothing. */
export function createNoteClock(): { step(dt: number, felt: Felt | null): Note | null; readonly note: Note | null } {
  let note: Note | null = null;
  let safeFor = 0;
  return {
    get note() {
      return note;
    },
    step(dt, felt) {
      if (!felt) {
        safeFor = 0;
        return (note = null);
      }
      const w = warningOf(felt, note);
      if (w) {
        safeFor = 0;
        return (note = w);
      }
      if (note !== null && note !== 'safe') {
        safeFor = TURNBACK.safe;
        return (note = 'safe');
      }
      if (note === 'safe' && (safeFor -= dt) > 0) return note;
      return (note = null);
    },
  };
}

/** What the helm hands it each frame: what she feels and where she is, or null when she is not at a helm with a lamp. */
export interface TurnbackFrame {
  felt: Felt;
  x: number;
  z: number;
  darkAt(x: number, z: number): number;
}

/** The note and the arrow, on the sea's layer (./start.ts mounts it and steps it once a frame). */
export function mountTurnback(layer: HTMLElement): { step(dt: number, at: TurnbackFrame | null, eye: EyePose | null, w: number, h: number): void; readonly note: Note | null } {
  const clock = createNoteClock();
  const el = document.createElement('div');
  el.className = 'lc-card lc-job-hint lc-sea-turnback';
  el.dataset.ui = 'sea-turnback';
  layer.appendChild(el);
  const NS = 'http://www.w3.org/2000/svg';
  const arrow = document.createElement('div');
  arrow.className = 'lc-sea-home';
  arrow.dataset.ui = 'sea-home';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '-13 -13 26 26');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', 'M -6 -8 Q -2 -8 9 -1 Q 10 0 9 1 Q -2 8 -6 8 Q -8 8 -7 6 L -2 0 L -7 -6 Q -8 -8 -6 -8 Z');
  svg.appendChild(path);
  arrow.appendChild(svg);
  layer.appendChild(arrow);
  let shown: Note | null = null;
  /** The arrow's way, eased (radians on the screen), and whether it stands. */
  let turn: number | null = null;
  let arrowOn = false;
  return {
    get note() {
      return clock.note;
    },
    step(dt, at, eye, w, h) {
      const note = clock.step(dt, at ? at.felt : null);
      if (note !== shown) {
        // (Its words change in place; going, it fades with its last words still on it.)
        if (note) el.textContent = wordsOf(note);
        el.classList.toggle('lc-sea-turnback-on', note !== null);
        el.classList.toggle('lc-sea-turnback-safe', note === 'safe');
        shown = note;
      }
      // The way home: from her on the screen toward the nearest lit water, laid on the screen's edge.
      let place: { x: number; y: number; turn: number } | null = null;
      const way = at && eye && note && note !== 'safe' ? wayHome(at.darkAt, at.x, at.z) : null;
      if (at && eye && way) {
        const s0 = eyeToScreen(eye, [at.x, SEA_Y, at.z], w, h);
        const s1 = eyeToScreen(eye, [at.x + way.x * 4, SEA_Y, at.z + way.z * 4], w, h);
        // (A way that goes behind the eye: straight down the screen, toward her stern.)
        const v = s0 && s1 ? [s1[0] - s0[0], s1[1] - s0[1]] : [0, 1];
        const want = Math.atan2(v[1]!, v[0]!);
        if (turn === null) turn = want;
        else {
          const d = Math.atan2(Math.sin(want - turn), Math.cos(want - turn));
          turn += d * Math.min(1, dt * 4);
        }
        place = edgeAlong(Math.cos(turn), Math.sin(turn), w, h);
      } else turn = null;
      if (place) arrow.style.transform = `translate(${Math.round(place.x)}px, ${Math.round(place.y)}px) rotate(${place.turn.toFixed(1)}deg)`;
      if (!!place !== arrowOn) arrow.classList.toggle('lc-sea-home-on', (arrowOn = !!place));
    },
  };
}
