// The sea serpent's drawings (Fighting 24), in the game's own manner: smooth turned shapes in flat warm colours, one ink
// line round the whole of it, colour doing the rest.
//
//   a length     one joint's length of its body (./serpent.show.ts lays 72 of them along it, all in one ink group, so no
//                seam shows): a jade back with rows of rounded scales, a paler flank, a cream belly in plates, and on its
//                back one leaf of its crest, swept back over the next (coral, pale at its edge).
//   its tail     a broad coral leaf at its end.
//   its head     long and rounded, a heavy brow over big gold eyes, wide nostrils, two swept horns, a whisker from each
//                side of its snout. Its lower jaw (with its tongue), its eyes, their lids and the two frills behind its cheeks
//                are their own, so it can gape, look at her, narrow its eyes, and spread its frills when it means it.
//   the water    a collar of foam where it goes in or comes out; a soft dark wash where it lies under; the warm wash and
//                the chevrons of a sign (its strokes are the kraken's: the foe's red over a pale line).
//
// All face +Z, their size in columns for a serpent of size 1.

import type { Vec3 } from '@/core/mat4';
import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { fin, loft, lying, type Rgb, type Slice } from '@/life/lights/sea/life/sealife.meshes';
import { lump, mixColor, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';

export const HUE = {
  back: '#2f8f86',
  skin: '#4fae9c',
  flank: '#86cdb0',
  belly: '#fdf0cf',
  plate: '#efd9a6',
  crest: '#e8715a',
  crestEdge: '#ffc596',
  horn: '#f8e6bf',
  maw: '#a8434a',
  tongue: '#f08c86',
  gold: '#ffd257',
  /** Its sign on the water: warm, over the sea's blue. */
  glow: '#ffd67a',
  shade: '#2c5f78',
} as const;

const TAU = Math.PI * 2;
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const NONE = airborne(PATTERN.none);

/** Its skin at `v` (1 along its back, 0 its flank, −1 its belly). */
const skin = (v: number): Rgb => {
  const up = mixColor(HUE.flank, HUE.skin, smooth(-0.15, 0.35, v));
  return mixColor(mixColor(up, HUE.back, smooth(0.35, 0.95, v)), HUE.belly, smooth(-0.3, -0.42, v));
};

/** Its crest's leaf: how high over its back, by how far along it (0 its head, 1 its tail's end): tall at the neck, low amidships, up again. */
export function crestAt(u: number): number {
  return 0.5 + 0.75 * smooth(0.24, 0.02, u) + 0.55 * smooth(0.62, 0.92, u);
}
/** A length's looks are few: its taper and its crest in steps. */
export const steps = (taper: number, crest: number): readonly [number, number] => [Math.max(0.7, Math.round(taper * 50) / 50), Math.round(crest * 10) / 10];

/**
 * One length of its body: along Z from 0 (toward its tail) to 1 (toward its head), radius 1 at its head end and `taper`
 * at its tail end; scaled by its frame (x, y: its radius there; z: its length). `odd`: its scales a half step round.
 */
export function lengthMesh(taper: number, crest: number, odd: number): MeshData {
  return cached(`serpent-length-${taper}-${crest}-${odd}`, () => {
    const b = new MeshBuilder({ ink: 'serpent' });
    b.setPattern(NONE).setInk('body');
    const sides = 18, LAP = 0.32;
    const rad = (z: number): number => taper + (1 - taper) * z;
    const at = (a: number, z: number, lift = 1): Vec3 => [Math.sin(a) * rad(z) * lift, Math.cos(a) * rad(z) * lift, z];
    const n = (a: number): Vec3 => [Math.sin(a), Math.cos(a), 0];
    const zs = [-LAP, 0.1, 0.24, 1 + LAP];
    for (let k = 0; k + 1 < zs.length; k++) for (let j = 0; j < sides; j++) {
      const a0 = (j / sides) * TAU, a1 = ((j + 1) / sides) * TAU;
      // (Its belly in plates: a darker lip to each.)
      const lip = k === 1;
      const c = (a: number): Rgb => (lip && Math.cos(a) < -0.45 ? mixColor(HUE.plate, HUE.belly, 0.1) : skin(Math.cos(a)));
      b.quad(at(a0, zs[k]!), at(a0, zs[k + 1]!), at(a1, zs[k + 1]!), at(a1, zs[k]!), { normals: [n(a0), n(a0), n(a1), n(a1)], colors: [c(a0), c(a0), c(a1), c(a1)] });
    }
    // Its scales: rounded, two rows a length, each row half a step round from the last; a deeper rim, a lighter face.
    const across = 9, span = 2.02;
    for (let row = 0; row < 2; row++) {
      const z0 = row * 0.5 + 0.02, half = ((row + odd) % 2) * 0.5;
      for (let i = 0; i < across; i++) {
        const a = ((i + half) / (across - 0.5) - 0.5) * 2 * span;
        if (Math.abs(a) > span) continue;
        const v = Math.cos(a), w = (span / across) * 0.98;
        const deep = mixColor(skin(v), HUE.back, 0.42), face = mixColor(skin(v), HUE.flank, 0.24);
        for (const [grow, lift, back, col] of [[1, 1.012, 0, deep], [0.74, 1.024, 0.1, face]] as const) {
          const ring: Vec3[] = [];
          for (let q = 0; q <= 6; q++) {
            const t = (q / 6) * Math.PI;
            ring.push(at(a + Math.cos(t) * w * grow, z0 + 0.52 - Math.sin(t) * 0.52 * grow + back * 0.4, lift));
          }
          const mid = at(a, z0 + 0.52, lift), nn = n(a);
          for (let q = 0; q < 6; q++) b.tri(mid, ring[q]!, ring[q + 1]!, { normals: [nn, n(a + Math.cos((q / 6) * Math.PI) * w), n(a + Math.cos(((q + 1) / 6) * Math.PI) * w)], colors: [col, col, col] });
        }
      }
    }
    // Its crest: one leaf, rooted along its back and swept toward its tail.
    if (crest > 0) {
      b.setInk('crest');
      const root = 0.9, top = 1 + crest;
      const front: Vec3[] = [], rear: Vec3[] = [];
      const m = 6;
      for (let q = 0; q <= m; q++) {
        const t = q / m;
        const y = root + (top - root) * t;
        front.push([0, y, 1.12 - 1.5 * t ** 1.7 - 0.1 * t]);
        rear.push([0, y, 0.02 - 0.5 * Math.sin(t * Math.PI * 0.5) ** 0.8 + 0.02 * t]);
      }
      const col = (t: number): Rgb => mixColor(HUE.crest, HUE.crestEdge, smooth(0.45, 1, t));
      for (let q = 0; q < m; q++) {
        const c0 = col(q / m), c1 = col((q + 1) / m);
        for (const s of [1, -1]) {
          const nn: Vec3 = [s, 0.25, 0], o = 0.03 * s;
          const p = (v: Vec3): Vec3 => [o * (1 - (v[1] - root) / (top - root)), v[1], v[2]];
          const [f0, f1, r0, r1] = [p(front[q]!), p(front[q + 1]!), p(rear[q]!), p(rear[q + 1]!)];
          if (s > 0) b.quad(f0, r0, r1, f1, { normals: [nn, nn, nn, nn], colors: [c0, c0, c1, c1] });
          else b.quad(f1, r1, r0, f0, { normals: [nn, nn, nn, nn], colors: [c1, c1, c0, c0] });
        }
      }
    }
    return b.build();
  });
}

/** Its tail's leaf, its root at the origin, reaching back along −Z: broad and flat, seen from over it, with a low ridge. */
export function tailMesh(): MeshData {
  return cached('serpent-tail', () => {
    const b = new MeshBuilder({ ink: 'serpent' });
    b.setPattern(NONE).setInk('crest');
    const half: [number, number][] = [[0.05, 0.25], [0.12, 0], [0.34, -0.28], [0.56, -0.7], [0.6, -1.05], [0.44, -1.42], [0.3, -1.6], [0.12, -1.85], [0, -2.1]];
    const pts: Vec3[] = [...half.map(([x, z]): Vec3 => [x, 0, z]), ...half.slice(0, -1).reverse().map(([x, z]): Vec3 => [-x, 0, z])];
    fin(b, pts, HUE.crest, mixColor(HUE.crest, HUE.crestEdge, 0.35));
    // Paler at its edge, its ribs a shade deeper.
    for (const s of [1, -1]) for (const y of [0.012, -0.012]) {
      const edge: Vec3[] = [[s * 0.56, y, -0.7], [s * 0.6, y, -1.05], [s * 0.44, y, -1.42], [s * 0.3, y, -1.6], [s * 0.12, y, -1.85], [0, y, -2.1], [s * 0.1, y, -1.7], [s * 0.34, y, -1.2], [s * 0.46, y, -0.9]];
      b.setColor(HUE.crestEdge);
      for (let i = 0; i < 4; i++) fin(b, [edge[i]!, edge[i + 1]!, edge[8 - i - 1] ?? edge[5]!, edge[8 - i]!], HUE.crestEdge);
    }
    b.setColor(HUE.skin);
    tube(b, [[0, 0, 0.3], [0, 0.01, -0.5], [0, 0.01, -1.6]], [0.1, 0.07, 0.012], { seg: 8 });
    return b.build();
  });
}

// ── its head ──

/** Where its parts sit in the head's frame: its back at the origin, looking along +Z. */
export const HEAD = {
  eye: { x: 0.46, y: 0.33, z: 0.96, r: 0.29, out: 0.66, up: 0.2 },
  jaw: { y: -0.16, z: 0.52 },
  frill: { x: 0.4, y: 0.06, z: 0.12 },
  /** Its mouth's middle, for a snort or a drip. */
  nose: { y: 0.1, z: 2.22 },
} as const;

const HEAD_SLICES: readonly Slice[] = [
  [2.42, 0.02, 0.02, 0.02, -0.02],
  [2.38, 0.2, 0.13, 0.08, -0.02],
  [2.24, 0.38, 0.27, 0.13, -0.03],
  [2.0, 0.46, 0.33, 0.15, -0.03],
  [1.72, 0.42, 0.29, 0.16, -0.03],
  [1.42, 0.43, 0.31, 0.18, -0.01],
  [1.12, 0.54, 0.43, 0.22, 0.01],
  [0.82, 0.63, 0.53, 0.3, 0.02],
  [0.5, 0.64, 0.54, 0.42, 0.01],
  [0.18, 0.57, 0.49, 0.46, 0],
  [-0.12, 0.49, 0.46, 0.45, 0],
  [-0.36, 0.4, 0.38, 0.38, 0],
  [-0.54, 0.27, 0.26, 0.26, 0],
  [-0.62, 0.12, 0.12, 0.12, 0],
  [-0.64, 0.01, 0.01, 0.01, 0],
];

export function headMesh(): MeshData {
  return cached('serpent-head', () => {
    const b = new MeshBuilder({ ink: 'serpent' });
    b.setPattern(NONE).setInk('body');
    // The roof of its mouth is dark; behind the hinge its throat is its belly's cream.
    loft(b, HEAD_SLICES, (v, u) => {
      const mouth = smooth(0.62, 0.56, u) * smooth(0.02, 0.06, u);
      const low = mixColor(HUE.belly, HUE.maw, mouth);
      const top = mixColor(mixColor(HUE.flank, HUE.skin, smooth(-0.25, 0.2, v)), HUE.back, smooth(0.3, 0.95, v) * smooth(0.0, 0.35, u));
      // (A pale lip all along its upper jaw.)
      const lip = mixColor(top, HUE.belly, smooth(-0.12, -0.4, v));
      return mixColor(lip, low, smooth(-0.62, -0.72, v));
    }, 22, 1.12);
    // Its brows: heavy ridges, low toward its snout, so it frowns.
    b.setInk('brow').setColor(HUE.back);
    for (const s of [1, -1]) {
      tube(b, [[s * 0.17, 0.4, 1.46], [s * 0.36, 0.58, 1.22], [s * 0.54, 0.74, 0.92], [s * 0.62, 0.72, 0.56], [s * 0.56, 0.52, 0.28]], [0.03, 0.095, 0.115, 0.085, 0.02], { seg: 9 });
    }
    // Its nostrils, on a soft swell each side of its snout.
    for (const s of [1, -1]) {
      b.setInk('body').setColor(HUE.skin);
      lump(b, s * 0.2, 0.2, 2.1, 0.15, 0.13, 0.19, { seg: 10, rings: 6 });
      b.setInk('nostril').setColor(mixColor(HUE.back, PALETTE.ink, 0.55));
      lump(b, s * 0.235, 0.27, 2.2, 0.052, 0.045, 0.06, { seg: 8, rings: 4 });
    }
    // Two teeth over its lip.
    b.setInk('tooth').setColor(PALETTE.white);
    for (const s of [1, -1]) tube(b, [[s * 0.33, -0.06, 2.12], [s * 0.35, -0.2, 2.14], [s * 0.34, -0.33, 2.11]], [0.062, 0.045, 0.006], { seg: 7 });
    for (const s of [1, -1]) tube(b, [[s * 0.41, -0.08, 1.72], [s * 0.425, -0.22, 1.72]], [0.045, 0.006], { seg: 6 });
    // Its horns: cream, swept back and up.
    b.setInk('horn').setColor(HUE.horn);
    for (const s of [1, -1]) tube(b, [[s * 0.3, 0.42, 0.34], [s * 0.4, 0.72, 0.1], [s * 0.5, 0.98, -0.3], [s * 0.54, 1.12, -0.78]], [0.12, 0.095, 0.062, 0.01], { seg: 9 });
    // Its whiskers: from the sides of its snout, drooping back.
    b.setInk('whisker').setColor(HUE.crest);
    for (const s of [1, -1]) tube(b, [[s * 0.4, -0.02, 2.02], [s * 0.62, 0.02, 1.98], [s * 0.86, -0.08, 1.7], [s * 1.0, -0.3, 1.3], [s * 1.04, -0.44, 0.9], [s * 1.12, -0.42, 0.6]], [0.05, 0.045, 0.038, 0.03, 0.022, 0.006], { seg: 6 });
    // The crest begins between its brows: three leaves, each taller.
    b.setInk('crest');
    for (const [z, h] of [[0.9, 0.24], [0.5, 0.42], [0.06, 0.6]] as const) {
      const pts: Vec3[] = [[0, 0.44, z + 0.32], [0, 0.44 + h * 0.62, z + 0.06], [0, 0.44 + h, z - 0.38], [0, 0.44 + h * 0.5, z - 0.3], [0, 0.4, z - 0.2]];
      fin(b, pts, mixColor(HUE.crest, HUE.crestEdge, 0.25));
    }
    return b.build();
  });
}

/** Its lower jaw, hinged at the origin, reaching forward: cream under, dark within, its tongue lying in it, two small teeth. */
export function jawMesh(): MeshData {
  return cached('serpent-jaw', () => {
    const b = new MeshBuilder({ ink: 'serpent' });
    b.setPattern(NONE).setInk('jaw');
    loft(b, [
      [1.74, 0.02, 0.01, 0.02, -0.02],
      [1.68, 0.18, 0.03, 0.09, -0.02],
      [1.5, 0.34, 0.05, 0.15, -0.03],
      [1.2, 0.4, 0.06, 0.18, -0.04],
      [0.8, 0.4, 0.06, 0.21, -0.05],
      [0.4, 0.49, 0.07, 0.26, -0.05],
      [0.05, 0.53, 0.08, 0.3, -0.02],
      [-0.25, 0.46, 0.05, 0.28, 0],
      [-0.4, 0.02, 0.02, 0.02, 0],
    ], (v) => mixColor(mixColor(HUE.maw, HUE.flank, smooth(0.55, 0.2, v)), HUE.belly, smooth(-0.1, -0.35, v)), 18);
    b.setInk('tongue').setColor(HUE.tongue);
    tube(b, [[0, 0.03, 0.2], [0, 0.1, 0.7], [0, 0.1, 1.15], [0, 0.06, 1.42]], [0.14, 0.17, 0.15, 0.03], { seg: 9 });
    b.setInk('tooth').setColor(PALETTE.white);
    for (const s of [1, -1]) tube(b, [[s * 0.24, 0, 1.5], [s * 0.25, 0.17, 1.52]], [0.045, 0.006], { seg: 6 });
    return b.build();
  });
}

/** One eye, at the origin looking along +Z: a gold ball, a tall dark pupil, a glint. */
export function eyeMesh(): MeshData {
  return cached('serpent-eye', () => {
    const b = new MeshBuilder({ ink: 'serpent-eye' });
    const r = HEAD.eye.r;
    b.setPattern(NONE).setColor(HUE.gold).setInk('eye');
    lump(b, 0, 0, 0, r, r, r * 0.9, { seg: 18, rings: 10, normal: [0, 0.5, 0.87] });
    b.setColor(mixColor(HUE.gold, PALETTE.white, 0.5));
    lump(b, 0, -0.05, r * 0.62, r * 0.6, r * 0.5, 0.075, { seg: 14, rings: 4, normal: [0, 0.5, 0.87] });
    b.setColor(PALETTE.ink).setInk('pupil');
    lump(b, 0, 0, r * 0.74, r * 0.27, r * 0.62, 0.065, { seg: 14, rings: 4, normal: [0, 0, 1] });
    b.setColor(PALETTE.white).setInk('glint');
    lump(b, r * 0.24, r * 0.36, r * 0.86, r * 0.17, r * 0.17, 0.03, { seg: 9, rings: 3, normal: [0, 0, 1] });
    return b.build();
  });
}

/** A lid: the upper half of a skin cap over an eye at the origin looking along +Z; turned back about X it is open. */
export function lidMesh(): MeshData {
  return cached('serpent-lid', () => {
    const b = new MeshBuilder({ ink: 'serpent-lid' });
    b.setPattern(NONE).setColor(HUE.skin).setInk('lid');
    lump(b, 0, 0, 0, HEAD.eye.r * 1.12, HEAD.eye.r * 1.12, HEAD.eye.r * 1.08, { seg: 16, rings: 10, facing: [0, 0, 1], cut: 0.02 });
    return b.build();
  });
}

/** A frill (`side` 1 its +X one, −1 the other): a fan of five ribs from the origin, spread to its side in the plane it stands in. */
export function frillMesh(side: 1 | -1): MeshData {
  return cached(`serpent-frill-${side}`, () => {
    const b = new MeshBuilder({ ink: 'serpent' });
    b.setPattern(NONE).setInk('frill');
    const ribs: readonly (readonly [number, number])[] = [[1.35, 1.05], [0.78, 1.32], [0.2, 1.38], [-0.38, 1.2], [-0.95, 0.85]];
    const p = (a: number, l: number): Vec3 => [side * Math.cos(a) * l, Math.sin(a) * l, 0];
    for (let i = 0; i + 1 < ribs.length; i++) {
      const [a0, l0] = ribs[i]!, [a1, l1] = ribs[i + 1]!;
      const m = (a0 + a1) / 2, dip = Math.min(l0, l1) * 0.84;
      const IN = 0.62;
      const edge = [p(a0, l0), p(a0 * 0.75 + a1 * 0.25, dip * 1.03), p(m, dip), p(a1 * 0.75 + a0 * 0.25, dip * 1.03), p(a1, l1)];
      for (let s = 0; s < 4; s++) {
        const q = edge[s]!, r = edge[s + 1]!;
        const f = (v: Vec3): Vec3 => [v[0] * IN, v[1] * IN, 0];
        for (const way of [1, -1]) {
          const c = [HUE.crest, HUE.crestEdge, HUE.crestEdge, HUE.crest] as const;
          const nn: Vec3 = [0, 0.2, way], o: Vec3 = [0, 0, 0], root = { normals: [nn, nn, nn], colors: [HUE.crest, HUE.crest, HUE.crest] } as const;
          if (way * side > 0) b.tri(o, f(r), f(q), root);
          else b.tri(o, f(q), f(r), root);
          if (way * side > 0) b.quad(f(r), r, q, f(q), { normals: [nn, nn, nn, nn], colors: [c[0], c[1], c[2], c[3]] });
          else b.quad(f(q), q, r, f(r), { normals: [nn, nn, nn, nn], colors: [c[0], c[1], c[2], c[3]] });
        }
      }
    }
    b.setInk('rib').setColor(HUE.skin);
    for (const [a, l] of ribs) tube(b, [[0, 0, 0], p(a, l * 0.6), p(a, l * 1.04)], [0.06, 0.042, 0.008], { seg: 6 });
    return b.build();
  });
}

// ── the water ──

/** A collar of foam lying on the water round something a unit wide: a wavering ring. */
export function collarMesh(look: number): MeshData {
  return cached(`serpent-collar-${look}`, () => {
    const b = new MeshBuilder({ ink: 'serpent-foam' });
    b.setPattern(NONE).setColor(PALETTE.foam).setInk('foam');
    const n = 26;
    const out = (i: number): number => 1.42 + 0.16 * Math.sin(i * 2.1 + look * 2) + 0.1 * Math.sin(i * 3.7 + look);
    const p = (i: number, r: number, y: number): Vec3 => [Math.cos((i / n) * TAU) * r, y, Math.sin((i / n) * TAU) * r];
    const UP: Vec3 = [0, 1, 0];
    for (let i = 0; i < n; i++) {
      const j = i + 1;
      b.quad(p(i, 0.75, 0.05), p(j, 0.75, 0.05), p(j, out(j % n), 0), p(i, out(i), 0), { normals: [UP, UP, UP, UP] });
    }
    return b.build();
  });
}

/** Its body lying under the water: a soft dark strip a unit long (Z) and a unit to each side, on the surface (MIST; param a its strength). */
export function underMesh(): MeshData {
  return cached('serpent-under', () => {
    const b = new MeshBuilder({ ink: 'serpent-under' });
    b.setColor(HUE.shade).setPattern(MIST).setInk('under');
    // (Look 09) Whole along its middle, gone at its sides.
    const up: Vec3 = [0, 1, 0], normals = [up, up, up, up];
    b.quad([-1.25, 0, 0], [-1.25, 0, 1], [0, 0, 1], [0, 0, 0], { normals, edge: [0, 0, 1, 1] });
    b.quad([0, 0, 0], [0, 0, 1], [1.25, 0, 1], [1.25, 0, 0], { normals, edge: [1, 1, 0, 0] });
    return b.build();
  });
}

/** Its shadow deep under, coiling: a turn and a half of a spiral, thick in its middle, tapering out (MIST). About 1 across its half. */
export function shadowMesh(): MeshData {
  return cached('serpent-shadow', () => {
    const b = new MeshBuilder({ ink: 'serpent-shadow' });
    b.setColor(HUE.shade).setPattern(MIST).setInk('shadow');
    const UP: Vec3 = [0, 1, 0];
    const n = 40;
    const at = (i: number, side: number): Vec3 => {
      const u = i / n, a = u * TAU * 1.55, r = 0.16 + 0.82 * u;
      const w = 0.2 * Math.sin(Math.min(1, u * 1.15 + 0.12) * Math.PI) ** 0.7 + 0.01;
      return [Math.cos(a) * (r + side * w), 0, Math.sin(a) * (r + side * w)];
    };
    for (let i = 0; i < n; i++) {
      b.quad(at(i, -1.3), at(i + 1, -1.3), at(i + 1, 0), at(i, 0), { normals: [UP, UP, UP, UP], edge: [0, 0, 1, 1] });
      b.quad(at(i, 0), at(i + 1, 0), at(i + 1, 1.3), at(i, 1.3), { normals: [UP, UP, UP, UP], edge: [1, 1, 0, 0] });
    }
    // Its head at the spiral's heart.
    lying(b, [[0.16, 0], [0.3, -0.1], [0.24, -0.3], [0.08, -0.42], [-0.08, -0.34], [-0.06, -0.12]].map(([x, z]) => [x!, z!] as const));
    return b.build();
  });
}

/** The sign's warm wash on the water, a unit square lying flat (x −½ to ½, z 0 to 1): laid in pieces along a lane or an arc (MIST). */
export function washMesh(): MeshData {
  return cached('serpent-wash', () => {
    const b = new MeshBuilder({ ink: 'serpent-wash' });
    b.setColor(HUE.glow).setPattern(MIST).setInk('wash');
    lying(b, [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]);
    return b.build();
  });
}
/** The same, a slice of a round of radius 1: `SLICE` radians wide about +Z, its middle left out. */
export const SLICE = 0.2;
export function sliceMesh(): MeshData {
  return cached('serpent-slice', () => {
    const b = new MeshBuilder({ ink: 'serpent-wash' });
    b.setColor(HUE.glow).setPattern(MIST).setInk('wash');
    const p = (a: number, r: number): readonly [number, number] => [Math.sin(a) * r, Math.cos(a) * r];
    lying(b, [p(-SLICE / 2, 0.12), p(-SLICE / 2, 1), p(0, 1.004), p(SLICE / 2, 1), p(SLICE / 2, 0.12)]);
    return b.build();
  });
}
/** The same, a round of radius 1. */
export function discMesh(): MeshData {
  return cached('serpent-disc', () => {
    const b = new MeshBuilder({ ink: 'serpent-wash' });
    b.setColor(HUE.glow).setPattern(MIST).setInk('wash');
    lying(b, Array.from({ length: 36 }, (_, i) => [Math.cos((i / 36) * TAU), Math.sin((i / 36) * TAU)] as const));
    return b.build();
  });
}

/** The way out of its ring: a chevron of foam lying on the water, pointing along +Z. */
export function chevronMesh(): MeshData {
  return cached('serpent-chevron', () => {
    const b = new MeshBuilder({ ink: 'serpent-chevron' });
    b.setPattern(NONE).setColor(PALETTE.foam).setInk('chevron');
    for (const s of [1, -1]) {
      const pts: Vec3[] = [[0, 0, 0.5], [s * 0.9, 0, -0.25], [s * 0.9, 0, -0.62], [0, 0, 0.12]];
      const up: Vec3 = [0, 1, 0];
      const o = { normals: [up, up, up, up] as const };
      if (s > 0) b.quad(pts[0]!, pts[1]!, pts[2]!, pts[3]!, o);
      else b.quad(pts[3]!, pts[2]!, pts[1]!, pts[0]!, o);
    }
    return b.build();
  });
}

/** A scale knocked loose: a small jade leaf. */
export function chipMesh(): MeshData {
  return cached('serpent-chip', () => {
    const b = new MeshBuilder({ ink: 'serpent-chip' });
    b.setPattern(NONE).setColor(HUE.flank).setInk('chip');
    lump(b, 0, 0, 0, 1, 0.28, 1.25, { seg: 8, rings: 4 });
    return b.build();
  });
}
/** A drop of sea thrown up. */
export function dropMesh(): MeshData {
  return cached('serpent-drop', () => {
    const b = new MeshBuilder({ ink: 'serpent-drop' });
    b.setPattern(NONE).setColor(PALETTE.foam).setInk('drop');
    lump(b, 0, 0, 0, 1, 1, 1, { seg: 8, rings: 5 });
    return b.build();
  });
}
