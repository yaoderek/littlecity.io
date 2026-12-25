// What the long race is drawn with (Sea 44). Owner: Sea. Their feet at the water.
//
//   stack     a sea stack to weave round, as wide at the water as it is solid; `tall` over the sea
//   leap      the racers' ramp: planks up a slope of rock, a striped lip, a pennant on either side
//   gust      a catspaw: three curls of white turning on the water
//   block     a hewn piece of the cliff, about 1 half wide; `shard` a chip of one
//   crack     a dark crooked line down a rock's face, 1 long down −y
//   crest     a wave's ring, 1 half wide
//   ribbon    foam lying astern

import { translation, type Vec3 } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { stick } from '@/parts/actors/boats/hull';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';

const ROCK = '#c8b59c', SHADE = '#b7a389', TOP = '#d9d0c0', MOSS = '#a9bb7d', RED = '#d9523f', CREAM = '#f7ecd2', WOOD = '#c0925d', STAFF = '#8a5a34', GOLD = '#f0b83c';
const noise = (i: number, j: number): number => {
  const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** A sea stack, `r` half its width at the water. */
export const stackMesh = (look: number, r: number, tall: number): MeshData =>
  cached(`race-stack:${look}:${r}:${tall}`, () => {
    const b = new MeshBuilder({ ink: `race-stack-${look}` }), segs = 11;
    // (Undercut a little by the sea, a bulge over it, then stepped in to a mossy head.)
    const rows: [number, number][] = [[0.98, -0.5], [0.97, 0.05], [0.9, 0.3], [1.04, 0.8], [0.98, tall * 0.42], [0.84, tall * 0.46], [0.82, tall * 0.78], [0.66, tall * 0.82], [0.6, tall]];
    const at = (i: number, j: number): Vec3 => {
      const a = (j / segs) * Math.PI * 2, [w, y] = rows[i]!, k = i < 2 ? 1 - noise(j % segs, look) * 0.06 : 0.9 + noise((j % segs) + (i >> 1) * 5, look) * 0.2;
      return [Math.cos(a) * w * k * r, y + (i > 2 ? (noise(j % segs, look + i) - 0.5) * 0.28 : 0), Math.sin(a) * w * k * r];
    };
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < segs; j++) {
      const shelf = i === 4 || i === 6;
      b.with({ color: shelf ? MOSS : noise(j, look + (i >> 1)) > 0.66 ? SHADE : ROCK, pattern: shelf ? PATTERN.none : PATTERN.rock, ink: shelf ? `shelf${i}` : 'rock' }, () => b.quad(at(i, j + 1), at(i, j), at(i + 1, j), at(i + 1, j + 1)));
    }
    const n = rows.length - 1, mid: Vec3 = [0, tall + 0.14, 0];
    for (let j = 0; j < segs; j++) b.with({ color: MOSS, pattern: PATTERN.none, ink: 'head' }, () => b.tri(at(n, j + 1), at(n, j), mid));
    return b.build();
  });

