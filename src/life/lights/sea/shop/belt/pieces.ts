// The Shop's new things as they stand on her (Sea 43), one look each, still: drawn by the ships' dress (../../../ships/dress.ts).
// Owner: Sea. `beltPiece` in half beams, its foot at the origin, +Z toward her bow; `beltHullPiece` along her whole hull, in the
// hull's own frame (oars down both her sides, the ram on her stem, the lanterns along her rails).

import { rotationX, rotationZ, compose, translation, type Vec3 } from '@/core/mat4';
import type { GearId } from '@/empire/lights/sea/gear';
import { airborne } from '@/gen/airborne';
import { type MeshBuilder, PATTERN } from '@/gen/mesh';
import { flat, stick } from '@/parts/actors/boats/hull';
import { ball } from '@/parts/actors/kit';
import { PALETTE } from '@/style/palette';
import type { DressHull } from '../../../ships/dress';

export const BELT_COLOURS = { iron: '#6a6b76', dark: '#45434a', red: '#c8463a', cream: '#f7ecd2', wood: '#b8783e', gold: '#e8b440', copper: '#d98a58', rope: '#b39563', sea: '#4f86ad', skin: '#f0c8a0' } as const;
const C = BELT_COLOURS;
/** Along her whole hull, in its own frame. */
export const BELT_HULL: readonly GearId[] = ['oars', 'ram', 'lanterns'];
const LIGHTS = ['#ffd96e', '#f0846a', '#7fd0c0', '#f7b65a'];

/** The mine: a dark round cask, a red band, horns; `r` its size. Its middle at the origin. */
export function mineShape(b: MeshBuilder, r: number): void {
  b.with({ color: C.dark, pattern: PATTERN.metal, ink: 'mine' }, () => ball(b, 0, 0, 0, r, r, r, 12, 8));
  b.with({ color: C.red, pattern: PATTERN.none, ink: 'mine-band' }, () => b.lathe([[r * 0.97, -r * 0.2], [r * 1.06, -r * 0.16], [r * 1.06, r * 0.16], [r * 0.97, r * 0.2]], { segments: 14 }));
  b.with({ color: C.iron, pattern: PATTERN.metal, ink: 'horns' }, () => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, up = 0.55;
      stick(b, [Math.cos(a) * r * 0.75, r * up, Math.sin(a) * r * 0.75], [Math.cos(a) * r * 1.15, r * (up + 0.42), Math.sin(a) * r * 1.15], r * 0.2);
    }
    stick(b, [0, r * 0.9, 0], [0, r * 1.45, 0], r * 0.22);
  });
}

/** The diving bell, its foot at the origin, `s` across. */
export function bellShape(b: MeshBuilder, s: number): void {
  b.with({ color: C.copper, pattern: PATTERN.metal, ink: 'bell' }, () => b.lathe([[0.48 * s, 0.08 * s], [0.46 * s, 0.4 * s], [0.38 * s, 0.75 * s], [0.2 * s, 0.98 * s], [0, 1.04 * s]], { segments: 14 }));
  b.with({ color: C.gold, pattern: PATTERN.metal, ink: 'bell-rim' }, () => b.lathe([[0.4 * s, 0], [0.55 * s, 0], [0.55 * s, 0.1 * s], [0.46 * s, 0.12 * s]], { segments: 14 }));
  for (const [i, a] of [0, Math.PI / 2, Math.PI, -Math.PI / 2].entries()) b.with({ color: '#ffe08a', pattern: airborne(PATTERN.glow), ink: `bell-eye${i}` }, () => ball(b, Math.sin(a) * 0.43 * s, 0.45 * s, Math.cos(a) * 0.43 * s, 0.11 * s, 0.11 * s, 0.11 * s, 8, 6));
}

