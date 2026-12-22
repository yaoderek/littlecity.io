// The helm's view in a fight (Sea, order 10). Owner: Sea. Pure.
//
// While something wears the ring the view from the helm opens to take in the foe and her own ship together.
// The helm's own eye (src/empire/jobs/helm.ts) is left as it is; this lays a second eye over it, a frame at a
// time (./start.ts, after the job's step and before anything is drawn):
//
//   - it looks the way the helm's eye looks (the same yaw: the helm's turn behind her and the player's own drag
//     turn it, so the angle never jumps), from higher and steeper (FIGHT.pitch);
//   - it stands where every corner of her ship and of what is held (the ringed foe; a second foe that is firing
//     at her) falls inside the screen less FIGHT's margins, as near as that allows (`fit`: exact, no search), and
//     never nearer her than the helm's own eye;
//   - a change of what is held (a foe comes in reach, the ring moves to another, it sinks, she drags to look
//     round) never moves the view at once: what was shown is kept as a remainder over the new place and eased
//     away (`FIGHT.ease` seconds), so nothing snaps, and once it has gone the fit is exact again;
//   - with nothing held, and the remainder gone, the helm's own eye is handed back untouched.

import { SEA_Y } from '@/core/grid';
import type { EyePose } from '@/render/api';
import { basis } from './eye';

type V3 = [number, number, number];

export const FIGHT = {
  /** The fight eye's pitch (degrees; the helm's own is about -25). */
  pitch: -40,
  /** Kept clear at the screen's sides, top and bottom (CSS pixels): 120 asked, and some over for a mast's rake. */
  side: 150,
  top: 140,
  bottom: 150,
  /** Seconds a change of what is held takes to ease in (and to ease back to the helm's own eye). */
  ease: 1.1,
  /** Seconds to give way to her own drag. */
  yield: 0.45,
  /** Seconds a foe is still held after it has left the ring (it sank, it fell out of reach): the end is seen. */
  linger: 1.2,
  /** A second foe firing at her is taken into the view within this many columns of her, let go `slack` farther off, and kept `quiet` seconds after it last bore on her (its aim comes and goes as both ships turn). */
  second: 16,
  slack: 2,
  quiet: 4,
  /** A firing foe the view does not hold: counted as seen this far inside the screen (CSS pixels), else a mark stands at the screen's edge, this far in. */
  seen: 24,
  mark: { side: 46, top: 118, bottom: 104 },
  /** Her own ship as the fit takes her: a box round hull, yard and masthead (columns). */
  her: { long: 3.5, wide: 1.9, tall: 3.4 },
  /** Water kept round a held foe's hull (columns): its ring at its tightest lies inside the fit. */
  round: 0.5,
} as const;

/** The space the fight view keeps clear at the screen's sides, top and bottom, and where the edge mark stands (CSS pixels). */
export interface Margins {
  side: number;
  top: number;
  bottom: number;
  mark: { side: number; top: number; bottom: number };
}

/**
 * (Look 04) A phone's margins: FIGHT's own would leave a sideways phone's fight a hundred pixels high. Sideways the
 * foe's bar is at the top and the thumbs at the sides; upright the buttons are at the bottom.
 */
export function touchMargins(w: number, h: number): Margins {
  return w > h
    ? { side: Math.min(FIGHT.side, w * 0.14), top: Math.min(FIGHT.top, h * 0.2), bottom: Math.min(FIGHT.bottom, h * 0.1), mark: { side: 34, top: 34, bottom: 34 } }
    : { side: Math.min(FIGHT.side, w * 0.08), top: Math.min(FIGHT.top, h * 0.16), bottom: Math.min(FIGHT.bottom + 60, h * 0.24), mark: { side: 24, top: 110, bottom: 190 } };
}

/** A thing the view holds: a box on the water (a foe with no heading: round, as wide as it is long). */
export interface Held {
  id: string;
  x: number;
  z: number;
  /** Degrees (0 toward -z, 90 toward -x), or null. */
  heading: number | null;
  long: number;
  wide: number;
  tall: number;
}

/** The corners of a held thing (world units), and, with `round`, points of a circle on the water about it. */
export function cornersOf(h: Held, round = 0): V3[] {
  const a = ((h.heading ?? 0) * Math.PI) / 180;
  const fx = -Math.sin(a), fz = -Math.cos(a);
  const l = h.long / 2, w = (h.heading === null ? h.long : h.wide) / 2;
  const out: V3[] = [];
  for (const y of [SEA_Y, SEA_Y + h.tall])
    for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) out.push([h.x + fx * l * i - fz * w * j, y, h.z + fz * l * i + fx * w * j]);
  if (round > 0) for (let k = 0; k < 12; k++) out.push([h.x + Math.cos((k / 12) * Math.PI * 2) * (l + round), SEA_Y, h.z + Math.sin((k / 12) * Math.PI * 2) * (l + round)]);
  return out;
}

/**
 * Where an eye looking along `look` (its yaw, pitch and field) must stand so that every point falls inside a
 * w × h screen less the margins, as near as that allows; `least`: a point and the least depth it is kept at.
 */
