// The mountains' ridges (World 17, Derek 2026-12-23: "Sharp mountain ridges instead of stepped domes"). Owner: World. Pure.
//
// Takes the land as ./geography.ts made it (its every coast, river and lake kept to the column) and raises its high
// ranges anew, as a net of ridge lines:
//
//   the crest     along the range's spine, a zigzag from summit to saddle to summit, each summit a point;
//   the spurs     down from each summit to the coast, each toward the headland nearest its way (a valley therefore
//                 heads at each saddle), with short side spurs of their own;
//   the flanks    the ground falls from the nearest ridge line: at once and steeply (a knife edge, one or two columns
//                 wide at the top), easing lower down; much steeper on one side of a range than on the other.
//
// The ground is the highest any ridge line gives it, over a low floor (what the old hills were, pressed nearly flat): so
// two spurs meet in a valley. It never stands high at the water but on a cliffed stretch, and rises gently from a river.
// Kept as it was: the ground round every place and at every lookout's foot (./geography.ts lets her guns reach it), the
// karst towers, the low isles, the sand.

import { CHART_SIZE } from '../chart';
import type { Design, Range } from './chains';

/** A range whose crest is under this keeps its old shape; from RIDGED_FROM + 2 up it is all ridges. */
const RIDGED_FROM = 4.5;
/** The highest a summit stands (levels): half as high again as the old domes, so a range is a wall of peaks from the sea. */
export const RIDGE_TOP = 24;
/** How high a summit stands on a range whose crest the design says is `h`. */
const summitOf = (h: number): number => Math.min(RIDGE_TOP, h + 0.95 * Math.max(0, h - 7));

export interface RidgeInput {
  design: Design;
  /** The land as made before (levels, > 0 is land), row-major on the design: changed in place, no column to or from water. */
  land: Float32Array;
  river: Uint8Array;
  /** A karst tower's columns (not 0). */
  karst: Uint8Array;
  /** Where the design's spines lie once pushed about: a drawn point's place on the design, [x, z] (geography's drift). */
  drift(x: number, z: number): [number, number];
  /** The crest (levels) of the range a column belongs to. */
  crestAt(x: number, z: number): number;
  spineOf(r: Range): { x: Float64Array; z: Float64Array; h: Float64Array; s: Float64Array; w: Float64Array };
  towers: readonly { x: number; z: number }[];
  h2(x: number, z: number, s: number): number;
  noise(x: number, z: number, s: number): number;
}

const sm = (a: number, b: number, t: number): number => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

interface Node {
  x: number;
  z: number;
  h: number;
}

/** How far the ground has fallen `d` columns from a ridge line: on its gentle side, and on its steep one. */
const gentle = (d: number): number => (d < 4 ? 1.75 * d : 7 + 0.55 * (d - 4));
const steep = (d: number): number => (d < 5 ? 3 * d : 15 + 1.3 * (d - 5));
/** The farthest a ridge line of height h reaches. */
const reachOf = (h: number): number => (h <= 7 ? h / 1.75 : 4 + (h - 7) / 0.55);

