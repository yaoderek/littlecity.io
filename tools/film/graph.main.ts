// The opening film's movement in numbers, a hundred and twenty times a second (graph.mjs).
import { lensOf, type Eye, type V3 } from '../../src/life/lights/films/ink/maths';
import { back, overAt, profile, wallAt } from '../../src/life/lights/films/ink/water';
import { boatM, ofBoat, type BoatPose } from '../../src/life/lights/opening/trailer/crew';
import { FILM } from '../../src/life/lights/opening/trailer/beats';
import { Way } from '../../src/life/lights/opening/trailer/eye';
import { laid, other, run as landing } from '../../src/life/lights/opening/trailer/landing';
import { AT, limbs, tide, wall } from '../../src/life/lights/opening/trailer/way';
import { BEACH } from './beach';

const ASPECT = 16 / 9, way = new Way(0, BEACH, laid(BEACH, other(BEACH)));
const page = (e: Eye, p: V3): [number, number] => {
  const m = lensOf(e, ASPECT).vp, w = m[3]! * p[0] + m[7]! * p[1] + m[11]! * p[2] + m[15]!;
  return [(m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]!) / w, (m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]!) / w];
};
export function sampled(rate = 120): { at: typeof AT; film: typeof FILM; rows: Record<string, number | null>[] } {
  const rows: Record<string, number | null>[] = [];
  for (let i = 0; i <= FILM.sand * rate; i++) {
    const t = i / rate, run = t >= AT.falls ? landing(t, way.shore, way.laid) : null, e = way.eye(t, ASPECT), b: BoatPose = way.her(t), d = [e.at[0] - e.eye[0], e.at[1] - e.eye[1], e.at[2] - e.eye[2]] as const, m = boatM(b);
    const [x, y] = page(e, ofBoat(m, [0, 0.4, 0])), far = Math.hypot(b.at[0] - e.eye[0], b.at[1] - e.eye[1], b.at[2] - e.eye[2]);
    const row: Record<string, number | null> = { t, ex: e.eye[0], ey: e.eye[1], ez: e.eye[2], yaw: (Math.atan2(d[0], -d[2]) * 180) / Math.PI, pitch: (Math.asin(d[1] / Math.hypot(...d)) * 180) / Math.PI, fov: e.fov, roll: e.roll ?? 0, bx: b.at[0], by: b.at[1], bz: b.at[2], byaw: b.yaw, bpitch: b.pitch ?? 0, broll: b.roll ?? 0, px: x, py: y, size: 3.4 / (far * 2 * Math.tan((e.fov * Math.PI) / 360)) };
    const w = wall(t), g = tide(t);
    row.wall = w ? Math.max(...[0.6, 0.7, 0.8, 0.9, 1].map((v) => wallAt(w, profile(w.curl), 0, v)[1])) : null;
    row.tide = g ? Math.max(...[0, 0.3, 0.6].map((v) => wallAt(g, back(g.curl), 0, v, true)[1])) : null;
    // (How much of the line from the eye to her goes through the great wave: she is hidden where any does.)
    if (g && t > AT.top - 1.2 && t < AT.falls) row.hid = Array.from({ length: 24 }, (_, j) => { const k = (j + 0.5) / 26; return [0, 1, 2].map((q) => e.eye[q]! + (b.at[q]! + (q === 1 ? 1 : 0) - e.eye[q]!) * k); }).filter((p) => {
      if (overAt(g, p[0]!, p[2]!) < p[1]!) return false;
      for (let v = 0, was = wallAt(g, profile(g.curl), (p[0]! - g.at[0]) / g.long, 0); v < 1; v += 0.03) { const q = wallAt(g, profile(g.curl), (p[0]! - g.at[0]) / g.long, v); if (was[1] <= p[1]! && q[1] >= p[1]!) return p[2]! < q[2]; was = q; }
      return true;
    }).length;
    row.surge = run?.surge?.high ?? null;
    if (t < AT.lands + 0.4) for (const a of limbs(t, b)) { const n = a.spine.length - 4; row[`tip${a.ink}x`] = a.spine[n]!; row[`tip${a.ink}y`] = a.spine[n + 1]!; row[`tip${a.ink}z`] = a.spine[n + 2]!; }
    rows.push(row);
  }
  return { at: AT, film: FILM, rows };
}
