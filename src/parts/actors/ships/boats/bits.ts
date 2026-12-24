// What several of the Boatyard's boats carry (Sea 43): a rudder, a funnel, a wheelhouse, a coil of rope, a fender. Owner: Sea.

import { rotationZ, translation } from '@/core/mat4';
import { PATTERN, type ColorInput, type MeshBuilder } from '@/gen/mesh';
import { PALETTE, RAMPS } from '@/style/palette';
import { ball } from '../../kit';
import { stick } from '../../boats/hull';
import type { ShipHull } from '../hull';
import { prism } from '../kit';

/** A rudder hung on her stern post, from `low` up to her rail aft. */
export function rudder(b: MeshBuilder, hull: ShipHull, low: number, wide: number, color: ColorInput = RAMPS.wood[7]!): void {
  const z = (y: number): number => hull.z(0, y), top = hull.rail(0);
  b.with({ color, ink: 'rudder' }, () => prism(b, [[z(low) - wide, low], [z(low), low], [z(top), top], [z(top) - 0.06, top], [z(0.1) - wide * 0.9, 0.1]], () => 0.028));
}

/** A funnel at z, from y0 up to y1: its colour, a band round it, a dark mouth. */
export function funnel(b: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, color: ColorInput, band: ColorInput, ink: string): void {
  const h = y1 - y0;
  b.at(translation(x, 0, z), () => {
    b.with({ color, pattern: PATTERN.none, ink }, () => b.lathe([[r * 1.12, y0], [r, y0 + h * 0.12], [r, y1 - h * 0.34]], { segments: 14 }));
    b.with({ color: band, pattern: PATTERN.none, ink: `${ink}-band` }, () => b.lathe([[r * 1.06, y1 - h * 0.34], [r * 1.06, y1 - h * 0.2]], { segments: 14 }));
    b.with({ color: PALETTE.metal, pattern: PATTERN.none, ink: `${ink}-top` }, () => b.lathe([[r * 1.02, y1 - h * 0.2], [r * 1.02, y1 - 0.03], [r * 1.16, y1 - 0.03], [r * 1.16, y1], [r * 0.8, y1], [r * 0.75, y1 - 0.08], [0, y1 - 0.08]], { segments: 14 }));
  });
}

/** A wheelhouse: a box with lit windows all round under a roof that stands out past it. */
export function wheelhouse(b: MeshBuilder, o: { x?: number; z0: number; z1: number; w: number; y0: number; y1: number; wall: ColorInput; roof: ColorInput; ink: string }): void {
  const x = o.x ?? 0, h = o.y1 - o.y0;
  b.with({ color: o.wall, pattern: PATTERN.none, ink: o.ink }, () => b.box([x - o.w, o.y0, o.z0], [x + o.w, o.y1, o.z1], { skip: ['bottom'] }));
  b.with({ color: PALETTE.glass, pattern: PATTERN.glass, ink: `${o.ink}-glass` }, () => b.box([x - o.w - 0.008, o.y0 + h * 0.5, o.z0 + 0.05], [x + o.w + 0.008, o.y0 + h * 0.84, o.z1 + 0.008]));
  b.with({ color: o.roof, pattern: PATTERN.none, ink: `${o.ink}-roof` }, () => b.box([x - o.w - 0.06, o.y1, o.z0 - 0.06], [x + o.w + 0.06, o.y1 + 0.05, o.z1 + 0.09]));
}

/** A coil of rope lying at (x, y, z). */
export function coil(b: MeshBuilder, x: number, y: number, z: number, r: number, color: ColorInput = PALETTE.path, ink = 'coil'): void {
  b.with({ color, ink }, () => b.at(translation(x, y, z), () => b.lathe([[r, 0], [r, r * 0.4], [r * 0.5, r * 0.4], [r * 0.5, 0]], { segments: 10 })));
}

/** Fat fenders hung along both her sides at these stations. */
export function fenders(b: MeshBuilder, hull: ShipHull, ts: readonly number[], y: number, r: number, color: ColorInput = PALETTE.metal): void {
  b.with({ color, pattern: PATTERN.none, ink: 'fenders' }, () => {
    for (const s of [1, -1]) for (const t of ts) {
      b.at(translation(s * (hull.outer(t, y) + r * 0.3), y, hull.z(t, y)), () => b.at(rotationZ(Math.PI / 2), () => b.lathe([[r * 0.45, -r * 0.35], [r, -r * 0.35], [r, r * 0.35], [r * 0.45, r * 0.35]], { segments: 10 })));
    }
  });
}

/** A lamp on her side or on a post: a lit ball. */
export function lamp(b: MeshBuilder, x: number, y: number, z: number, r: number, ink: string): void {
  b.with({ color: PALETTE.yellow, pattern: PATTERN.glow, ink }, () => ball(b, x, y, z, r, r, r, 8, 5));
}

/** A cask on its end at (x, y, z). */
export function cask(b: MeshBuilder, x: number, y: number, z: number, r: number, h: number): void {
  b.at(translation(x, y, z), () => b.lathe([[r * 0.8, 0], [r, h * 0.5], [r * 0.8, h], [0, h]], { segments: 9 }));
}

/** A railing: posts and one bar through these points. */
export function railing(b: MeshBuilder, pts: readonly (readonly [number, number, number])[], h: number, color: ColorInput, ink: string): void {
  b.with({ color, ink }, () => {
    pts.forEach((p, i) => {
      stick(b, [p[0], p[1], p[2]], [p[0], p[1] + h, p[2]], 0.02);
      const q = pts[i + 1];
      // (Each run ends a hair past the next one's start: no two end faces lie in one place.)
      if (q) stick(b, [p[0], p[1] + h, p[2]], [q[0] + (q[0] - p[0]) * 0.006, q[1] + h, q[2] + (q[2] - p[2]) * 0.006], 0.022);
    });
  });
}
