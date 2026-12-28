// What her planes are drawn with (Fighting 48): a body lofted from rings, a cambered wing with rounded tips, a wheel, a
// flyer, a propeller. Pure. Owner: Fighting.
//
// Frame: +Z forward, +Y up; each plane is the same on both sides.

import { compose, rotationZ, translation, type Vec3 } from '@/core/mat4';
import type { MeshBuilder } from '@/gen/mesh';
import { face, unit } from '@/parts/actors/boats/hull';
import { ball } from '@/parts/monuments/kit';
import { tube } from '@/parts/ground/kit';

export const LIVERY = {
  cream: '#f8edd4', red: '#d2553f', deep: '#a83d33', blue: '#4e86ab', gold: '#e9b95a', brass: '#d9a441', wood: '#c08a57', dark: '#6b4a37',
  iron: '#4b4550', skin: '#e8b48f', coat: '#5b6f9b', cap: '#7a4b34', teal: '#6fb3a6', lamp: '#ffd98a', tyre: '#4a4148',
} as const;

/** A ring of a body: where along it, its middle's height, half its breadth and height; `square` 2 is an ellipse, more is boxier. */
export interface Ring {
  z: number;
  y: number;
  w: number;
  h: number;
  square?: number;
}
const point = (r: Ring, a: number): Vec3 => {
  const p = 2 / (r.square ?? 2), c = Math.cos(a), s = Math.sin(a);
  return [Math.sign(c) * Math.abs(c) ** p * r.w, r.y + Math.sign(s) * Math.abs(s) ** p * r.h, r.z];
};
/**
 * A body through its rings, tail to nose, smooth all round; `paint(i, k)` sets the colour and ink of the strip between rings
 * i and i + 1 at side k of `seg` (0 at +X, a quarter on the top). `open(i, k)`: left out (a cockpit).
 */
export function body(b: MeshBuilder, rings: readonly Ring[], seg: number, paint: (i: number, k: number) => void, open: (i: number, k: number) => boolean = () => false): void {
  const at = (i: number, k: number): Vec3 => point(rings[i]!, (k / seg) * Math.PI * 2);
  const normal = (i: number, k: number): Vec3 => {
    const a = at(i, k - 0.5), c = at(i, k + 0.5), p = at(Math.max(0, i - 1), k), q = at(Math.min(rings.length - 1, i + 1), k);
    const u: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v: Vec3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const n = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], [0, 0, i ? 1 : -1]);
    const o = at(i, k), out = n[0] * o[0] + n[1] * (o[1] - rings[i]!.y);
    return out >= 0 ? n : [-n[0], -n[1], -n[2]];
  };
  for (let i = 0; i + 1 < rings.length; i++)
    for (let k = 0; k < seg; k++) {
      if (open(i, k)) continue;
      paint(i, k);
      face(b, [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)], [normal(i, k), normal(i, k + 1), normal(i + 1, k + 1), normal(i + 1, k)]);
    }
  for (const [i, d] of [[0, -1], [rings.length - 1, 1]] as const) {
    if (rings[i]!.w < 0.02) continue;
    paint(i ? i - 1 : 0, 0);
    const mid: Vec3 = [0, rings[i]!.y, rings[i]!.z], n: Vec3 = [0, 0, d];
    for (let k = 0; k < seg; k++) face(b, [mid, at(i, k), at(i, k + 1)], [n, n, n]);
  }
}

export interface Wing {
  /** Half its span, its chord at the root, how thick, the front edge at the root (y, z). */
  half: number;
  chord: number;
  thick: number;
  y: number;
  z: number;
  /** How far the tips lie higher, and further back. */
  rise?: number;
  sweep?: number;
  /** From here out (share of the half) the tip rounds off. */
  round?: number;
  /** Where one side starts (columns from the middle). */
  from?: number;
}
/** Where a wing's skin is: `u` root to tip, `v` front edge to back, the top (1) or the underside (-1). */
export function onWing(w: Wing, s: number, u: number, v: number, up: 1 | -1 | 0): Vec3 {
  const round = w.round ?? 0.8, t = Math.max(0, (u - round) / (1 - round)), k = Math.sqrt(Math.max(0, 1 - t * t * 0.94));
  const chord = w.chord * k, from = w.from ?? 0, x = from + (w.half - from) * u;
  const full = Math.sin(Math.PI * Math.min(1, v) ** 0.62) * w.thick * (0.35 + 0.65 * k);
  return [s * x, w.y + (w.rise ?? 0) * u * u + (up > 0 ? full : up < 0 ? full * 0.18 : 0), w.z - (w.sweep ?? 0) * u - (w.chord - chord) * 0.4 - chord * v];
}
/** One side of a wing, its canvas in `bays` between ribs; `paint(bay)` its colour and ink. */
export function wing(b: MeshBuilder, w: Wing, s: 1 | -1, bays: number, paint: (bay: number) => void): void {
  const V = [0, 0.08, 0.24, 0.5, 0.78, 1], fine = 3;
  for (let i = 0; i < bays; i++) {
    paint(i);
    for (let f = 0; f < fine; f++) {
      const u0 = (i + f / fine) / bays, u1 = (i + (f + 1) / fine) / bays;
      for (const up of [1, -1] as const)
        for (let j = 0; j + 1 < V.length; j++) {
          const n = (v: number): Vec3 => unit([0, up, up > 0 ? 0.42 - 0.62 * v : 0]);
          face(b, [onWing(w, s, u0, V[j]!, up), onWing(w, s, u1, V[j]!, up), onWing(w, s, u1, V[j + 1]!, up), onWing(w, s, u0, V[j + 1]!, up)], [n(V[j]!), n(V[j]!), n(V[j + 1]!), n(V[j + 1]!)]);
        }
    }
  }
}

