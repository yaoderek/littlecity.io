// (Look 02) The Empire's canvas: every sail of every ship cut as the Hope's is (src/life/lights/sea/meshes.ts
// sailMesh), so each one fills where it is seen. Owner: Look.
//
//   cut      a square sail a little wider at the foot, its foot lifted in the middle, deepest a little below its middle
//            and flat along the yard; a lateen deepest a third of the way aft and flat along its yard
//   light    soft normals, their slope steepened, so the belly reads as light across the cloth from any side (the
//            Free game's ship cloth is one flat tone: its belly never shows)
//   seams    pencil seams between the cloths, on the mesh's own columns: their curve draws the belly
//   mark     the side's mark sewn in as whole cloths (a band, stripes, a cross): it curves with the belly too
//   furled   a soft roll under the yard, lashed with dark gaskets
//
// The drawing (src/life/lights/ships/billow.ts) scales the cloth's depth by how full it is, and swings its foot
// when it luffs. Frames as ../sail.part.ts: a square sail from the middle of its yard, +X along it, hanging −Y and
// bellying +Z; a lateen from where its yard crosses the mast, +Z along the yard forward, bellying to `side`.

import type { Vec3 } from '@/core/mat4';
import { PATTERN, type ColorInput, type MeshBuilder } from '@/gen/mesh';
import { face, unit } from '../../boats/hull';
import { ball } from '../../kit';
import type { SailDef } from '../rig';
import type { Livery } from './livery';

/** How much deeper the Empire's cloth is cut than the rig's `belly` (the drawing eases it down to nothing). */
export const DEEPER = 1.45;
/** The two faces' gap, and the seams' stand off the cloth. */
const GAP = 0.005;

/** Which cloth (i across, j down, of nu × nv) is the side's mark. */
function markOf(mark: number, nu: number, nv: number): (i: number, j: number) => boolean {
  if (mark === 1) return (i, j) => i === Math.floor(nu / 2) || j === Math.floor((nv - 1) / 2);
  if (mark === 2) return (i) => i % 2 === 1;
  if (mark === 3) return (_i, j) => j === nv - 2;
  return () => false;
}

/**
 * Lofts a sheet: `flatAt(u, v)` the cloth laid flat, bellied along `out` by `depth(u, v)`, both faces with soft
 * steepened normals; `colorOf` its cloths; pencil seams down each line of constant u (`seamsAcross` also across).
 */
