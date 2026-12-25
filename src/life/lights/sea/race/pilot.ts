// How a captain sails a course by itself (Sea 44): along its line, looking ahead as far as the water is clear, round what lies in
// the way (a fallen rock, another boat), each with a way of its own. It only steers: the boat is sailed by the helm's own step
// (../../../../empire/voyage/sailing.ts `stepBoat`), the same wind, hulls and shores as hers. Pure. Owner: Sea.

import { boatOf } from '@/empire/lights/sea/boats';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { headingOf, hullOf, stepBoat, turnFrom, type Boat, type HullBox, type SeaWind, type Solid } from '@/empire/voyage/sailing';
import type { P2 } from './course';

/** A way of sailing. */
export interface Ways {
  /** The boat, and its pace as a share of that boat's own. */
  kind: CraftKind;
  pace: number;
  /** Columns it looks ahead along the line: more cuts the corners. */
  look: number;
  /** Quicker (over 0) on a straight, and as much slower in a turn. */
  straight?: number;
  /** Columns to the right of the line it likes to keep (under 0: the left). */
  side?: number;
  /** It steers into a boat beside it. */
  rams?: boolean;
}

export interface Pilot {
  /** How far along the line it is, in points. */
  at: number;
  /** Seconds without way, and seconds left of backing off. */
  stuck: number;
  back: number;
  /** Seconds to its next look ahead, and what it then steers for. */
  wait: number;
  aim: P2;
}
/** The line is the whole race, open; past its end, its end. */
const point = (line: readonly P2[], n: number): P2 => line[Math.max(0, Math.min(line.length - 1, Math.floor(n)))]!;
export const pilotAt = (line: readonly P2[], at: number): Pilot => ({ at, stuck: 0, back: 0, wait: 0, aim: point(line, at + 2) });

const far = (a: P2, b: P2): number => Math.hypot(a.x - b.x, a.z - b.z);

/** How far round the line (x, z) is, going on from `at`: the nearest point of those just ahead. */
export function onLine(line: readonly P2[], at: number, p: P2, ahead = 9): number {
  let best = at, near = Infinity;
  for (let k = -1; k <= ahead; k++) {
    const n = Math.floor(at) + k;
    if (n < 0) continue;
    const a = point(line, n), b = point(line, n + 1), l = far(a, b) || 1;
    const u = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / (l * l)));
    const d = Math.hypot(a.x + (b.x - a.x) * u - p.x, a.z + (b.z - a.z) * u - p.z) + Math.abs(k) * 0.05;
    if (d < near) [near, best] = [d, n + u];
  }
  return Math.max(at, best);
}

/** Water all the way from a to b for a boat this wide. */
function clearWay(a: P2, b: P2, half: number, solid: Solid, hulls: readonly HullBox[]): boolean {
  const d = far(a, b) || 1, ux = (b.x - a.x) / d, uz = (b.z - a.z) / d;
  for (let s = 0.6; s <= d; s += 0.7) for (const o of [0, -half, half]) if (solid(a.x + ux * s - uz * o, a.z + uz * s + ux * o)) return false;
  for (const h of hulls) {
    const t = Math.max(0, Math.min(d, (h.x - a.x) * ux + (h.z - a.z) * uz));
    if (t <= 0.5) continue;
    if (Math.hypot(a.x + ux * t - h.x, a.z + uz * t - h.z) < half + Math.min(h.long, h.beam * 1.6) / 2) return false;
  }
  return true;
}

const OFFS = [0, 2, -2, 3.6, -3.6, 5.2, -5.2] as const;

/** Sails `b` on for a tick along `line`. `rocks`: what lies or is about to lie in the water; `boats`: the others; `her`: whom a rammer is after; `shun`: water to steer round, though nothing lies in it yet. */
export function pilot(b: Boat, p: Pilot, w: Ways, line: readonly P2[], wind: SeaWind, solid: Solid, rocks: readonly HullBox[], boats: readonly HullBox[], her: HullBox | null, dt: number, share = 1, gates: readonly { at: number; half: number }[] = [], shun: readonly HullBox[] = []): void {
  const d = CRAFT[w.kind], [long, beam] = hullOf(w.kind);
  p.at = onLine(line, p.at, b);
  if ((p.wait -= dt) <= 0) {
    p.wait = 0.12;
    const half = beam / 2 + 0.45, slower = boats.filter((h) => far(h, b) < 9);
    let to: P2 | null = null;
    const step = far(line[0]!, line[1]!) || 3, reach = Math.max(2, Math.round((w.look + b.speed * 0.8) / step));
    look: for (const hulls of shun.length ? [[...rocks, ...shun, ...slower], [...rocks, ...shun], rocks] : [[...rocks, ...slower], rocks]) for (let k = reach; k >= 1; k--) {
      const n = Math.floor(p.at) + k, q = point(line, n), r = point(line, n + 1), l = far(q, r) || 1;
      // (To the right of the way it goes: +z of +x. At a gate, between its buoys.)
      const most = gates.find((g) => Math.abs(g.at - n) <= 4)?.half ?? 9;
      for (const o of OFFS) {
        const s = o + (o === 0 ? (w.side ?? 0) : 0);
        if (Math.abs(s) > most - 0.8) continue;
        const at = { x: q.x - ((r.z - q.z) / l) * s, z: q.z + ((r.x - q.x) / l) * s };
        if (clearWay(b, at, half, solid, hulls)) {
          to = at;
          break look;
        }
        if (o === 0 && s !== 0 && clearWay(b, q, half, solid, hulls)) {
          to = q;
          break look;
        }
      }
    }
    p.aim = to ?? point(line, Math.floor(p.at) + 1);
    // (A rammer: at her, while she is beside it and there is water between.)
    if (w.rams && her) {
      const away = far(her, b), off = Math.abs(turnFrom(b.heading, headingOf(her.x - b.x, her.z - b.z)));
      if (away < 6.5 && off < 80 && clearWay(b, her, half, solid, rocks)) p.aim = { x: her.x, z: her.z };
    }
  }
  const off = turnFrom(b.heading, headingOf(p.aim.x - b.x, p.aim.z - b.z)), a = Math.abs(off);
  let steer = -Math.max(-1, Math.min(1, off / 14));
  b.throttle = a > 80 ? 0.45 : a > 45 ? 0.75 : 1;
  p.stuck = Math.abs(b.speed) < 0.5 ? p.stuck + dt : 0;
  // (Each backs off for a time of its own, so two that met bow to bow do not meet again.)
  if (p.stuck > 1.6) [p.back, p.stuck] = [0.8 + (w.look % 5) * 0.35 + (w.pace % 0.1) * 6, 0];
  if (p.back > 0) {
    p.back -= dt;
    b.throttle = -1;
    steer = -steer;
  }
  const s = w.straight ?? 0;
  const top = d.top * w.pace * share * (1 + (a < 14 ? s : -s));
  stepBoat(b, steer, wind, solid, dt, { top, turn: d.turn, hull: [long, beam], hulls: [...rocks, ...boats], momentum: true, engine: boatOf(w.kind)?.engine });
}