/** A piece's drawing; false: it is none of these. */
export function beltPiece(b: MeshBuilder, id: string): boolean {
  switch (id) {
    case 'kitesail':
      // Rolled on her foredeck in its stops, its bright stripes showing.
      b.with({ color: PALETTE.trunk, pattern: PATTERN.planks, ink: 'chocks' }, () => {
        for (const x of [-0.42, 0.34]) b.box([x, 0, -0.14], [x + 0.08, 0.14, 0.14]);
      });
      b.at(compose(translation(-0.66, 0.24, 0), rotationZ(-Math.PI / 2)), () => {
        for (let i = 0; i < 5; i++) b.with({ color: i % 2 ? C.red : C.cream, pattern: PATTERN.none, ink: 'roll' }, () => b.lathe([[i === 0 ? 0 : 0.15, i * 0.264], [0.15, i * 0.264 + 0.001], [0.15, (i + 1) * 0.264], ...(i === 4 ? ([[0, 1.32]] as [number, number][]) : [])], { segments: 10 }));
      });
      return true;
    case 'anchor':
      // Hung at her bow over the side, flukes down.
      b.with({ color: C.iron, pattern: PATTERN.metal, ink: 'anchor' }, () => {
        stick(b, [0.05, 0.1, 0], [0.05, -0.75, 0], 0.09);
        for (const s of [1, -1]) {
          stick(b, [0.05, -0.75, 0], [0.05, -0.62, s * 0.3], 0.09);
          stick(b, [0.05, -0.62, s * 0.3], [0.05, -0.38, s * 0.42], 0.08);
        }
      });
      b.with({ color: C.wood, pattern: PATTERN.planks, ink: 'stock' }, () => b.box([-0.02, -0.12, -0.34], [0.12, -0.02, 0.34]));
      b.with({ color: C.rope, pattern: PATTERN.none, ink: 'cable' }, () => stick(b, [0.05, 0.1, 0], [-0.3, 0.16, -0.2], 0.06));
      return true;
    case 'keel':
      // What shows of it over the water: an iron-bound storm hood over her foredeck.
      b.with({ color: '#e9dcc0', pattern: PATTERN.none, ink: 'hood' }, () => {
        const hoop = (z: number, w: number, h: number): Vec3[] => Array.from({ length: 9 }, (_, i) => [Math.cos((i / 8) * Math.PI) * w, Math.sin((i / 8) * Math.PI) * h, z] as Vec3);
        const a = hoop(-0.35, 0.5, 0.52), c = hoop(0.35, 0.34, 0.26);
        for (let i = 0; i < 8; i++) {
          b.quad(a[i]!, a[i + 1]!, c[i + 1]!, c[i]!);
          b.quad(c[i]!, c[i + 1]!, a[i + 1]!, a[i]!);
        }
      });
      b.with({ color: C.dark, pattern: PATTERN.metal, ink: 'hoops' }, () => {
        for (const [z, w, h] of [[-0.36, 0.52, 0.54], [0, 0.43, 0.41], [0.35, 0.36, 0.28]] as const) for (let i = 0; i < 8; i++) {
          const p = (k: number): Vec3 => [Math.cos((k / 8) * Math.PI) * w, Math.sin((k / 8) * Math.PI) * h, z];
          stick(b, p(i), p(i + 1), 0.05);
        }
      });
      return true;
    case 'bell':
      // Under a little gallows on her afterdeck.
      b.at(translation(0, 0.06, 0), () => bellShape(b, 0.62));
      b.with({ color: PALETTE.trunk, pattern: PATTERN.planks, ink: 'gallows' }, () => {
        for (const s of [1, -1]) {
          stick(b, [s * 0.45, 0, -0.22], [s * 0.4, 0.95, 0], 0.07);
          stick(b, [s * 0.45, 0, 0.22], [s * 0.4, 0.95, 0], 0.07);
        }
        b.box([-0.48, 0.92, -0.05], [0.48, 1.02, 0.05]);
      });
      b.with({ color: C.rope, pattern: PATTERN.none, ink: 'fall' }, () => stick(b, [0, 0.68, 0], [0, 0.94, 0], 0.05));
      return true;
    case 'mines':
      b.with({ color: C.wood, pattern: PATTERN.planks, ink: 'rack' }, () => {
        b.box([-0.55, 0, -0.2], [0.55, 0.08, 0.2]);
        b.box([-0.55, 0.08, 0.14], [0.55, 0.22, 0.2]);
      });
      for (const x of [-0.32, 0.32]) b.at(translation(x, 0.3, 0), () => mineShape(b, 0.22));
      return true;
    case 'grapnel':
      // Its hook hung out over her rail, its line coiled inside.
      b.with({ color: C.iron, pattern: PATTERN.metal, ink: 'hook' }, () => {
        stick(b, [0.1, 0.24, 0], [0.14, -0.3, 0], 0.07);
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + 0.5, x = Math.cos(a), z = Math.sin(a);
          stick(b, [0.14, -0.3, 0], [0.14 + x * 0.2, -0.26, z * 0.2], 0.06);
          stick(b, [0.14 + x * 0.2, -0.26, z * 0.2], [0.14 + x * 0.27, -0.06, z * 0.27], 0.055);
        }
      });
      b.with({ color: C.rope, pattern: PATTERN.none, ink: 'line' }, () => {
        b.at(translation(-0.26, -0.08, 0), () => b.lathe([[0.2, 0], [0.24, 0.05], [0.2, 0.12], [0.1, 0.12], [0.08, 0.05], [0.1, 0]], { segments: 12 }));
        stick(b, [-0.1, 0, 0], [0.1, 0.24, 0], 0.05);
      });
      return true;
    case 'smoke':
      for (const [x, z] of [[0, 0.18], [0, -0.2]] as const) {
        b.with({ color: C.dark, pattern: PATTERN.metal, ink: 'pot' }, () => b.at(translation(x, 0, z), () => b.lathe([[0.1, 0], [0.18, 0.08], [0.18, 0.24], [0.11, 0.34], [0.12, 0.38]], { segments: 10 })));
        b.with({ color: '#d9d3cb', pattern: PATTERN.none, ink: 'cork' }, () => b.at(translation(x, 0.36, z), () => b.lathe([[0.1, 0], [0.1, 0.06], [0, 0.07]], { segments: 8 })));
      }
      return true;
    case 'decoy':
      // The raft on edge along her deck, its false sail rolled on it.
      b.with({ color: C.wood, pattern: PATTERN.planks, ink: 'logs' }, () => {
        for (let i = 0; i < 4; i++) b.at(compose(translation(-0.21 + i * 0.14, 0.08, -0.5), rotationX(Math.PI / 2)), () => b.lathe([[0, 0], [0.075, 0], [0.075, 1], [0, 1]], { segments: 8 }));
      });
      b.with({ color: C.cream, pattern: PATTERN.none, ink: 'false-sail' }, () => b.at(compose(translation(0, 0.24, -0.42), rotationX(Math.PI / 2)), () => b.lathe([[0, 0], [0.09, 0.02], [0.1, 0.42], [0.09, 0.82], [0, 0.84]], { segments: 9 })));
      b.with({ color: C.red, pattern: PATTERN.none, ink: 'lashing' }, () => {
        for (const z of [-0.25, 0.22]) b.box([-0.3, 0, z], [0.3, 0.05, z + 0.05]);
      });
      return true;
    case 'maiden':
      // A carved woman leaning out under her bowsprit, her hands folded, her hair gold, her dress running back into the stem.
      b.at(rotationX(0.5), () => {
        b.with({ color: C.sea, pattern: PATTERN.none, ink: 'dress' }, () => b.lathe([[0.05, -0.85], [0.17, -0.6], [0.2, -0.25], [0.14, 0], [0.19, 0.22], [0.13, 0.36], [0.06, 0.4]], { segments: 12 }));
        b.with({ color: C.gold, pattern: PATTERN.none, ink: 'sash' }, () => b.lathe([[0.14, -0.05], [0.165, -0.02], [0.165, 0.04], [0.14, 0.07]], { segments: 12 }));
        b.with({ color: C.skin, pattern: PATTERN.none, ink: 'face' }, () => {
          ball(b, 0, 0.52, 0.02, 0.125, 0.14, 0.125, 10, 8);
          for (const s of [1, -1]) stick(b, [s * 0.18, 0.24, 0.02], [s * 0.05, 0.1, 0.2], 0.075);
        });
        b.with({ color: C.gold, pattern: PATTERN.none, ink: 'hair' }, () => {
          ball(b, 0, 0.56, -0.05, 0.15, 0.15, 0.13, 10, 8);
          ball(b, 0, 0.3, -0.14, 0.13, 0.26, 0.08, 9, 7);
        });
      });
      return true;
    case 'rocket':
      b.with({ color: C.wood, pattern: PATTERN.planks, ink: 'trough' }, () => {
        b.box([-0.32, 0, -0.1], [0.32, 0.34, -0.04]);
        b.box([-0.32, 0, 0.04], [0.32, 0.24, 0.1]);
        b.box([-0.32, 0, -0.1], [0.32, 0.06, 0.1]);
      });
      for (const x of [-0.2, 0, 0.2]) {
        b.with({ color: C.red, pattern: PATTERN.none, ink: `rocket${x}` }, () => b.at(translation(x, 0.36, 0), () => b.lathe([[0.065, 0], [0.065, 0.32], [0.09, 0.32], [0, 0.52]], { segments: 9 })));
        b.with({ color: C.rope, pattern: PATTERN.none, ink: `stick${x}` }, () => stick(b, [x, 0.06, 0], [x, 0.4, 0], 0.035));
      }
      return true;
    default:
      return false;
  }
}