/** The leap, its lip at the origin and `high` up, running down toward −z to the water over `run`. */
export const leapMesh = (half: number, run: number, high: number): MeshData =>
  cached(`race-leap:${half}:${run}:${high}`, () => {
    const b = new MeshBuilder({ ink: 'race-leap' }), n = 11, low = -0.12;
    const y = (u: number): number => low + (high - low) * u ** 1.15;
    for (let i = 0; i < n; i++) {
      const u = i / n, v = (i + 0.93) / n, z0 = -run * (1 - u), z1 = -run * (1 - v), last = i === n - 1;
      const w = half + (noise(i, 3) - 0.5) * 0.18;
      if (last) for (let k = 0; k < 8; k++) {
        const x0 = -half + (k * half) / 4, x1 = x0 + half / 4;
        b.with({ color: k % 2 ? RED : CREAM, pattern: PATTERN.none, ink: `lip${k % 2}` }, () => b.quad([x0, y(u), z0], [x0, y(v), z1], [x1, y(v), z1], [x1, y(u), z0]));
      } else b.with({ color: noise(i, 4) > 0.6 ? '#cfa36f' : noise(i, 8) > 0.6 ? '#a97b4c' : WOOD, pattern: PATTERN.planksAcross, ink: `plank${i % 2}` }, () => b.quad([-w, y(u), z0], [-w, y(v), z1], [w, y(v), z1], [w, y(u), z0]));
    }
    // Chevrons up it, in white.
    for (const u of [0.3, 0.52, 0.74]) b.with({ color: '#fffaf0', pattern: PATTERN.none, ink: 'chevron' }, () => {
      const p = (x: number, s: number): Vec3 => [x, y(s) + 0.035, -run * (1 - s)];
      for (const s of [-1, 1]) {
        const q: [Vec3, Vec3, Vec3, Vec3] = [p(0, u + 0.13), p(0, u + 0.04), p(s * half * 0.62, u - 0.1), p(s * half * 0.62, u - 0.01)];
        if (s > 0) b.quad(q[3], q[2], q[1], q[0]);
        else b.quad(q[0], q[1], q[2], q[3]);
      }
    });
    // The rock it is laid on: its sides and its front, rough.
    b.with({ color: ROCK, pattern: PATTERN.rock, ink: 'bed' }, () => {
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
        const u = i / 5, v = (i + 1) / 5, o = s * (half + 0.05), f = (k: number): number => s * (half + 0.35 + noise(k, 6) * 0.3);
        const a: Vec3 = [o, y(u) - 0.05, -run * (1 - u)], c: Vec3 = [o, y(v) - 0.05, -run * (1 - v)], d: Vec3 = [f(i + 1), -0.4, -run * (1 - v)], e: Vec3 = [f(i), -0.4, -run * (1 - u)];
        if (s > 0) b.quad(a, c, d, e);
        else b.quad(e, d, c, a);
      }
      for (let k = 0; k < 6; k++) {
        const x0 = -half + (k * half) / 3, x1 = x0 + half / 3;
        b.quad([x0, -0.4, 0.2 + noise(k, 2) * 0.25], [x1, -0.4, 0.2 + noise(k + 1, 2) * 0.25], [x1, high - 0.05, 0], [x0, high - 0.05, 0]);
      }
    });
    for (const s of [-1, 1]) {
      const x = s * (half + 0.1);
      b.with({ color: STAFF, pattern: PATTERN.planks, ink: 'staff' }, () => stick(b, [x, 0, 0], [x, high + 2.6, 0], 0.09));
      b.with({ color: GOLD, pattern: PATTERN.metal, ink: 'knob' }, () => b.at(translation(x, high + 2.6, 0), () => b.lathe([[0.02, 0], [0.13, 0.09], [0, 0.22]], { segments: 9 })));
      b.with({ color: RED, pattern: PATTERN.none, ink: 'pennant', sway: 0.4 }, () => {
        const p: Vec3 = [x, high + 2.5, 0], q: Vec3 = [x, high + 1.7, 0], t: Vec3 = [x + s * 1.3, high + 2.05, 0.1];
        b.tri(p, q, t);
        b.tri(t, q, p);
      });
    }
    return b.build();
  });

/** A gust on the water, 1 half wide. */
export const gustMesh = (): MeshData =>
  cached('race-gust', () => {
    const b = new MeshBuilder({ ink: 'terrain' });
    for (let arm = 0; arm < 3; arm++) for (const [r0, wide, tone] of [[1, 0.17, '#ffffff'], [0.72, 0.1, '#e8fbff']] as const) b.with({ color: tone, pattern: PATTERN.none, ink: 'sea' }, () => {
      const n = 9, at = (i: number, side: number): Vec3 => {
        const u = i / n, a = (arm / 3) * Math.PI * 2 + u * 2.5 + (r0 < 1 ? 0.5 : 0), r = r0 * (0.22 + 0.78 * u), w = wide * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.08));
        return [Math.cos(a) * (r + side * w), 0, Math.sin(a) * (r + side * w)];
      };
      for (let i = 0; i < n; i++) b.quad(at(i, -0.5), at(i + 1, -0.5), at(i + 1, 0.5), at(i, 0.5));
    });
    return b.build();
  });

/** A piece of the cliff, hewn: flat faces, corners knocked off; `mossy` with its share of the clifftop still on it. */
export const blockMesh = (look: number, mossy = false): MeshData =>
  cached(`race-block:${look}:${mossy}`, () => {
    const b = new MeshBuilder({ ink: `race-block-${look}` });
    const c = (x: number, y: number, z: number): Vec3 => {
      const k = (x > 0 ? 1 : 0) + (y > 0 ? 2 : 0) + (z > 0 ? 4 : 0);
      return [x * (0.78 + noise(k, look) * 0.34), y * (0.7 + noise(k, look + 7) * 0.32), z * (0.78 + noise(k, look + 13) * 0.34)];
    };
    const face = (q: Vec3[], color: string, top = false): void => {
      const m: Vec3 = [0, 1, 2].map((i) => (q[0]![i]! + q[1]![i]! + q[2]![i]! + q[3]![i]!) / 4 * (top ? 1.04 : 1.12)) as unknown as Vec3;
      b.with({ color, pattern: top ? PATTERN.none : PATTERN.rock, ink: top ? 'moss' : 'block' }, () => {
        for (let i = 0; i < 4; i++) b.tri(q[i]!, q[(i + 1) % 4]!, m);
      });
    };
    face([c(-1, 1, 1), c(1, 1, 1), c(1, 1, -1), c(-1, 1, -1)], mossy ? MOSS : TOP, mossy);
    face([c(-1, -1, -1), c(1, -1, -1), c(1, -1, 1), c(-1, -1, 1)], SHADE);
    face([c(-1, -1, 1), c(1, -1, 1), c(1, 1, 1), c(-1, 1, 1)], ROCK);
    face([c(1, -1, -1), c(-1, -1, -1), c(-1, 1, -1), c(1, 1, -1)], ROCK);
    face([c(1, -1, 1), c(1, -1, -1), c(1, 1, -1), c(1, 1, 1)], SHADE);
    face([c(-1, -1, -1), c(-1, -1, 1), c(-1, 1, 1), c(-1, 1, -1)], ROCK);
    return b.build();
  });

