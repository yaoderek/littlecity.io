// The Sirens' Shell (Sea 55): fitted, she is a little of what they were. A great conch lies on her foredeck, its rose mouth open over her
// stem; a wing is folded back along each of her sides, dark at its quills and pale at its tips; coral stands along her rail, pearls under
// it; pearl and rose, her sails the colour of the inside of a shell.
import type { Vec3 } from '@/core/mat4';
import { PATTERN, type MeshBuilder } from '@/gen/mesh';
import { mixColor } from '@/parts/ground/kit';
import type { ShipRig } from '../rig';
import type { ItemDrawing } from './define';
import { blade, lump, pick, railAt, sideAt, tube } from './kit';

const SHELL = '#f3e2cc', BAND = '#d9a58c', LIP = '#f6b7ae', THROAT = '#c9606c', PEARL = '#fdf6ee', CORAL = '#e5705f', QUILL = '#4b4677', VANE = '#8d86bd', TIP = '#e4dcf0', ROSE = '#c98791', SEA = '#4f8f93';

const sizeOf = (rig: ShipRig): number => Math.min(1.5, rig.spec.length / 6);
/** The shell's mouth, in her frame: where the call goes out. */
export function shellPoint(rig: ShipRig): Vec3 {
  const h = rig.hull, q = sizeOf(rig), y = h.rail(1);
  return [0, y + 1.12 * q, h.z(1, y) + 0.62 * q];
}

/** The conch, its mouth's middle at `p`, open toward +Z and a little up; `s` its size (about 2 long). */
export function drawShell(b: MeshBuilder, p: Vec3, s: number): void {
  // Its axis runs aft and down from the mouth; the whorls go round it, each smaller than the last, to a point.
  const at = (along: number, r: number, a: number): Vec3 => {
    const back = -along, x = Math.cos(a) * r, y = Math.sin(a) * r;
    return [p[0] + x * s, p[1] + (y * 0.95 + back * 0.32) * s, p[2] + (back * 0.95 - y * 0.32) * s];
  };
  const put = (color: string, ink: string, run: () => void): void => void b.with({ color, pattern: PATTERN.none, ink }, run);
  const turns = 3.4, n = 44, whorl: Vec3[] = [], wide: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, k = Math.exp(-2.5 * u);
    whorl.push(at(0.42 + 1.55 * u ** 0.8, 0.3 * k, -Math.PI / 2 - u * turns * Math.PI * 2));
    wide.push((0.44 * k + 0.012) * s);
  }
  put(SHELL, 'conch', () => tube(b, whorl, wide, { seg: 11, capEnd: true }));
  // A row of blunt horns on the shoulder of the first turns, and a rose band beside them.
  for (let i = 0; i < 11; i++) {
    const u = (i + 0.6) / 24, k = Math.exp(-2.5 * u), a = -Math.PI / 2 - u * turns * Math.PI * 2, out = 0.3 * k + 0.4 * k, from = at(0.42 + 1.55 * u ** 0.8, out * 0.92, a), to = at(0.36 + 1.55 * u ** 0.8, out + 0.24 * k, a);
    put(i % 2 ? BAND : SHELL, `horn${i % 2}`, () => tube(b, [from, to], [0.12 * k * s, 0.015 * s], { seg: 7, capEnd: true }));
  }
  // The mouth: a wide lip rolled back, waved at its edge, rose within and dark at the throat.
  const m = 32, rim: Vec3[] = [], inner: Vec3[] = [];
  for (let i = 0; i <= m; i++) {
    const a = (i / m) * Math.PI * 2, w = 0.62 + 0.05 * Math.sin(a * 5) + 0.14 * Math.max(0, Math.cos(a + 0.6));
    rim.push(at(-0.02 + 0.05 * Math.sin(a * 5 + 1), w, a));
    inner.push(at(0.3, 0.4, a));
  }
  put(LIP, 'lip', () => tube(b, rim, 0.07 * s, { seg: 7 }));
  const face: Vec3 = [0, 0.3, 0.95];
  for (let i = 0; i < m; i++) {
    put(LIP, 'mouth', () => b.quad(rim[i]!, rim[i + 1]!, inner[i + 1]!, inner[i]!, { normals: [face, face, face, face], edge: [0.6, 0.6, 0, 0] }));
    put(SHELL, 'cup', () => b.quad(inner[i]!, inner[i + 1]!, rim[i + 1]!, rim[i]!, { edge: [0, 0, 0.6, 0.6] }));
  }
  const throat = at(0.24, 0, 0);
  put(THROAT, 'throat', () => lump(b, throat[0], throat[1], throat[2], 0.46 * s, 0.44 * s, 0.12 * s, { seg: 18, rings: 6 }));
}