export function fit(look: Pick<EyePose, 'yaw' | 'pitch' | 'fov'>, w: number, h: number, pts: readonly V3[], margin: { side: number; top: number; bottom: number }, least?: { at: V3; depth: number }): V3 {
  const { f, r, u, th, tv } = basis({ eye: [0, 0, 0], ...look }, w / Math.max(1, h));
  const a = th * Math.max(0.2, 1 - (2 * margin.side) / Math.max(1, w));
  const bt = tv * Math.max(0.2, 1 - (2 * margin.top) / Math.max(1, h)), bb = tv * Math.max(0.2, 1 - (2 * margin.bottom) / Math.max(1, h));
  const dot = (p: readonly number[], q: readonly number[]): number => p[0]! * q[0]! + p[1]! * q[1]! + p[2]! * q[2]!;
  let A = -Infinity, B = -Infinity, C = -Infinity, D = -Infinity;
  for (const p of pts) {
    const pr = dot(p, r), pu = dot(p, u), pf = dot(p, f);
    A = Math.max(A, pr - a * pf);
    B = Math.max(B, -pr - a * pf);
    C = Math.max(C, pu - bt * pf);
    D = Math.max(D, -pu - bb * pf);
  }
  let ef = Math.min(-(A + B) / (2 * a), -(C + D) / (bt + bb));
  if (least) ef = Math.min(ef, dot(least.at, f) - least.depth);
  const er = (A - B) / 2, eu = (C - D + (bt - bb) * ef) / 2;
  return [r[0] * er + u[0] * eu + f[0] * ef, r[1] * er + u[1] * eu + f[1] * ef, r[2] * er + u[2] * eu + f[2] * ef];
}

/** Does a held thing's box stand between two points (an eye and a point on the water beyond it)? */
export function hides(from: readonly number[], to: readonly number[], h: Held): boolean {
  const a = ((h.heading ?? 0) * Math.PI) / 180;
  const fx = -Math.sin(a), fz = -Math.cos(a);
  const local = (p: readonly number[]): V3 => [(p[0]! - h.x) * fx + (p[2]! - h.z) * fz, p[1]! - SEA_Y, -(p[0]! - h.x) * fz + (p[2]! - h.z) * fx];
  const A = local(from), B = local(to);
  const half = [h.long / 2, 0, (h.heading === null ? h.long : h.wide) / 2];
  const lo = [-half[0]!, 0, -half[2]!], hi = [half[0]!, h.tall, half[2]!];
  let t0 = 0, t1 = 0.999;
  for (let i = 0; i < 3; i++) {
    const d = B[i]! - A[i]!;
    if (Math.abs(d) < 1e-9) {
      if (A[i]! < lo[i]! || A[i]! > hi[i]!) return false;
      continue;
    }
    const p = (lo[i]! - A[i]!) / d, q = (hi[i]! - A[i]!) / d;
    t0 = Math.max(t0, Math.min(p, q));
    t1 = Math.min(t1, Math.max(p, q));
    if (t0 > t1) return false;
  }
  return true;
}

/** The second foe the view takes in, and how long since it last bore on her. */
export interface Second {
  id: string | null;
  quiet: number;
}

/**
 * Which foe the view takes in beside the ringed one: the nearest other foe firing at her within FIGHT.second
 * columns; one already taken in is kept while it stays near, through FIGHT.quiet seconds of not bearing.
 */
export function secondOf(dt: number, her: { x: number; z: number }, foes: readonly { id: string; x: number; z: number; firing?: boolean }[], ringed: string, was: Second): Second {
  const far = (f: { x: number; z: number }): number => Math.hypot(f.x - her.x, f.z - her.z);
  const kept = was.id === null ? undefined : foes.find((f) => f.id === was.id && f.id !== ringed);
  if (kept && far(kept) <= FIGHT.second + FIGHT.slack) {
    if (kept.firing) return { id: kept.id, quiet: 0 };
    if (was.quiet + dt < FIGHT.quiet) return { id: kept.id, quiet: was.quiet + dt };
  }
  let best: { id: string; d: number } | null = null;
  for (const f of foes) {
    if (!f.firing || f.id === ringed) continue;
    const d = far(f);
    if (d <= FIGHT.second && (!best || d < best.d)) best = { id: f.id, d };
  }
  return { id: best?.id ?? null, quiet: 0 };
}

/**
 * Where a mark stands at the screen's edge for a point the eye does not show: on the border of the screen less
 * the mark's margins, along the way from the screen's middle to the point (a point behind the eye: the way it
 * lies), and the way it points (degrees clockwise from the screen's right). Null: the point is on the screen.
 */