export function sheet(b: MeshBuilder, nu: number, nv: number, flatAt: (u: number, v: number) => Vec3, out: Vec3, depth: (u: number, v: number) => number, colorOf: (i: number, j: number) => ColorInput, seam: ColorInput, ink: string, sway: (y: number) => number, sewn?: { color: ColorInput; draw: (quad: (pts: readonly (readonly [number, number])[]) => void) => void }): void {
  const at = (u: number, v: number, s: number, lift = 0): Vec3 => {
    const q = flatAt(u, v), d = depth(u, v) + s * (GAP + lift);
    return [q[0] + out[0] * d, q[1] + out[1] * d, q[2] + out[2] * d];
  };
  const normal = (u: number, v: number, s: number): Vec3 => {
    const e = 0.01;
    const du = at(Math.min(1, u + e), v, 0), dd = at(Math.max(0, u - e), v, 0);
    const vu = at(u, Math.min(1, v + e), 0), vd = at(u, Math.max(0, v - e), 0);
    const a: Vec3 = [du[0] - dd[0], du[1] - dd[1], du[2] - dd[2]];
    const c: Vec3 = [vu[0] - vd[0], vu[1] - vd[1], vu[2] - vd[2]];
    let n = unit([a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]], out);
    const along = n[0] * out[0] + n[1] * out[1] + n[2] * out[2];
    if (along < 0) n = [-n[0], -n[1], -n[2]];
    // Steepened: the slope across the cloth doubled, so the belly reads as light.
    const k = Math.abs(along);
    const t: Vec3 = [(n[0] - out[0] * k) * 2, (n[1] - out[1] * k) * 2, (n[2] - out[2] * k) * 2];
    const m = unit([out[0] * k + t[0], out[1] * k + t[1], out[2] * k + t[2]], out);
    return [m[0] * s, m[1] * s, m[2] * s];
  };
  const quad = (pts: readonly (readonly [number, number])[], s: number, lift = 0): void => {
    face(b, pts.map(([u, v]) => at(u, v, s, lift)), pts.map(([u, v]) => normal(u, v, s)));
  };
  b.with({ ink, pattern: PATTERN.none, sway: (_x, y) => sway(y) }, () => {
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        b.setColor(colorOf(i, j));
        const u0 = i / nu, u1 = (i + 1) / nu, v0 = j / nv, v1 = (j + 1) / nv;
        quad([[u0, v0], [u0, v1], [u1, v1], [u1, v0]], 1);
        quad([[u1, v0], [u1, v1], [u0, v1], [u0, v0]], -1);
      }
    }
  });
  b.with({ color: seam, ink: `${ink}-seams`, pattern: PATTERN.none, sway: (_x, y) => sway(y) }, () => {
    const w = 0.5 / (nu * 9);
    for (let c = 1; c < nu; c++) {
      const u = c / nu;
      for (let j = 0; j < nv; j++) {
        const v0 = j / nv, v1 = (j + 1) / nv;
        quad([[u - w, v0], [u - w, v1], [u + w, v1], [u + w, v0]], 1, 0.004);
        quad([[u + w, v0], [u + w, v1], [u - w, v1], [u - w, v0]], -1, 0.004);
      }
    }
  });
  if (sewn) {
    b.with({ color: sewn.color, ink: `${ink}-sewn`, pattern: PATTERN.none, sway: (_x, y) => sway(y) }, () => {
      sewn.draw((pts) => {
        quad(pts, 1, 0.012);
        quad([...pts].reverse(), -1, 0.012);
      });
    });
  }
}

/**
 * (Fighting 27) A harpoon sewn on a square sail, point up: its shaft, its broad barbed head, a turn of rope at its foot.
 * In the cloth's own (u across, v down), each piece short enough to lie on the belly.
 */