function hull(b: MeshBuilder, rig: ShipRig): void {
  const h = rig.hull, long = rig.spec.length, q = sizeOf(rig), y1 = h.rail(1), z1 = h.z(1, y1), mouth = shellPoint(rig);
  drawShell(b, mouth, 0.98 * q);
  // What it lies on: a bed of coral over her stemhead.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, foot: Vec3 = [Math.cos(a) * 0.34 * q, y1 - 0.12, z1 - 0.35 * q + Math.sin(a) * 0.46 * q], tall = (0.34 + 0.24 * pick(i, 2)) * q;
    const out = (up: number, far: number, aside: number): Vec3 => [foot[0] + Math.cos(a) * far * q - Math.sin(a) * aside * q, foot[1] + up, foot[2] + Math.sin(a) * far * q + Math.cos(a) * aside * q];
    b.with({ color: i % 3 ? CORAL : LIP, pattern: PATTERN.none, ink: `coral${i % 2}` }, () => {
      tube(b, [foot, out(tall * 0.5, 0.05, 0.03), out(tall, 0.16, -0.04)], [0.09 * q, 0.065 * q, 0.035 * q], { seg: 7, capEnd: true });
      for (const side of [-1, 1]) tube(b, [out(tall * 0.4, 0.04, 0.02), out(tall * 0.62, 0.1, side * 0.13), out(tall * (0.9 + 0.2 * pick(i, side + 4)), 0.14, side * 0.2)], [0.055 * q, 0.045 * q, 0.025 * q], { seg: 6, capEnd: true });
    });
  }
  for (const s of [1, -1]) {
    // A wing folded back along her: three rows of feathers from her shoulder aft, the longest lowest and last.
    for (const [row, [n, from, step, len, wide, up]] of ([[7, 0.8, 0.07, 0.3, 0.2, 0.42], [7, 0.84, 0.062, 0.21, 0.17, 0.62], [6, 0.87, 0.055, 0.13, 0.15, 0.82]] as const).entries())
      for (let i = 0; i < n; i++) {
        const t = from - i * step, rise = (0.1 + 0.05 * i) * q, pts: Vec3[] = [], w: number[] = [];
        for (let j = 0; j <= 4; j++) {
          const u = j / 4, tt = Math.max(0.04, t - len * u), e = sideAt(h, tt, h.rail(tt) * up, s, (0.05 + 0.035 * row + 0.012 * (i % 2) + 0.16 * u * u) * q);
          pts.push([e[0], e[1] + rise * u ** 1.5, e[2]]);
          w.push(wide * q * [0.5, 0.95, 1, 0.8, 0.12][j]!);
        }
        b.with({ color: [i > 4 ? TIP : VANE, mixColor(VANE, TIP, 0.45), QUILL][row]!, pattern: PATTERN.none, ink: `wing${row}${i % 2}` }, () => blade(b, pts, w, [s, 0.15, 0]));
      }
    // Pearls under her rail, sprigs of coral on it.
    const pearls = Math.round(long * 1.4);
    for (let i = 0; i < pearls; i++) {
      const p = railAt(h, 0.06 + (0.8 * i) / (pearls - 1), s, -0.12 * q, 0.03), k = 0.062 * q;
      b.with({ color: PEARL, pattern: PATTERN.none, ink: 'pearl' }, () => lump(b, p[0], p[1], p[2], k, k, k, { seg: 8, rings: 5 }));
    }
    for (let i = 0; i < Math.round(long * 0.7); i++) {
      const p = railAt(h, 0.07 + (0.5 * i) / (long * 0.7), s, 0, 0), tall = (0.2 + 0.16 * pick(i, s + 3)) * q;
      b.with({ color: i % 3 ? CORAL : LIP, pattern: PATTERN.none, ink: 'sprig' }, () => {
        for (const side of [-1, 0, 1]) tube(b, [p, [p[0] + s * 0.03, p[1] + tall * 0.5, p[2] + side * tall * 0.3], [p[0] + s * 0.05, p[1] + tall * (side ? 0.8 : 1.1), p[2] + side * tall * 0.55]], [0.045 * q, 0.035 * q, 0.02 * q], { seg: 6, capEnd: true });
      });
    }
  }
}

export const sirensShell: ItemDrawing = {
  livery: (her) => ({ ...her, bottom: SEA, boot: ROSE, hull: '#efe1d4', upper: ROSE, wale: BAND, rail: PEARL, deck: '#d8bfa6', bulkhead: '#e2c4bb', port: '#5a4668', trim: '#e8c069', spar: '#a87f74', rope: '#6d5a66', cloth: '#f1dfe4', emblem: ROSE, seam: '#cfa9b5', mark: 2, lid: LIP, band: VANE, strake: null }),
  tint(c, glow) {
    if (glow) return c;
    const l = Math.min(1, (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 235);
    return mixColor(c, mixColor('#5b4a68', '#f6e6dc', l), 0.55);
  },
  hull,
  sweep: 'up',
};
