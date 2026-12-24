// The living ship (Fighting 31): grown, not built, from a seed of the World Tree. Her side is bark, roots run back from her
// curling stem along it, moss lies on her deck; her mainmast is a tree with a round leafy crown and pink blossom, and her sails
// are great leaves. Two guns a side look out between the roots.

import type { Vec3 } from '@/core/mat4';
import { PATTERN, type MeshBuilder } from '@/gen/mesh';
import { lump, tube } from '@/parts/ground/kit';
import { PALETTE, RAMPS } from '@/style/palette';
import type { Livery } from '../../empire/livery';
import { drawShipHull, shipShape, sidePanel, smooth, type ShipHull, type ShipHullSpec } from '../../hull';
import { lantern, line, prism, shrouds } from '../../kit';
import { onMast, type Mast, type ShipRig } from '../../rig';
import { giftMast, type GiftDrawing } from '../define';

const BARK = '#94704f', BARK_DARK = '#6e523c', ROOT = '#ab8560', MOSS = '#8fb35c', LEAF = '#6fa24d', LEAF_LIGHT = '#8bbb5c', LEAF_DARK = '#558a45', BLOSSOM = '#f3a9c0';

const spec: ShipHullSpec = {
  length: 5.5, beam: 1.86, draft: 0.38, widest: 0.48, widestY: 0.32, transom: 0.46, bowPoint: 0.84, stemRake: 0.5, transomRake: 0.36,
  round: 0.3, vee: 0.7, tumble: 0.13,
  rail: (t) => 0.7 + 0.42 * smooth((0.24 - t) / 0.2) + 0.36 * smooth((t - 0.72) / 0.28),
  decks: [{ t0: 0, t1: 0.2, y: 0.92 }, { t0: 0.2, t1: 0.82, y: 0.54 }, { t0: 0.82, t1: 1, y: 0.78 }],
  skin: 0.08,
  stations: [0, 0.04, 0.09, 0.15, 0.2, 0.25, 0.31, 0.38, 0.46, 0.54, 0.62, 0.7, 0.76, 0.82, 0.87, 0.91, 0.95, 0.98, 1],
};
/** The crown's middle over her mast's head, and how wide it is: buds and falling petals start here. */
export const CROWN = { up: 0.05, r: 0.95 } as const;

function rig(): ShipRig {
  const hull = shipShape(spec);
  const main = giftMast(hull, 0.46, 3.75, 0.16, null, 0.03), fore = giftMast(hull, 0.76, 3.3, 0.08, null, 0.02), sternZ = hull.z(0, spec.rail(0));
  return {
    kind: 'greenship', spec, hull,
    stern: hull.z(0, 0) - 0.05,
    bow: hull.z(1, 0.6) + 0.28,
    halfBeam: spec.beam / 2,
    masts: [main, fore],
    sails: [
      { kind: 'square', mast: 0, at: onMast(main, 2.75), head: 1.95, foot: 1.7, drop: 1.55, belly: 0.42, order: 1 },
      { kind: 'square', mast: 1, at: onMast(fore, 3.0), head: 1.45, foot: 1.35, drop: 1.6, belly: 0.36, order: 0 },
    ],
    pennant: null,
    ensign: { at: [0, spec.rail(0) + 0.55, sternZ - 0.1], length: 0.55 },
    gangway: [hull.outer(0.6, spec.rail(0.6)), spec.rail(0.6), hull.z(0.6, 0.54)],
    lanterns: [[0.42, spec.rail(0) + 0.24, sternZ + 0.1], [-0.42, spec.rail(0) + 0.24, sternZ + 0.1]],
    oars: null,
    crew: [[0.4, 0.54, hull.z(0.64, 0.54)], [-0.4, 0.54, hull.z(0.34, 0.54)], [0, 0.92, hull.z(0.1, 0.92)]],
  };
}

