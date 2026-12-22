// A settlement's charter as it is seen (Home 18, part 2): a tall standard by its first big building, and a pennant of the
// same cloth on every roof. Undyed cloth till one is chosen; then
//
//   timber   green, a pale fir on it
//   trade    red, a gold coin on it
//   harbour  blue, a pale anchor on it
//
// Frames: the standard's foot at the origin, its cloth facing +Z and −Z; the pennant's pole up from the origin, flying +X.
// Owner: Home.

import { translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { stick } from '@/parts/actors/boats/hull';
import { ball, TAU } from '@/parts/monuments/kit';
import { PALETTE, RAMPS } from '@/style/palette';
import { cached } from './art';

export type CharterCloth = 'timber' | 'trade' | 'harbour' | 'none';
export const CLOTH: Readonly<Record<CharterCloth, string>> = { timber: '#5f9d58', trade: PALETTE.red, harbour: '#4f7fc4', none: PALETTE.white };
const PALE = '#fff6dc';
const GOLD = '#f2c14e';

/** The standard's height, and its cloth's size. */
export const STANDARD = { top: 3.1, w: 1.05, h: 1.42 } as const;

/** A flat shape on both faces of the cloth, at `z` out from it. */
function both(b: MeshBuilder, pts: readonly (readonly [number, number])[], y: (p: readonly [number, number]) => Vec3, back: (p: readonly [number, number]) => Vec3): void {
  b.polygon(pts.map(y));
  b.polygon([...pts].reverse().map(back));
}

export function standardMesh(cloth: CharterCloth): MeshData {
  return cached(`charter-standard-${cloth}`, () => {
    const b = new MeshBuilder({ ink: 'charter-standard' });
    const { top, w, h } = STANDARD, y1 = top - 0.22;
    b.with({ color: PALETTE.stoneShade, pattern: PATTERN.stone, ink: 'foot' }, () => {
      b.boxAt([0, 0, 0], [0.5, 0.14, 0.5], { skip: ['bottom'] });
      b.boxAt([0, 0.14, 0], [0.32, 0.14, 0.32], { skip: ['bottom'] });
    });
    b.with({ color: RAMPS.wood[4]!, pattern: PATTERN.none, ink: 'pole' }, () => {
      b.lathe([[0.05, 0.28], [0.035, top]], { segments: 8, capTop: true });
      stick(b, [-w / 2 - 0.09, y1, 0.07], [w / 2 + 0.09, y1, 0.07], 0.05);
    });
    b.with({ color: PALETTE.yellow, pattern: PATTERN.none, ink: 'ball' }, () => {
      ball(b, 0, top + 0.05, 0, 0.085);
      for (const s of [1, -1]) ball(b, s * (w / 2 + 0.11), y1, 0.07, 0.045);
    });
    // The cloth: hung from the bar in soft folds, its foot cut in three tails, a band along its top.
    const n = 8, z = 0.1;
    const fold = (x: number, y: number): number => z + 0.035 * Math.sin((x / w) * TAU * 1.5 + 0.6) * ((y1 - y) / h);
    const foot = (u: number): number => y1 - h - 0.2 * Math.abs(Math.sin(u * Math.PI * 2 - Math.PI / 2)) * (Math.abs(u - 0.5) < 0.26 ? 1.25 : 1);
    const field = CLOTH[cloth], band = cloth === 'none' ? PALETTE.stoneShade : cloth === 'trade' ? GOLD : PALE;
    b.with({ pattern: PATTERN.cloth, ink: 'cloth', color: field }, () => {
      b.setSway((_x, y) => Math.max(0, (y1 - y) / h) * 0.2);
      const rows = [0, 0.12, 0.55, 1];
      for (let i = 0; i < n; i++)
        for (let r = 0; r + 1 < rows.length; r++) {
          const u0 = i / n, u1 = (i + 1) / n, x0 = (u0 - 0.5) * w, x1 = (u1 - 0.5) * w;
          const yy = (u: number, v: number): number => y1 + (foot(u) - y1) * v;
          const p = (u: number, x: number, v: number, s: number): Vec3 => [x, yy(u, v), fold(x, yy(u, v)) + s * 0.006];
          b.with({ color: r === 0 ? band : field }, () => {
            b.quad(p(u0, x0, rows[r + 1]!, 1), p(u1, x1, rows[r + 1]!, 1), p(u1, x1, rows[r]!, 1), p(u0, x0, rows[r]!, 1));
            b.quad(p(u0, x0, rows[r]!, -1), p(u1, x1, rows[r]!, -1), p(u1, x1, rows[r + 1]!, -1), p(u0, x0, rows[r + 1]!, -1));
          });
        }
      const cy = y1 - h * 0.56;
      const at = (s: number, lift: number) => (q: readonly [number, number]): Vec3 => [q[0], cy + q[1], fold(q[0], cy + q[1]) + s * lift];
      const put = (pts: readonly (readonly [number, number])[], color: string, lift = 0.02): void => void b.with({ color, ink: `mark-${lift}` }, () => both(b, pts, at(1, lift), at(-1, lift)));
      const disc = (r: number, k = 14): [number, number][] => Array.from({ length: k }, (_v, i) => [r * Math.cos((i / k) * TAU), r * Math.sin((i / k) * TAU)]);
      if (cloth === 'timber') {
        put([[-0.05, -0.42], [0.05, -0.42], [0.05, -0.24], [-0.05, -0.24]], PALE);
        for (const [y, r, up] of [[-0.26, 0.31, 0.3], [-0.06, 0.24, 0.27], [0.12, 0.17, 0.25]] as const) put([[-r, y], [r, y], [0, y + up]], PALE, 0.02 + y * 0.004);
      } else if (cloth === 'trade') {
        put(disc(0.3, 18), GOLD);
        put(disc(0.22, 18), '#ffdf83', 0.028);
        put([[-0.035, -0.13], [0.035, -0.13], [0.035, 0.13], [-0.035, 0.13]], '#c9922e', 0.036);
      } else if (cloth === 'harbour') {
        put([[-0.035, -0.32], [0.035, -0.32], [0.035, 0.2], [-0.035, 0.2]], PALE);
        put([[-0.17, 0.07], [0.17, 0.07], [0.17, 0.14], [-0.17, 0.14]], PALE, 0.022);
        put(disc(0.09).map(([x, y]) => [x, y + 0.27]), PALE, 0.022);
        put(disc(0.045).map(([x, y]) => [x, y + 0.27]), field, 0.03);
        const arm = (a: number, r: number): [number, number] => [r * Math.sin(a), -0.06 - r * Math.cos(a)];
        for (let i = 0; i < 8; i++) {
          const a0 = -1.25 + (i / 8) * 2.5, a1 = -1.25 + ((i + 1) / 8) * 2.5;
          put([arm(a0, 0.32), arm(a1, 0.32), arm(a1, 0.25), arm(a0, 0.25)], PALE, 0.024);
        }
        for (const s of [1, -1]) {
          const t: [number, number][] = [[s * 0.38, -0.14], [s * 0.2, -0.14], [s * 0.3, 0.05]];
          put(s > 0 ? t.reverse() : t, PALE, 0.026);
        }
      }
      b.setSway(0);
    });
    return b.build();
  });
}

/** A roof's pennant: a thin pole and a swallow-tailed streamer. */
export function pennantMesh(cloth: CharterCloth): MeshData {
  return cached(`charter-pennant-${cloth}`, () => {
    const b = new MeshBuilder({ ink: 'charter-pennant' });
    const H = 0.78, L = 0.62, T = 0.32, n = 6;
    b.at(translation(0, -0.25, 0), () => b.with({ color: PALETTE.white, pattern: PATTERN.none, ink: 'pole' }, () => b.lathe([[0.022, 0], [0.016, H + 0.25]], { segments: 6 })));
    b.with({ color: PALETTE.yellow, pattern: PATTERN.none, ink: 'pole-ball' }, () => ball(b, 0, H + 0.02, 0, 0.035));
    const field = CLOTH[cloth], band = cloth === 'trade' ? GOLD : cloth === 'none' ? PALETTE.stoneShade : PALE;
    b.with({ pattern: PATTERN.cloth, ink: 'pennant', color: field }, () => {
      b.setSway((x) => Math.min(1, Math.max(0, x / L)) * 0.35);
      const p = (t: number, v: number, s: number): Vec3 => [t * L + 0.015, H - 0.03 - (0.5 + (v - 0.5) * (1 - 0.45 * t)) * T - t * t * 0.05, Math.sin(t * 5) * 0.04 * t + s * 0.005];
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n;
        b.with({ color: i === 0 ? band : field }, () => {
          b.quad(p(t0, 1, 1), p(t1, 1, 1), p(t1, 0, 1), p(t0, 0, 1));
          b.quad(p(t0, 0, -1), p(t1, 0, -1), p(t1, 1, -1), p(t0, 1, -1));
        });
      }
      b.setSway(0);
    });
    return b.build();
  });
}