/** A piece drawn along her hull `h`; false: it is none of these. */
export function beltHullPiece(b: MeshBuilder, h: DressHull, id: string): boolean {
  const hb = h.halfBeam, fz = Math.sign(h.z(1, h.top(1)) - h.z(0, h.top(0))) || 1;
  if (id === 'oars') {
    const n = h.length > 5 ? 5 : h.length > 3.6 ? 4 : 3, from = 0.3, to = 0.68, long = Math.min(1.5, hb * 1.5 + 0.35);
    for (const s of [1, -1]) for (let i = 0; i < n; i++) {
      const t = from + ((to - from) * i) / (n - 1), y = h.top(t) * 0.82, x = h.outer(t, y), z = h.z(t, y);
      const a: Vec3 = [s * (x - 0.06), y + 0.05, z], c: Vec3 = [s * (x + long), 0.04, z - fz * 0.28];
      b.with({ color: C.wood, pattern: PATTERN.planks, ink: 'oars' }, () => stick(b, a, c, 0.045));
      const d: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], k = 0.26 / Math.hypot(...d);
      b.with({ color: i % 2 ? C.cream : C.red, pattern: PATTERN.none, ink: 'blades' }, () => {
        const p: Vec3 = [c[0] - d[0] * k, c[1] - d[1] * k, c[2] - d[2] * k], w = 0.075;
        const q: Vec3[] = [[p[0], p[1] + 0.012, p[2] - w], [c[0], c[1] + 0.012, c[2] - w], [c[0], c[1] + 0.012, c[2] + w], [p[0], p[1] + 0.012, p[2] + w]];
        flat(b, q, [0, 1, 0]);
        flat(b, q.map(([u, v, r]): Vec3 => [u, v - 0.024, r]), [0, -1, 0]);
      });
      b.with({ color: C.dark, pattern: PATTERN.metal, ink: 'locks' }, () => b.boxAt([s * x, y + 0.05, z], [0.08, 0.1, 0.08]));
    }
    return true;
  }
  if (id === 'ram') {
    // An iron beak from her stem at the water, strapped back along both her bows.
    const y = Math.max(0.05, h.top(1) * 0.14), z = h.z(1, y), long = Math.min(1, hb * 0.95), r = hb * 0.26;
    b.at(compose(translation(0, y, z - fz * r * 1.2), rotationX((fz * Math.PI) / 2)), () => b.with({ color: C.iron, pattern: PATTERN.metal, ink: 'beak' }, () => b.lathe([[r * 0.7, 0], [r, r * 0.6], [r * 0.82, long * 0.45], [r * 0.45, long * 0.85], [0, long + r]], { segments: 10 })));
    b.with({ color: C.dark, pattern: PATTERN.metal, ink: 'straps' }, () => {
      for (const s of [1, -1]) for (const up of [0.05, 0.2]) {
        const at = (t: number): Vec3 => [s * (h.outer(t, y + up * hb) + 0.03), y + up * hb, h.z(t, y + up * hb)];
        stick(b, at(0.985), at(0.93), 0.05);
        stick(b, at(0.93), at(0.86), 0.05);
      }
    });
    return true;
  }
  if (id === 'lanterns') {
    // Swags of cord from post to post along both rails, a coloured light hung in each and one on each post.
    const n = Math.max(4, Math.round(h.length * 1.1)), up = 0.3, r = Math.min(0.125, 0.07 + hb * 0.045);
    for (const s of [1, -1]) {
      const at = (t: number, y: number): Vec3 => [s * (h.outer(t, h.top(t)) - 0.02), h.top(t) + y, h.z(t, h.top(t))];
      for (let i = 0; i <= n; i++) {
        const t = 0.07 + (0.86 * i) / n, p = at(t, up);
        b.with({ color: PALETTE.trunk, pattern: PATTERN.none, ink: 'posts' }, () => stick(b, at(t, -0.05), p, 0.035));
        if (i === n) break;
        const m = 0.07 + (0.86 * (i + 0.5)) / n, low = at(m, up - 0.1), next = at(0.07 + (0.86 * (i + 1)) / n, up);
        b.with({ color: C.rope, pattern: PATTERN.none, ink: 'cord' }, () => {
          stick(b, p, low, 0.022);
          stick(b, low, next, 0.022);
        });
        b.with({ color: LIGHTS[(i + (s > 0 ? 0 : 2)) % LIGHTS.length]!, pattern: airborne(PATTERN.glow), ink: `light${i}${s}` }, () => ball(b, low[0], low[1] - r * 0.9, low[2], r, r * 1.15, r, 8, 6));
      }
    }
    return true;
  }
  return false;
}
