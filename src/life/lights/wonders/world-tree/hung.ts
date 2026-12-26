// What hangs and shines about the World Tree (World 20): hollows lit within, lanterns, vines, ledges. Owner: World. Pure.

import { CELL_H } from '@/core/grid';
import { rand } from '@/core/rand';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { lump, tube } from '@/parts/ground/kit';
import { gardenMasses } from './leaves';
import { axis, C, deckOf, ledgeCells, LEDGES, LIMBS, rootLine, ROOTS, T, trunkR, type Limb, type P3 } from './shape';
import { boughLine, smooth } from './wood';

const unit = (a: P3): P3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const begun = (): MeshBuilder => new MeshBuilder({ ink: 'world-tree-hung' });

/** Where the bark is clear of boughs and roots, for a hollow: a bearing (degrees), a height, how big. Greatest first, no two near. */
function hollows(): [number, number, number][] {
  const lines = [...LIMBS.filter((l) => l.bud).map((l) => smooth(boughLine(l), 0.6)), ...ROOTS.map((r, k) => smooth(rootLine(r, k), 0.6))];
  const out: [number, number, number][] = [], at = (deg: number, y: number): P3 => { const [ax, az] = axis(y), a = (deg * Math.PI) / 180, R = trunkR(y); return [ax + Math.cos(a) * R, y, az + Math.sin(a) * R]; };
  for (const s of [1, 0.8, 0.62, 0.5]) for (let n = 0; n < 240 && out.length < 18; n++) {
    const deg = (n * 137.508) % 360, y = 11.5 + 19 * rand(3, n, 'hollow'), p = at(deg, y);
    if (LEDGES.some((l) => { const c = ledgeCells(l), e = c[c.length - 1]!, [x, , z] = T(e[0], 0, e[2]); return Math.hypot(p[0] - x, (p[1] - (l.y + 0.8) * CELL_H) * 0.8, p[2] - z) < 2.6; })) continue;
    if (out.some(([d, h, w]) => { const q = at(d, h); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 2.2 + s + w; })) continue;
    if (lines.every(({ pts, r }) => pts.every((q, i) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > r[i]! + 0.75 * s))) out.push([deg, y, s]);
  }
  return out;
}
/** The hollows: a lip of bark grown round each, dark within, a warm window in it with its bars. */
export function hollowsMesh(): MeshData {
  const b = begun();
  hollows().forEach(([deg, y, s], k) => {
    const a = (deg * Math.PI) / 180, [ax, az] = axis(y), R = trunkR(y) * 1.04 + 0.42 * s, out = unit([Math.cos(a), 0.06, Math.sin(a)]), side: P3 = [-Math.sin(a), 0, Math.cos(a)];
    const at = (u: number, v: number, w: number): P3 => [ax + out[0] * (R + w - (u * u * s * s) / (2 * R)) + side[0] * u * s, y + v * s, az + out[2] * (R + w - (u * u * s * s) / (2 * R)) + side[2] * u * s];
    const rim = Array.from({ length: 15 }, (_, i): P3 => { const q = (i / 14) * Math.PI * 2, w = 1 + 0.08 * Math.sin(q * 3 + k); return at(Math.cos(q) * 0.7 * w, Math.sin(q) * w * (Math.sin(q) > 0 ? 1.12 : 0.95), 0.02); });
    // (A knot the bark has grown round.)
    const m = at(0, 0, -1.25 * s);
    b.setPattern(airborne(PATTERN.bark)).setInk(`knot${k}`).setColor([176, 134, 96]);
    lump(b, m[0], m[1], m[2], 1.15 * s, 1.5 * s, 1.15 * s, { seg: 12, rings: 8 });
    b.setPattern(airborne(PATTERN.bark)).setInk(`lip${k}`).setColor([196, 156, 112]);
    tube(b, rim, 0.2 * s + 0.05, { seg: 6 });
    const pane = (h: number, w: number, z: number, color: [number, number, number], pattern: number, ink: string): void => {
      b.setPattern(airborne(pattern as typeof PATTERN.none)).setInk(ink).setColor(color);
      const pts = Array.from({ length: 12 }, (_, i): P3 => { const q = (i / 12) * Math.PI * 2; return at(-Math.cos(q) * w, Math.sin(q) * h, z); }), mid = at(0, 0, z);
      for (let i = 0; i < 12; i++) b.tri(mid, pts[i]!, pts[(i + 1) % 12]!, { normals: [out, out, out] });
    };
    pane(1, 0.72, 0.03, [84, 58, 48], PATTERN.none, `dark${k}`);
    pane(0.66, 0.44, 0.07, [255, 214, 128], PATTERN.glow, `pane${k}`);
    b.setPattern(airborne(PATTERN.none)).setInk(`bars${k}`).setColor([112, 76, 56]);
    tube(b, [at(0, -0.68, 0.1), at(0, 0.68, 0.1)], 0.05 * s + 0.015, { seg: 4 });
    tube(b, [at(-0.45, 0.05, 0.1), at(0.45, 0.05, 0.1)], 0.05 * s + 0.015, { seg: 4 });
  });
  return b.build();
}