export function edgeOf(eye: EyePose, p: readonly number[], w: number, h: number, m: Margins['mark'] = FIGHT.mark): { x: number; y: number; turn: number } | null {
  const { f, r, u, th, tv } = basis(eye, w / Math.max(1, h));
  const d = [p[0]! - eye.eye[0], p[1]! - eye.eye[1], p[2]! - eye.eye[2]];
  const dot = (q: readonly number[]): number => d[0]! * q[0]! + d[1]! * q[1]! + d[2]! * q[2]!;
  const pf = dot(f), pr = dot(r), pu = dot(u);
  if (pf > 1e-6) {
    const sx = (w / 2) * (1 + pr / (pf * th)), sy = (h / 2) * (1 - pu / (pf * tv));
    if (sx >= FIGHT.seen && sx <= w - FIGHT.seen && sy >= FIGHT.seen && sy <= h - FIGHT.seen) return null;
  }
  const vx = (pr / th) * (w / 2), vy = (-pu / tv) * (h / 2);
  const cx = w / 2, cy = (m.top + h - m.bottom) / 2;
  const hw = Math.max(1, w / 2 - m.side), hh = Math.max(1, (h - m.top - m.bottom) / 2);
  const n = Math.hypot(vx, vy);
  if (n < 1e-9) return { x: cx, y: cy + hh, turn: 90 };
  const k = Math.min(hw / Math.max(1e-9, Math.abs(vx)), hh / Math.max(1e-9, Math.abs(vy)));
  return { x: cx + vx * k, y: cy + vy * k, turn: (Math.atan2(vy, vx) * 180) / Math.PI };
}

export interface FightView {
  /**
   * A frame at the helm. `helm`: the eye as the helm (or the frame's glide) set it; `her`: her ship; `held`: what
   * the view is to take in now (the ringed foe first), none: nothing; `yielding`: she drags to look round (or did
   * within two seconds); `margins`: a phone's (FIGHT's own where left out). The eye to show: `helm` itself, the very object, when there is nothing to add to it.
   */
  step(dt: number, helm: EyePose, w: number, h: number, her: Held, held: readonly Held[], yielding: boolean, margins?: Margins): EyePose;
  /** The helm is left: the next helm begins from its own eye. */
  reset(): void;
  /** What is held now (for tests and pictures): the ids, '' for none; and whether the view is still easing. */
  debug(): { held: string; easing: boolean };
}

const smooth = (t: number): number => t * t * (3 - 2 * t);

export function createFightView(): FightView {
  let shown: EyePose | null = null;
  let key = '';
  /** What was shown over the new place when what is held last changed (along the look's right, up and level forward; pitch), and how far it has eased away. */
  let rest: { r: number; u: number; f: number; pitch: number; t: number; seconds: number } | null = null;
  let last: Held[] = [];
  let linger = 0;
  const level = (yaw: number): { r: V3; f: V3 } => {
    const y = (yaw * Math.PI) / 180;
    return { r: [Math.cos(y), 0, -Math.sin(y)], f: [-Math.sin(y), 0, -Math.cos(y)] };
  };
  return {
    step(dt, helm, w, h, her, held, yielding, margins = FIGHT) {
      if (held.length > 0) {
        last = held.map((q) => ({ ...q }));
        linger = FIGHT.linger;
      } else if (linger > 0) linger -= dt;
      // (The first frame of a helm: what is shown is the eye as it was handed over, so a foe already in reach eases in too.)
      shown ??= helm;
      const hold = held.length > 0 ? held : linger > 0 ? last : [];
      const fighting = hold.length > 0 && !yielding;
      const k = fighting ? hold.map((q) => q.id).join('|') : '';
      let to = helm;
      if (fighting) {
        const look = { yaw: helm.yaw, pitch: Math.min(helm.pitch, FIGHT.pitch), fov: helm.fov };
        const pts = cornersOf(her);
        for (const q of hold) pts.push(...cornersOf(q, FIGHT.round));
        const mid: V3 = [her.x, SEA_Y, her.z];
        const eye = fit(look, w, h, pts, margins, { at: mid, depth: Math.hypot(helm.eye[0] - her.x, helm.eye[1] - SEA_Y, helm.eye[2] - her.z) * 0.9 });
        to = { eye, ...look };
      }
      if (k !== key) {
        key = k;
        if (shown) {
          const b = level(to.yaw);
          const d = [shown.eye[0] - to.eye[0], shown.eye[1] - to.eye[1], shown.eye[2] - to.eye[2]];
          rest = { r: d[0]! * b.r[0] + d[2]! * b.r[2], u: d[1]!, f: d[0]! * b.f[0] + d[2]! * b.f[2], pitch: shown.pitch - to.pitch, t: 0, seconds: k === '' && yielding ? FIGHT.yield : FIGHT.ease };
        }
      }
      let out = to;
      if (rest) {
        rest.t = Math.min(1, rest.t + dt / rest.seconds);
        const left = 1 - smooth(rest.t);
        if (rest.t >= 1) rest = null;
        else {
          const b = level(to.yaw);
          out = { eye: [to.eye[0] + (b.r[0] * rest.r + b.f[0] * rest.f) * left, to.eye[1] + rest.u * left, to.eye[2] + (b.r[2] * rest.r + b.f[2] * rest.f) * left], yaw: to.yaw, pitch: to.pitch + rest.pitch * left, fov: to.fov };
        }
      }
      shown = out;
      return out;
    },
    reset() {
      shown = null;
      key = '';
      rest = null;
      last = [];
      linger = 0;
    },
    debug: () => ({ held: key, easing: rest !== null }),
  };
}
