// The Sky Anchor (Fighting 33), from the Floating Isles: fitted, she belongs to the sky. White and sky blue with gilt, sails striped like
// a summer awning, clouds clinging all along her water line and heaped at her stem and stern, gilt wings spread from her bows, a gilt
// sun turning at each masthead, bunting from mast to mast; and amidships a great gilt winch, the chain going up from it to the isle
// that rides over her (it flies, so it is drawn apart: src/life/lights/fighting/wonder-gifts/floating-isles; `winchAt`: the chain's foot).

import { compose, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { PATTERN, type MeshBuilder } from '@/gen/mesh';
import { mixColor } from '@/parts/ground/kit';
import { prism } from '../kit';
import { onMast, type ShipRig } from '../rig';
import type { ItemDrawing } from './define';
import { hung, lump, pick, railAt, sideAt, tube } from './kit';

const SKY = '#79bdea', DEEP = '#3f86bd', PALE = '#dcecf5', WHITE = '#fdfaf1', GOLD = '#eab84c', GOLD_DARK = '#c98f35', IRON = '#5b5760', CLOUD = '#ffffff', CLOUD_LOW = '#d9ebf7', RED = '#e2705a';

/** Where the winch stands along her, and its size, by kind. */
const WINCH: Readonly<Record<string, { z: number; size: number }>> = {
  cog: { z: -0.5, size: 0.95 },
  pathfinder: { z: -0.75, size: 0.72 },
  frigate: { z: -0.72, size: 1.1 },
  galleon: { z: -0.64, size: 1.05 },
  ironclad: { z: -2.72, size: 1.15 },
};
/** The drum's middle in her frame: the isle's chain goes up from here. */
export function winchAt(rig: ShipRig): { y: number; z: number; size: number } {
  const w = WINCH[rig.kind] ?? WINCH.cog!;
  return { y: rig.hull.deck(rig.hull.t(w.z)) + 0.46 * w.size, z: w.z, size: w.size };
}

/** The isle ship's own winch: a painted cradle, two gilt wheels with handles, a drum with the chain laid on it in turns. */
function winch(b: MeshBuilder, rig: ShipRig): void {
  const { y, z, size: q } = winchAt(rig), y0 = y - 0.46 * q;
  b.with({ color: WHITE, pattern: PATTERN.none, ink: 'winch-bed' }, () => b.boxAt([0, y0 - 0.02, z], [1.02 * q, 0.09, 1.0 * q], { skip: ['bottom'] }));
  for (const s of [1, -1]) {
    b.with({ color: DEEP, pattern: PATTERN.none, ink: 'winch-cheek' }, () => b.at(translation(s * 0.38 * q, 0, z), () => prism(b, [[-0.42 * q, y0 + 0.05], [0.42 * q, y0 + 0.05], [0.16 * q, y + 0.17 * q], [-0.16 * q, y + 0.17 * q]], () => 0.05)));
    b.with({ color: GOLD, pattern: PATTERN.none, ink: 'winch-wheel' }, () => {
      const c: Vec3 = [s * 0.52 * q, y, z], on = (r: number, a: number): Vec3 => [c[0], c[1] + r * q * Math.sin(a), c[2] + r * q * Math.cos(a)];
      for (let i = 0; i < 12; i++) tube(b, [on(0.3, (i / 6) * Math.PI), on(0.3, ((i + 1) / 6) * Math.PI)], 0.04, { seg: 5 });
      for (let i = 0; i < 6; i++) tube(b, [c, on(0.43, (i / 3) * Math.PI)], 0.028, { seg: 5, capEnd: true });
    });
  }
  b.at(compose(translation(0, y, z), rotationZ(Math.PI / 2)), () => {
    b.with({ color: '#a9774c', pattern: PATTERN.none, ink: 'drum' }, () => b.lathe([[0.17 * q, -0.34 * q], [0.17 * q, 0.34 * q]], { segments: 12 }));
    b.with({ color: IRON, pattern: PATTERN.none, ink: 'turns' }, () => { for (let i = 0; i < 6; i++) b.lathe([[0.16, -0.27 + i * 0.1], [0.24, -0.22 + i * 0.1], [0.16, -0.17 + i * 0.1]].map(([r, h]) => [r! * q, h! * q] as [number, number]), { segments: 12 }); });
  });
}

/** A heap of cloud: round masses, bluish underneath. */
function cloud(b: MeshBuilder, p: Vec3, r: number, ink: string, seed: number): void {
  b.with({ color: CLOUD_LOW, pattern: PATTERN.none, ink: `${ink}-low` }, () => lump(b, p[0], p[1] - r * 0.3, p[2], r * 1.15, r * 0.6, r * 1.25, { seg: 9, rings: 5, twist: seed }));
  b.with({ color: CLOUD, pattern: PATTERN.none, ink }, () => {
    lump(b, p[0], p[1] + r * 0.12, p[2], r * 0.92, r * 0.86, r, { seg: 9, rings: 6, twist: seed });
    for (const d of [1, -1]) { const q = r * (0.5 + 0.25 * pick(seed, d + 2)); lump(b, p[0] * (1 + 0.04 * d), p[1] - r * 0.05, p[2] + d * r * 0.95, q, q * 0.86, q, { seg: 8, rings: 5, twist: seed + d }); }
  });
}

/** A wing folded back along her bow: three rows of gilt-edged feathers, longest above. */
function wing(b: MeshBuilder, rig: ShipRig, s: number): void {
  const h = rig.hull, long = Math.min(1.9, rig.spec.length * 0.27), root = railAt(h, 0.9, s, 0.02, 0.02);
  ([[0, 1, 0.52, WHITE], [1, 0.76, 0.32, SKY], [2, 0.5, 0.15, GOLD]] as const).forEach(([row, share, up, c]) => {
    for (let i = 0; i < 6 - row; i++) {
      const a = up + 0.17 * (5 - row - i) * 0.55, l = long * share * (1 - 0.1 * i), o = 0.05 + 0.03 * row;
      const tip: Vec3 = [root[0] + s * (0.42 + 0.16 * share) * l * 0.62, root[1] + Math.sin(a) * l * 0.92, root[2] - Math.cos(a) * l * 0.86 - i * 0.03], mid: Vec3 = [root[0] + s * (0.3 * l * 0.6 + o), root[1] + Math.sin(a) * l * 0.62, root[2] - Math.cos(a) * l * 0.4];
      b.with({ color: i % 2 && row < 2 ? mixColor(c, PALE, 0.55) : c, pattern: PATTERN.none, ink: `wing${row}${i % 2}` }, () => tube(b, [[root[0] + s * o * 0.6, root[1] - 0.05 * i, root[2]], mid, tip], [0.05, 0.1 - 0.012 * row, 0.028], { seg: 6, capEnd: true }));
    }
  });
  b.with({ color: GOLD, pattern: PATTERN.none, ink: 'wing-root' }, () => lump(b, root[0] + s * 0.05, root[1] - 0.05, root[2] + 0.02, 0.13, 0.16, 0.16, { seg: 8, rings: 5 }));
}

function hull(b: MeshBuilder, rig: ShipRig): void {
  const h = rig.hull, len = rig.spec.length;
  winch(b, rig);
  // Cloud along her water line, thick at her ends, and a curl of it under her stem.
  const n = Math.round(len * 1.55);
  for (const s of [1, -1]) for (let i = 0; i <= n; i++) {
    const t = 0.02 + (0.95 * i) / n, end = Math.abs(t - 0.5) * 2, r = (0.17 + 0.1 * pick(i, s + 3) + 0.13 * end ** 3) * (len > 8 ? 1.25 : 1);
    cloud(b, sideAt(h, t, 0.05 + 0.05 * pick(i, s + 5), s, 0.03), r, `cloud${i % 3}`, i + s);
  }
  cloud(b, [0, 0.1, h.z(1, 0.1) + 0.12], 0.34, 'cloud-bow', 3);
  cloud(b, [0, 0.14, h.z(0, 0.1) - 0.16], 0.36, 'cloud-aft', 5);
  for (const s of [1, -1]) wing(b, rig, s);
  // A gilt sun at each masthead, its rays round it, and bunting from head to head and down to her ends.
  const heads: Vec3[] = [];
  rig.masts.forEach((m, k) => {
    const p = onMast(m, m.head + 0.16), r = 0.2;
    heads.push(onMast(m, m.head - 0.05));
    b.with({ color: GOLD, pattern: PATTERN.none, ink: `sun${k}` }, () => lump(b, p[0], p[1], p[2], r, r, 0.08, { seg: 12, rings: 6 }));
    b.with({ color: GOLD_DARK, pattern: PATTERN.none, ink: `rays${k}` }, () => { for (let i = 0; i < 10; i++) { const a = (i / 5) * Math.PI, c = Math.cos(a), d = Math.sin(a), l = i % 2 ? 1.5 : 1.85; tube(b, [[p[0] + c * r * 0.9, p[1] + d * r * 0.9, p[2]], [p[0] + c * r * l, p[1] + d * r * l, p[2]]], [0.045, 0.008], { seg: 5 }); } });
  });
  const way: Vec3[] = [[0, h.rail(1) + 0.15, h.z(1, h.rail(1)) + 0.05], ...[...heads].sort((a, c) => c[2] - a[2]), [0, h.rail(0) + 0.35, h.z(0, h.rail(0)) + 0.02]];
  for (let i = 0; i + 1 < way.length; i++) {
    const a = way[i]!, c = way[i + 1]!, d = Math.hypot(a[1] - c[1], a[2] - c[2]), m = Math.max(3, Math.round(d / 0.34)), pts = hung(a, c, d * 0.09, m);
    b.with({ color: WHITE, pattern: PATTERN.none, ink: 'bunting-line' }, () => tube(b, pts, 0.014, { seg: 4 }));
    for (let j = 0; j < m; j++) {
      const p = pts[j]!, q = pts[j + 1]!, low: Vec3 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.26, (p[2] + q[2]) / 2];
      b.with({ color: [SKY, WHITE, GOLD, RED][j % 4]!, pattern: PATTERN.none, ink: `flag${j % 4}`, sway: (_x, y) => Math.max(0, p[1] - y) * 0.5 }, () => { b.tri(p, low, q); b.tri(q, low, p); });
    }
  }
}