/** A flat board of the given outline standing in the plane x = 0 (points z, y), `t` thick. */
export function fin(b: MeshBuilder, line: readonly (readonly [z: number, y: number])[], t: number): void {
  for (const s of [1, -1] as const) {
    const p = line.map(([z, y]): Vec3 => [s * t, y, z]);
    let area = 0;
    line.forEach(([z, y], i) => {
      const [z1, y1] = line[(i + 1) % line.length]!;
      area += z * y1 - z1 * y;
    });
    b.polygon((area < 0) === (s > 0) ? p : p.reverse());
  }
  line.forEach(([z, y], i) => {
    const [z1, y1] = line[(i + 1) % line.length]!, mz = line.reduce((n, q) => n + q[0], 0) / line.length, my = line.reduce((n, q) => n + q[1], 0) / line.length;
    const n = unit([0, z - z1, y1 - y]), out = n[1] * ((y + y1) / 2 - my) + n[2] * ((z + z1) / 2 - mz) >= 0 ? n : ([0, -n[1], -n[2]] as Vec3);
    face(b, [[t, y, z], [-t, y, z], [-t, y1, z1], [t, y1, z1]], [out, out, out, out]);
  });
}

/** A wheel on an axle along X, a tyre round a bright hub. */
export function wheel(b: MeshBuilder, x: number, y: number, z: number, r: number, w: number, hub: string, ink: string): void {
  b.at(compose(translation(x, y, z), rotationZ(Math.PI / 2)), () => {
    b.setInk(`${ink}-tyre`).setColor(LIVERY.tyre);
    b.lathe([[r * 0.62, -w], [r * 0.92, -w], [r, -w * 0.4], [r, w * 0.4], [r * 0.92, w], [r * 0.62, w]], { segments: 14 });
    b.setInk(`${ink}-hub`).setColor(hub);
    b.lathe([[0, -w * 1.15], [r * 0.64, -w * 0.8]], { segments: 14 });
    b.lathe([[r * 0.64, w * 0.8], [0, w * 1.15]], { segments: 14 });
  });
}

/** The flyer to the waist, sat at a point facing forward: a coat, a leather cap and goggles, a red scarf. */
export function flyer(b: MeshBuilder, x: number, y: number, z: number, k = 1, scarf: string = LIVERY.red): void {
  b.setInk('coat').setColor(LIVERY.coat);
  ball(b, x, y, z, 0.13 * k, 0.17 * k, 10);
  b.setInk('scarf').setColor(scarf);
  ball(b, x, y + 0.155 * k, z, 0.1 * k, 0.05 * k, 9);
  b.setInk('head').setColor(LIVERY.skin);
  ball(b, x, y + 0.29 * k, z + 0.015 * k, 0.12 * k, 0.12 * k, 12);
  b.setInk('cap').setColor(LIVERY.cap);
  ball(b, x, y + 0.325 * k, z - 0.02 * k, 0.133 * k, 0.115 * k, 12);
  b.setInk('goggles').setColor(LIVERY.gold);
  tube(b, [[x - 0.115 * k, y + 0.325 * k, z + 0.07 * k], [x, y + 0.33 * k, z + 0.125 * k], [x + 0.115 * k, y + 0.325 * k, z + 0.07 * k]], 0.03 * k, { seg: 6, capStart: true, capEnd: true });
}

/** Blades about the origin, turning round Z, `r` long, a brass boss on the nose. */
export function propeller(b: MeshBuilder, r: number, blades: number): void {
  for (let i = 0; i < blades; i++)
    b.at(rotationZ((i / blades) * Math.PI * 2), () => {
      const row = (u: number): [Vec3, Vec3] => {
        const w = r * (0.06 + 0.12 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.1))), t = 0.05 * (1 - u * 0.6);
        return [[-w, u * r, t], [w, u * r, -t]];
      };
      for (let j = 0; j < 5; j++) {
        const [a, c] = row(j / 5), [d, e] = row((j + 1) / 5);
        b.setInk(j === 4 ? 'tip' : 'blade').setColor(j === 4 ? LIVERY.gold : LIVERY.wood);
        face(b, [a, c, e, d], [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]]);
        face(b, [a, c, e, d], [[0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1]]);
      }
    });
  b.setInk('boss').setColor(LIVERY.brass);
  ball(b, 0, 0, 0.03, r * 0.15, r * 0.15, 9);
}

/** A bomb, nose to +Z, its middle at a point: iron, a red band, gold fins. */
export function bomb(b: MeshBuilder, x: number, y: number, z: number, k: number): void {
  b.at(translation(x, y, z), () => {
    const ring = (at: number, r: number): Ring => ({ z: at * k, y: 0, w: r * k, h: r * k });
    body(b, [ring(-0.3, 0.035), ring(-0.14, 0.11), ring(0.02, 0.14), ring(0.15, 0.1), ring(0.21, 0.005)], 9, (i) => void b.setInk(i === 1 ? 'bomb-band' : 'bomb').setColor(i === 1 ? LIVERY.red : LIVERY.iron));
    b.setInk('bomb-fin').setColor(LIVERY.gold);
    fin(b, [[-0.36 * k, 0.13 * k], [-0.2 * k, 0.06 * k], [-0.2 * k, -0.06 * k], [-0.36 * k, -0.13 * k]], 0.012);
  });
}