function sewnHarpoon(quad: (pts: readonly (readonly [number, number])[]) => void): void {
  const bar = (a: readonly [number, number], c: readonly [number, number], w0: number, w1: number, n: number): void => {
    // (Laid out a little wide of square: a sail is wider than it is deep.)
    const k = 0.72, dx = (c[0] - a[0]) / k, dy = c[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const px = (-dy / len) * k, py = dx / len;
    const at = (t: number, side: number): readonly [number, number] => {
      const w = (w0 + (w1 - w0) * t) * side;
      return [a[0] + (c[0] - a[0]) * t + px * w, a[1] + (c[1] - a[1]) * t + py * w];
    };
    for (let i = 0; i < n; i++) quad([at(i / n, 1), at((i + 1) / n, 1), at((i + 1) / n, -1), at(i / n, -1)]);
  };
  bar([0.5, 0.88], [0.5, 0.34], 0.022, 0.022, 6);
  // The head: a leaf of two halves over the shaft, and the two barbs swept down and out from it.
  bar([0.5, 0.36], [0.5, 0.25], 0.03, 0.085, 2);
  bar([0.5, 0.25], [0.5, 0.08], 0.085, 0.004, 3);
  bar([0.47, 0.27], [0.33, 0.47], 0.032, 0.006, 3);
  bar([0.53, 0.27], [0.67, 0.47], 0.032, 0.006, 3);
  bar([0.42, 0.74], [0.58, 0.7], 0.018, 0.018, 2);
  bar([0.42, 0.8], [0.58, 0.76], 0.018, 0.018, 2);
}

/** A square sail's cloth (+Z its belly), cut as it fills. */
export function squareCloth(b: MeshBuilder, sail: SailDef, liv: Livery): void {
  const nu = 6, nv = 5;
  const { head, foot, drop } = sail;
  const deep = sail.belly * DEEPER;
  const isMark = markOf(liv.mark, nu, nv);
  sheet(
    b, nu, nv,
    (u, v) => {
      const w = head + (foot - head) * v;
      // The foot lifted in the middle (sheeted at its corners); the leeches a little hollow.
      const y = -0.05 - v * drop * (1 - 0.12 * Math.sin(Math.PI * u) * v ** 3);
      return [(u - 0.5) * w * (0.97 + 0.05 * Math.sin(Math.PI * v)), y, 0];
    },
    [0, 0, 1],
    (u, v) => {
      const across = Math.sin(Math.PI * u) ** 0.85 * (1 - 0.25 * v) + 0.25 * v;
      const down = 0.08 + 0.92 * Math.sin(Math.PI * 0.78 * v);
      return 0.02 + deep * across * down;
    },
    (i, j) => (isMark(i, j) ? liv.emblem : liv.cloth),
    liv.seam, 'cloth',
    (y) => 0.1 + 0.3 * Math.min(1, Math.max(0, -y / drop)) ** 2,
    liv.mark === 4 ? { color: liv.emblem, draw: sewnHarpoon } : undefined,
  );
}

/**
 * A lateen's (or spanker's) cloth bellying to `side`: from its yard (`lenF` forward, `lenA` aft of the mast, in its
 * own frame) down to the clew (`clew`, its own frame).
 */
export function lateenCloth(b: MeshBuilder, sail: SailDef, liv: Livery, side: number, lenF: number, lenA: number, clew: Vec3): void {
  const nu = 5, nv = 4;
  const deep = sail.belly * DEEPER;
  const isMark = markOf(liv.mark === 1 ? 0 : liv.mark, nu, nv);
  sheet(
    b, nu, nv,
    (u, v) => {
      const top: Vec3 = [0, 0, lenF + (-lenA - lenF) * u];
      return [0, top[1] + (clew[1] - top[1]) * v - 0.04, top[2] + (clew[2] - top[2]) * v];
    },
    [side, 0, 0],
    (u, v) => {
      // Deepest a third of the way aft, flat along the yard, a little slack at the foot.
      const across = Math.sin(Math.PI * Math.min(1, u * 1.25)) ** 0.8;
      const down = Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.75)) ** 0.7;
      return 0.015 + deep * across * down;
    },
    (i, j) => (isMark(i, j) ? liv.emblem : liv.cloth),
    liv.seam, 'cloth',
    (y) => 0.08 + 0.25 * Math.min(1, Math.max(0, -y / Math.max(0.3, -clew[1]))) ** 2,
  );
}

/** A square sail furled on its yard: a soft roll under it, lashed with gaskets. */
export function squareFurl(b: MeshBuilder, sail: SailDef, liv: Livery): void {
  const half = sail.head / 2 - 0.02;
  b.with({ color: liv.cloth, ink: 'furl', pattern: PATTERN.none }, () => ball(b, 0, -0.065, 0.014, half, 0.06, 0.07, 12, 5));
  b.with({ color: liv.rope, ink: 'gaskets' }, () => {
    const n = Math.max(3, Math.round(sail.head / 0.45));
    for (let i = 0; i < n; i++) {
      const x = -half * 0.85 + (1.7 * half * i) / (n - 1);
      b.boxAt([x, -0.13, 0.014], [0.022, 0.13, 0.15], { skip: ['top'] });
    }
  });
}

/** A lateen furled along its yard. */
export function lateenFurl(b: MeshBuilder, liv: Livery, lenF: number, lenA: number): void {
  b.with({ color: liv.cloth, ink: 'furl', pattern: PATTERN.none }, () => ball(b, 0, -0.055, (lenF - lenA) / 2, 0.055, 0.055, (lenF + lenA) / 2 - 0.1, 5, 10));
  b.with({ color: liv.rope, ink: 'gaskets' }, () => {
    for (let i = 0; i < 4; i++) {
      const z = lenF - 0.25 - ((lenF + lenA - 0.5) * i) / 3;
      b.boxAt([0, -0.11, z], [0.13, 0.12, 0.022], { skip: ['top'] });
    }
  });
}