export const skyAnchor: ItemDrawing = {
  livery: (her) => ({ ...her, bottom: PALE, boot: SKY, hull: WHITE, upper: SKY, wale: GOLD, rail: WHITE, deck: '#e6eef0', bulkhead: WHITE, port: DEEP, trim: GOLD, spar: '#e9d9b6', rope: '#8aa0b0', cloth: SKY, emblem: WHITE, seam: '#4c93c4', mark: 2, lid: GOLD, band: WHITE, strake: null }),
  // (Whatever else is aboard goes pale: darks to a deep sky blue, warm bright things stay as they are.)
  tint(c, glow) {
    if (glow) return c;
    const [r, g, bl] = c, hi = Math.max(r, g, bl), lo = Math.min(r, g, bl), l = (0.3 * r + 0.59 * g + 0.11 * bl) / 255;
    if (hi - lo > 90) return c;
    return l < 0.35 ? mixColor(c, DEEP, 0.7) : l < 0.6 ? mixColor(c, '#a9cfe6', 0.75) : mixColor(c, WHITE, 0.7);
  },
  hull,
  sweep: 'up',
  noLateen: true,
  yard(b, sail, along, from, to) {
    // A gilt ball at each yardarm, a tassel under it.
    for (const u of [from, to]) {
      const p = (y: number): Vec3 => (along === 'x' ? [u, y, 0] : [0, y, u]);
      b.with({ color: GOLD, pattern: PATTERN.none, ink: 'yard-ball' }, () => lump(b, ...p(0), 0.075, 0.075, 0.075, { seg: 8, rings: 5 }));
      b.with({ color: sail.order % 2 ? RED : DEEP, pattern: PATTERN.none, ink: 'tassel', sway: (_x, y) => Math.max(0, -y) * 0.5 }, () => tube(b, [p(-0.06), p(-0.32)], [0.02, 0.055], { seg: 6, capEnd: true }));
    }
  },
};