/** A trunk for a mast: thick at the foot with roots spread on her deck, tapering, a little crooked. */
function trunk(b: MeshBuilder, m: Mast, ink: string, bend: number): void {
  const n = 7, pts: Vec3[] = [], rs: number[] = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n, p = onMast(m, m.foot + (m.head - m.foot) * k);
    pts.push([Math.sin(k * 6) * bend, p[1], p[2] + Math.sin(k * 5 + 1) * bend]);
    rs.push(m.r0 * (1.05 - 0.6 * k) + 0.06 * Math.max(0, 1 - k * 6));
  }
  b.with({ color: BARK_DARK, pattern: PATTERN.bark, ink }, () => {
    tube(b, pts, rs, { seg: 9, capEnd: true });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.4, r = m.r0;
      const q = (d: number, y: number): Vec3 => [Math.cos(a) * d, m.foot + y, m.z + Math.sin(a) * d];
      tube(b, [q(r * 0.5, r * 1.7), q(r * 1.5, r * 0.5), q(r * 2.7, 0.01)], [r * 0.42, r * 0.34, r * 0.1], { seg: 6 });
    }
  });
}

/** A round crown of leaves about a point, in the town's trees' manner: a few big lumps, lighter above, blossom on it. */
function crown(b: MeshBuilder, at: Vec3, r: number, ink: string): void {
  const sway = (_x: number, y: number): number => 0.1 * Math.max(0, y - at[1] + r) / r;
  const balls: [number, number, number, number, string][] = [
    [0, 0.1, 0, 0.74, LEAF], [0.52, -0.08, 0.16, 0.5, LEAF_DARK], [-0.5, -0.05, 0.2, 0.52, LEAF], [0.1, -0.06, -0.56, 0.5, LEAF_DARK],
    [-0.12, -0.02, 0.58, 0.48, LEAF_LIGHT], [0.24, 0.46, -0.08, 0.46, LEAF_LIGHT], [-0.3, 0.4, -0.2, 0.42, LEAF],
  ];
  balls.forEach(([x, y, z, q, c], i) => b.with({ color: c, pattern: PATTERN.leaves, ink: `${ink}${i % 3}`, sway }, () => lump(b, at[0] + x * r, at[1] + y * r, at[2] + z * r, q * r, q * r * 0.86, q * r, { seg: 12, rings: 7, twist: i * 0.4 })));
  b.with({ color: BLOSSOM, pattern: PATTERN.none, ink: `${ink}-blossom`, sway }, () => {
    for (let i = 0; i < 15; i++) {
      // (Each on the outside of one of the lumps, on its upper half: seen from above and from the side.)
      const [x, y, z, q] = balls[i % balls.length]!;
      const a = i * 2.39996, up = 0.35 + 0.5 * ((i * 0.618) % 1), s = Math.sqrt(1 - up * up);
      lump(b, at[0] + (x + Math.cos(a) * s * q) * r, at[1] + (y + up * q * 0.86) * r, at[2] + (z + Math.sin(a) * s * q) * r, 0.085 * r, 0.075 * r, 0.085 * r, { seg: 7, rings: 4 });
    }
  });
}

/** Roots run back along her side from the stem, one over another, tapering into the bark. */
function roots(b: MeshBuilder, hull: ShipHull): void {
  b.with({ color: ROOT, pattern: PATTERN.none, ink: 'roots' }, () => {
    for (const s of [1, -1]) {
      ([[0.62, 0.98, 0.18, 0.07, 0], [0.34, 0.97, 0.3, 0.06, 1.4], [0.12, 0.95, 0.44, 0.05, 2.6]] as const).forEach(([y, from, to, r, wave]) => {
        const pts: Vec3[] = [], rs: number[] = [];
        for (let i = 0; i <= 12; i++) {
          const k = i / 12, t = from + (to - from) * k, yy = Math.min(hull.rail(t) - 0.07, y + (hull.rail(t) - 0.7) * 0.7 * (y > 0.3 ? 1 : 0.4) + 0.055 * Math.sin(k * 9 + wave));
          pts.push([s * (hull.outer(t, yy) + 0.012), yy, hull.z(t, yy)]);
          rs.push(r * (1 - 0.8 * k));
        }
        tube(b, pts, rs, { seg: 6 });
      });
    }
  });
  // Her stem: the greatest root, up and over in a fern's curl.
  b.with({ color: ROOT, pattern: PATTERN.none, ink: 'stem' }, () => {
    const z = (y: number): number => hull.z(1, y), t = hull.rail(1);
    const pts: Vec3[] = [[0, -0.05, z(-0.05) - 0.04], [0, 0.5, z(0.5)], [0, t, z(t) + 0.02], [0, t + 0.36, z(t) + 0.14], [0, t + 0.64, z(t) + 0.1], [0, t + 0.76, z(t) - 0.08], [0, t + 0.66, z(t) - 0.24], [0, t + 0.5, z(t) - 0.22], [0, t + 0.46, z(t) - 0.1]];
    tube(b, pts, [0.06, 0.1, 0.11, 0.1, 0.09, 0.08, 0.07, 0.06, 0.05], { seg: 8, capEnd: true });
  });
}