export function raiseRidges(o: RidgeInput): void {
  const S = CHART_SIZE, N = S * S, { land, h2, noise } = o;
  const net = new Float32Array(N);
  const isLand = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < S && z < S && land[(x | 0) + (z | 0) * S]! > 0;

  /** The ground either side of the ridge line a to b, highest wins. `side`: which side of it (looking a to b) is steep, 0 neither. */
  const line = (a: Node, b: Node, side: number): void => {
    const r = reachOf(Math.max(a.h, b.h));
    const dx = b.x - a.x, dz = b.z - a.z, len2 = dx * dx + dz * dz || 1e-9;
    const x0 = Math.max(0, Math.floor(Math.min(a.x, b.x) - r)), x1 = Math.min(S - 1, Math.ceil(Math.max(a.x, b.x) + r));
    const z0 = Math.max(0, Math.floor(Math.min(a.z, b.z) - r)), z1 = Math.min(S - 1, Math.ceil(Math.max(a.z, b.z) + r));
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        const k = x + z * S;
        if (land[k]! <= 0) continue;
        const px = x - a.x, pz = z - a.z;
        const t = Math.min(1, Math.max(0, (px * dx + pz * dz) / len2));
        const h = a.h + (b.h - a.h) * t;
        if (h <= net[k]!) continue;
        const ex = px - dx * t, ez = pz - dz * t, d = Math.sqrt(ex * ex + ez * ez);
        const e = h - (side && (px * dz - pz * dx) * side > 0 ? steep(d) : gentle(d));
        if (e > net[k]!) net[k] = e;
      }
    }
  };

  /** How far it is over land from (x, z) along (ux, uz), at most `most` columns. */
  const overLand = (x: number, z: number, ux: number, uz: number, most: number): number => {
    let d = 2;
    while (d < most && isLand(x + ux * d, z + uz * d)) d += 2;
    return d;
  };

  /**
   * A spur down from `from` toward (ux, uz) or a little either side, whichever way the land runs farthest (a headland):
   * to the shore, `most` columns at most, bending a little at each knee, with side spurs (`deep`).
   */
  const spur = (from: Node, ux: number, uz: number, most: number, seed: number, deep: number): void => {
    let best = 0, bx = ux, bz = uz;
    for (const turn of [0, -0.25, 0.25, -0.5, 0.5]) {
      const c = Math.cos(turn), s = Math.sin(turn), vx = ux * c - uz * s, vz = ux * s + uz * c;
      const l = overLand(from.x, from.z, vx, vz, most) * (1 - 0.18 * Math.abs(turn));
      if (l > best) {
        best = l;
        bx = vx;
        bz = vz;
      }
    }
    const len = best;
    if (len < 5) return;
    const n = Math.max(2, Math.round(len / 6));
    const bow = (h2(seed, 0, 407) - 0.5) * len * 0.4;
    let a = from;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const off = i === n ? 0 : (h2(seed, i, 402) - 0.5) * 5 + bow * Math.sin(t * Math.PI);
      // Down to a low headland, a shoulder here and there.
      const h = from.h + (1.6 - from.h) * t ** 0.68 + (i === n ? 0 : (h2(seed, i, 403) - 0.4) * 1.8);
      const b: Node = { x: from.x + bx * len * t - bz * off, z: from.z + bz * len * t + bx * off, h: Math.min(a.h - 0.3, h) };
      line(a, b, 0);
      if (deep > 0 && i < n && b.h > 5.5 && h2(seed, i, 408) < 0.25) {
        const side = h2(seed, i, 404) < 0.5 ? 1 : -1;
        for (const s of [side]) {
          const c = Math.cos(0.95), q = Math.sin(0.95) * s;
          spur({ ...b, h: b.h * 0.94 }, bx * c - bz * q, bx * q + bz * c, 7 + 7 * h2(seed, i + s, 406), seed * 7 + i * 3 + s, deep - 1);
        }
      }
      a = b;
    }
  };

  /** Where a point of the design is drawn (the drift undone). */
  const drawn = (x: number, z: number): [number, number] => {
    let px = x, pz = z;
    for (let i = 0; i < 5; i++) {
      const [qx, qz] = o.drift(px, pz);
      px += x - qx;
      pz += z - qz;
    }
    return [px, pz];
  };

  const crests: Node[] = [];
  o.design.ranges.forEach((r, ri) => {
    if (r.ground === 'sand' || r.ring || Math.max(...r.pts.map((p) => p[2])) <= RIDGED_FROM + 0.5) return;
    const sp = o.spineOf(r), last = sp.s.length - 1, total = sp.s[last]!;
    /** The spine `s` columns along: where it is drawn, its crest, its half-width. */
    const at = (s: number): { x: number; z: number; h: number; w: number } => {
      let i = 0;
      while (i < last - 1 && sp.s[i + 1]! < s) i++;
      const t = Math.min(1, Math.max(0, (s - sp.s[i]!) / (sp.s[i + 1]! - sp.s[i]! || 1)));
      const mix = (f: Float64Array): number => f[i]! + (f[i + 1]! - f[i]!) * t;
      const [x, z] = drawn(mix(sp.x), mix(sp.z));
      return { x, z, h: mix(sp.h), w: mix(sp.w) };
    };
    // Which side of the range is its steep one, all along it.
    const side = h2(ri, 1, 411) < 0.5 ? 1 : -1;
    const nodes: (Node & { w: number; summit: boolean })[] = [];
    let s = 2 + 5 * h2(ri, 2, 411);
    for (let i = 0; s < total; i++) {
      const summit = i % 2 === 0, p = at(s), q = at(Math.min(total, s + 3)), b = at(Math.max(0, s - 3));
      const dx = q.x - b.x, dz = q.z - b.z, len = Math.hypot(dx, dz) || 1;
      // The zigzag: summits stand out to one side and the other of the line.
      const off = (h2(ri, i, 412) - 0.5) * 2 * Math.min(4, p.w * 0.16);
      const top = summitOf(p.h) * (summit ? 0.74 + 0.26 * h2(ri, i, 413) : 0.56 + 0.2 * h2(ri, i, 414));
      nodes.push({ x: p.x - (dz / len) * off, z: p.z + (dx / len) * off, h: top, w: p.w, summit });
      s += (6 + 12 * h2(ri, i, 415)) * (p.w < 16 ? 0.8 : 1);
    }
    // Between them the crest is never a ruled line: a tooth or a notch, a step out of line, where the way is long.
    for (let i = 0; i + 1 < nodes.length; i++) {
      const a = nodes[i]!, b = nodes[i + 1]!, dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1, n = Math.max(1, Math.round(len / 5.5));
      let from: Node = a;
      for (let j = 1; j <= n; j++) {
        const t = j / n, off = j < n ? (h2(ri * 64 + i, j, 418) - 0.5) * 4.5 : 0;
        const to = { x: a.x + dx * t - (dz / len) * off, z: a.z + dz * t + (dx / len) * off, h: a.h + (b.h - a.h) * t + (j < n ? (h2(ri * 64 + i, j, 419) - 0.5) * 2.6 : 0) };
        line(from, to, side);
        from = to;
      }
    }
    nodes.forEach((a, i) => {
      if (!isLand(a.x, a.z)) return;
      if (a.h > 6) crests.push(a);
      if (!a.summit || a.h < 4) return;
      const b = nodes[Math.max(0, i - 1)]!, c = nodes[Math.min(nodes.length - 1, i + 1)]!;
      const dx = c.x - b.x, dz = c.z - b.z, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len;
      // (px * dz - pz * dx) * side > 0 is the steep side: toward (uz, -ux) * side.
      const lean = (h2(ri, i, 416) - 0.5) * 0.9;
      spur(a, -uz * side + ux * lean, ux * side + uz * lean, a.w * 1.5 + 8, ri * 101 + i, 1);
      if (h2(ri, i, 417) < 0.3) spur({ ...a, h: a.h * 0.75 }, uz * side + ux * lean, -ux * side + uz * lean, a.w * 0.9 + 4, ri * 101 + i + 50, 0);
    });
  });
  // The named summits: each a point of its own on the nearest crest.
  o.design.peaks.forEach((p, i) => {
    if (p.karst || !crests.length) return;
    let near = crests[0]!;
    for (const c of crests) if (Math.hypot(c.x - p.x, c.z - p.z) < Math.hypot(near.x - p.x, near.z - p.z)) near = c;
    const top: Node = { x: p.x, z: p.z, h: Math.min(RIDGE_TOP, Math.max(14, near.h + 3)) };
    line(top, near, 0);
    const a = h2(i, 0, 421) * 6.28;
    for (let k = 0; k < 2; k++) spur(top, Math.cos(a + k * 3), Math.sin(a + k * 3), 26, 9000 + i * 11 + k, 1);
  });

  // How far each column lies from the water (columns, nearly round), and from a river, near one.
  const D = new Float32Array(N);
  for (let k = 0; k < N; k++) D[k] = land[k]! > 0 ? 99 : 0;
  for (let k = S; k < N; k++) if (D[k]) D[k] = Math.min(D[k]!, D[k - 1]! + 1, D[k - S]! + 1, D[k - S - 1]! + 1.41, D[k - S + 1]! + 1.41);
  for (let k = N - S - 1; k >= 0; k--) if (D[k]) D[k] = Math.min(D[k]!, D[k + 1]! + 1, D[k + S]! + 1, D[k + S + 1]! + 1.41, D[k + S - 1]! + 1.41);
  const byRiver = new Uint8Array(N);
  let ring: number[] = [];
  for (let k = o.river.indexOf(1); k >= 0; k = o.river.indexOf(1, k + 1)) ring.push(k);
  for (let n = 1; n <= 12; n++) {
    const next: number[] = [];
    for (const k of ring) for (const d of [-1, 1, -S, S]) if (land[k + d]! > 0 && !byRiver[k + d]) {
      byRiver[k + d] = n;
      next.push(k + d);
    }
    ring = next;
  }
  const kept = [
    ...o.towers.map((t) => ({ x: t.x, z: t.z, from: 6, to: 18 })),
    ...o.design.anchors.map((a) => ({ x: a.x, z: a.z, from: a.r + 8, to: a.r + 26 })),
  ];
  // How much of each column near a place or a lookout stays as it was (0 to 1).
  const stay = new Float32Array(N);
  for (const p of kept) {
    for (let z = Math.max(0, p.z - p.to); z <= Math.min(S - 1, p.z + p.to); z++) for (let x = Math.max(0, p.x - p.to); x <= Math.min(S - 1, p.x + p.to); x++) {
      const k = x + z * S, dx = x - p.x, dz = z - p.z;
      if (land[k]! > 0) stay[k] = Math.max(stay[k]!, 1 - sm(p.from, p.to, Math.sqrt(dx * dx + dz * dz)));
    }
  }
  for (const p of o.design.passes) {
    for (let z = p.z - 12; z <= p.z + 12; z++) for (let x = p.x - 12; x <= p.x + 12; x++) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < 12) net[x + z * S]! *= 1 - 0.4 * (1 - (d / 12) ** 2) ** 2;
    }
  }
  const high: number[] = [];
  for (let z = 0; z < S; z++) {
    for (let x = 0; x < S; x++) {
      const k = x + z * S, was = land[k]!;
      if (was <= 0 || o.karst[k]) continue;
      const much = sm(RIDGED_FROM, RIDGED_FROM + 2, o.crestAt(x, z));
      if (much <= 0 && net[k]! <= was) continue;
      let ridge = net[k]!;
      // Cliffs on some stretches of the shore, a slope up from the beach on others.
      if (D[k]! < 12) ridge = Math.min(ridge, 0.6 + D[k]! * (1.35 + 0.9 * noise(x / 31, z / 31, 431)));
      const r = byRiver[k]!;
      if (r) ridge = Math.min(ridge, 0.9 + r * 0.8);
      const floor = was <= 2 ? was : 2 + (was - 2) * 0.05;
      let e = was + (Math.max(floor, ridge) - was) * much;
      const v = stay[k]!;
      if (v) e += (was - e) * v;
      land[k] = Math.max(0.05, e);
      if (e > 4 && !v) high.push(k);
    }
  }
  // No column stands alone over all four beside it (a ridge line running slantwise left a row of them, like battlements): it
  // is lowered to the highest of them, so a crest is one edge. A summit, over all eight round it, keeps its point.
  const level = (k: number): number => Math.ceil(land[k]!);
  const lone = high.filter((k) => {
    const y = level(k);
    return Math.max(level(k - 1), level(k + 1), level(k - S), level(k + S)) < y && Math.max(level(k - S - 1), level(k - S + 1), level(k + S - 1), level(k + S + 1)) >= y;
  });
  const to = lone.map((k) => Math.max(land[k - 1]!, land[k + 1]!, land[k - S]!, land[k + S]!));
  lone.forEach((k, i) => (land[k] = to[i]!));
}