/** The ledge a home round the trunk stands on: a great bracket mushroom, level on top. */
export function ledgeMesh(l: (typeof LEDGES)[number], k: number): MeshData {
  const b = begun(), cells = ledgeCells(l), end = cells[cells.length - 1]!, [x, y, z] = T(end[0], l.y, end[2]), a = Math.atan2(z, x), [ix, iz] = [Math.cos(a) * 0.55, Math.sin(a) * 0.55];
  const cx = x - ix, cz = z - iz;
  b.setPattern(airborne(PATTERN.none)).setInk(`shelf${k}`);
  b.at([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, cx, y, cz, 1], () => {
    b.with({ color: [232, 206, 160] }, () => b.lathe([[0.25, -1.05], [0.8, -0.62], [1.42, -0.24]], { segments: 18 }));
    b.with({ color: [206, 146, 92], ink: `rim${k}` }, () => b.lathe([[1.42, -0.24], [1.5, -0.12], [1.42, -0.02]], { segments: 18 }));
    b.with({ color: [222, 172, 112], ink: `top${k}` }, () => b.lathe([[1.42, -0.02], [0, 0.0]], { segments: 18 }));
  });
  return b.build();
}

/** What hangs under a garden: vines with their leaves, and a lantern or two. */
export function vinesMesh(l: Limb, k: number): MeshData {
  const b = begun(), masses = gardenMasses(l, k), [cx, , cz] = deckOf(l), n = [0, 0, 2, 4, 7, 10][l.r]!;
  const under = (x: number, z: number): number => {
    let y = Infinity;
    for (const m of masses) { const q = 1 - ((x - m.x) / m.w) ** 2 - ((z - m.z) / m.w) ** 2; if (q > 0.03) y = Math.min(y, m.y - m.h * Math.sqrt(q)); }
    return y;
  };
  for (let i = 0; i < n; i++) {
    const a = ((i + rand(k, i, 'va') * 0.7) / n) * Math.PI * 2, far = l.r * (0.5 + 0.55 * rand(k, i, 'vr')), x = cx - C + Math.cos(a) * far, z = cz - C + Math.sin(a) * far, y = under(x, z);
    if (y === Infinity) continue;
    const lamp = i % 3 === 1, long = lamp ? 0.7 + rand(k, i, 'vl') * 0.8 : 1.4 + rand(k, i, 'vl') * (1 + l.r * 0.55);
    const pts = Array.from({ length: 5 }, (_, j): P3 => { const t = j / 4; return [x + 0.16 * Math.sin(t * 5 + i), y + 0.35 - (long + 0.35) * t, z + 0.16 * Math.cos(t * 4 + i * 2)]; });
    b.setPattern(airborne(PATTERN.none)).setSway((_x, q) => 0.5 * Math.min(1, Math.max(0, (y - q) / 3)));
    b.setInk(`vine${i}`).setColor(lamp ? [122, 88, 66] : [110, 146, 84]);
    tube(b, pts, lamp ? 0.035 : 0.055, { seg: 4 });
    const e = pts[4]!;
    if (lamp) {
      b.setPattern(airborne(PATTERN.glow)).setInk(`lamp${i}`).setColor([255, 206, 112]);
      lump(b, e[0], e[1] - 0.2, e[2], 0.24, 0.3, 0.24, { seg: 8, rings: 5 });
      b.setPattern(airborne(PATTERN.none)).setInk(`cap${i}`).setColor([148, 92, 66]);
      lump(b, e[0], e[1] + 0.04, e[2], 0.17, 0.08, 0.17, { seg: 8, rings: 3 });
    } else for (let j = 0; j < Math.floor(long / 0.42); j++) {
      const t = (j + 0.6) / (long / 0.42), q = pts[Math.min(3, Math.floor(t * 4))]!, s = 0.2 * (1.15 - t * 0.6), w = j * 2.4;
      b.setInk(`vine${i}`).setColor(j % 2 ? [134, 182, 98] : [156, 200, 112]);
      lump(b, q[0] + Math.cos(w) * 0.13, y - long * t, q[2] + Math.sin(w) * 0.13, s, s * 0.8, s, { seg: 6, rings: 3 });
    }
  }
  return b.build();
}