/** A crack down a face looking along +z, 1 long. */
export const crackMesh = (look: number): MeshData =>
  cached(`race-crack:${look}`, () => {
    const b = new MeshBuilder({ ink: `race-crack-${look}` }), n = 7;
    b.with({ color: '#4a3d38', pattern: PATTERN.none, ink: 'crack' }, () => {
      const at = (i: number): [number, number] => [(noise(i, look) - 0.5) * 0.34, -i / n];
      const line = (p: [number, number], q: [number, number], w: number, v: number): void => {
        for (const z of [0]) {
          b.quad([p[0] - w, p[1], z], [q[0] - v, q[1], z], [q[0] + v, q[1], z], [p[0] + w, p[1], z]);
          b.quad([p[0] + w, p[1], z], [q[0] + v, q[1], z], [q[0] - v, q[1], z], [p[0] - w, p[1], z]);
        }
      };
      for (let i = 0; i < n; i++) {
        line(at(i), at(i + 1), 0.05 * (1 - i / n) + 0.012, 0.05 * (1 - (i + 1) / n) + 0.006);
        if (i % 2) line(at(i), [at(i)[0] + (noise(i, look + 4) > 0.5 ? 0.3 : -0.3), at(i)[1] - 0.16], 0.028, 0.004);
      }
    });
    return b.build();
  });

/** A wave's crest from above, 1 half wide: broken lengths of foam lying on the water in a ring, ragged inside, a thinner line behind. (Its height is felt in the boats it lifts: banks of colour round it looked like a kerb.) */
export const crestMesh = (): MeshData =>
  cached('race-crest', () => {
    const b = new MeshBuilder({ ink: 'terrain' }), n = 120;
    b.setColor(PALETTE.foam).setPattern(airborne(PATTERN.foam)).setInk('sea');
    const ring = (r: number, thick: number, seed: number): void => {
      const full = (j: number): number => Math.max(0, Math.min(1, 0.55 + Math.sin(j * 0.31 + seed) * 0.5 + Math.sin(j * 0.105 * 2 + seed * 2) * 0.45)) * (0.7 + noise(j % n, seed) * 0.5);
      const at = (j: number, side: number): Vec3 => {
        const a = (j / n) * Math.PI * 2, w = (j % n === 0 ? 0 : full(j)) * thick, q = r - (side ? w : 0);
        return [Math.cos(a) * q, 0, Math.sin(a) * q];
      };
      for (let j = 0; j < n; j++) if (full(j) + full(j + 1) > 0.05) b.quad(at(j, 1), at(j + 1, 1), at(j + 1, 0), at(j, 0));
    };
    ring(1, 0.06, 1);
    ring(0.86, 0.022, 4);
    return b.build();
  });
/** A line of wind on the water, 1 long along z, thin at both ends: foam's own stuff, so no pen line goes round it. */
export const streakMesh = (): MeshData =>
  cached('race-streak', () => {
    const b = new MeshBuilder({ ink: 'terrain' });
    b.setColor(PALETTE.foam).setPattern(airborne(PATTERN.foam)).setInk('sea');
    const w = [0, 0.3, 0.5, 0.3, 0];
    for (let i = 0; i < 4; i++) b.quad([-w[i]!, 0, i / 4], [-w[i + 1]!, 0, (i + 1) / 4], [w[i + 1]!, 0, (i + 1) / 4], [w[i]!, 0, i / 4]);
    return b.build();
  });
/** A patch of foam lying on the water, longer than wide (1 half long along z). */
export const ribbonMesh = (): MeshData =>
  cached('race-ribbon', () => {
    const b = new MeshBuilder({ ink: 'terrain' });
    b.setColor(PALETTE.foam).setPattern(airborne(PATTERN.foam)).setInk('sea');
    const n = 12, at = (i: number): Vec3 => {
      const a = (i / n) * Math.PI * 2, k = 0.86 + noise(i % n, 3) * 0.2;
      return [Math.cos(a) * 0.55 * k, 0, Math.sin(a) * k];
    };
    for (let i = 0; i < n; i++) b.tri(at(i + 1), at(i), [0, 0.02, 0]);
    return b.build();
  });