function draw(b: MeshBuilder, r: ShipRig, liv: Livery): void {
  const hull = drawShipHull(b, r.spec, liv, { boot: 0.06, wale: [0.44, 0.5], waleOut: 0.02 });
  b.with({ color: PALETTE.ink, pattern: PATTERN.none, ink: 'ports' }, () => { for (const t of [0.4, 0.58]) for (const s of [1, -1]) sidePanel(b, hull, t, 0.27, 0.17, 0.14, s, 0.02); });
  roots(b, hull);
  b.with({ color: BARK_DARK, ink: 'rudder' }, () => {
    const zs = (y: number): number => hull.z(0, y);
    prism(b, [[zs(-0.3) - 0.22, -0.3], [zs(-0.3), -0.3], [zs(0.9), 0.9], [zs(0.9) - 0.08, 0.9], [zs(0.15) - 0.24, 0.15]], () => 0.04);
  });
  // Leaves grown thick along her rail, with a few flowers.
  const hedge = (t: number, s: number, q: number, c: string, i: number): void => {
    const y = hull.rail(t);
    b.with({ color: c, pattern: PATTERN.leaves, ink: `hedge${i % 2}` }, () => lump(b, s * (hull.outer(t, y) - 0.03), y + q * 0.35, hull.z(t, y), q * 0.8, q * 0.75, q * 1.25, { seg: 9, rings: 5, twist: i }));
  };
  [0.03, 0.1, 0.17, 0.27, 0.35, 0.47, 0.53, 0.66, 0.74, 0.82, 0.9].forEach((t, i) => { for (const s of [1, -1]) hedge(t, s, 0.13 + 0.05 * ((i * 5 + (s > 0 ? 0 : 2)) % 3) * 0.6, [LEAF, LEAF_LIGHT, LEAF_DARK][(i + (s > 0 ? 0 : 1)) % 3]!, i); });
  b.with({ color: BLOSSOM, pattern: PATTERN.none, ink: 'rail-flowers' }, () => { for (const [t, s] of [[0.1, 1], [0.35, -1], [0.53, 1], [0.74, -1], [0.82, 1], [0.17, -1]] as const) lump(b, s * (hull.outer(t, hull.rail(t)) + 0.04), hull.rail(t) + 0.12, hull.z(t, hull.rail(t)), 0.06, 0.055, 0.06, { seg: 7, rings: 4 }); });
  const [main, fore] = r.masts as [Mast, Mast];
  trunk(b, main, 'mast0', 0.035);
  trunk(b, fore, 'mast1', 0.02);
  crown(b, [0, main.head + CROWN.up, onMast(main, main.head)[2]], CROWN.r, 'crown');
  crown(b, [0, fore.head + 0.06, onMast(fore, fore.head)[2]], 0.36, 'foretop');
  b.with({ color: LEAF_DARK, ink: 'rigging' }, () => {
    for (const m of r.masts) shrouds(b, onMast(m, m.head - 0.9), (dz) => {
      const t = hull.t(m.z + dz - 0.12), y = hull.rail(t);
      return [hull.outer(t, y), y, hull.z(t, y)];
    }, 2, 0.22, 0.026);
    line(b, onMast(fore, fore.head - 0.3), [0, hull.rail(1) + 0.4, hull.z(1, hull.rail(1)) + 0.1], 0.026);
  });
  r.lanterns.forEach(([x, y, z], i) => lantern(b, x, y, z, 0.085, `lantern${i}`));
}

export const greenship: GiftDrawing = {
  rig,
  livery: (her) => ({ ...her, bottom: BARK_DARK, boot: BARK_DARK, hull: BARK, upper: BARK, wale: BARK_DARK, rail: ROOT, deck: MOSS, bulkhead: BARK_DARK, spar: RAMPS.wood[7]!, rope: LEAF_DARK, cloth: '#9cc765', emblem: '#7fb050', seam: '#5e8f41', mark: 2, strake: null, band: null }),
  draw,
  past: { stern: 0.2, bow: 0, beam: 0.08 },
  lastUp: ['crown0', 'crown1', 'crown2', 'crown-blossom', 'foretop0', 'foretop1', 'foretop2', 'foretop-blossom'],
};
