// The Bronze Fist (Fighting 31, 33), from the Colossus: fitted, she is cast and not built. Bronze plates lap along her sides from stem
// to stern, riveted, green in their folds; round shields hang along her rail; a painted eye looks out either side of her stem, a great
// fan of bronze curls up over her stern as on a galley of old, and a brazier burns at each masthead like the Colossus's own torch. Two
// armoured braces run back along her bows from the fist (it strikes, so it is drawn apart: src/life/lights/fighting/wonder-gifts/colossus).

import { compose, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { PATTERN, type MeshBuilder } from '@/gen/mesh';
import { mixColor } from '@/parts/ground/kit';
import { sidePanel, type ShipHull } from '../hull';
import { onMast, type ShipRig } from '../rig';
import type { ItemDrawing } from './define';
import { lump, pick, railAt, sideAt, tube } from './kit';

const BRONZE = '#c98f45', LIGHT = '#e6b265', DARK = '#99602f', GREEN = '#5fa08c', GREEN_LIGHT = '#8cc4ae', FOLD = '#6b4326', FLAME = '#ffb347', CORE = '#ffe9a0', RED = '#b5402f';
const PLATES = [BRONZE, '#d59c50', '#bd8139', LIGHT] as const;

/** The height the fist stands at on her stem, her frame. */
export const fistY = (hull: ShipHull): number => Math.max(0.42, hull.rail(1) * 0.55);

/** Plates lapped like scales, three courses from the water to her rail, a rivet at each lower corner. */
function plates(b: MeshBuilder, h: ShipHull, long: number): void {
  const n = Math.round(long * 1.9), w = (long * 0.98) / n;
  for (const s of [1, -1]) for (let row = 2; row >= 0; row--) for (let i = 0; i < n; i++) {
    const t = 0.045 + (0.9 * (i + (row % 2 ? 0.5 : 0))) / n, top = h.rail(t) - 0.05, step = (top - 0.05) / 3, y = 0.05 + step * (row + 0.5), k = Math.floor(pick(i + row * 31, s + 3) * 4);
    if (t > 0.955) continue;
    const green = pick(i + row * 17, s + 9) < 0.14;
    b.with({ color: green ? GREEN : PLATES[k]!, pattern: PATTERN.none, ink: `plate${row}${i % 2}` }, () => sidePanel(b, h, t, y, w * 0.95, step * 1.06, s, 0.035 + 0.012 * row));
    b.with({ color: green ? GREEN_LIGHT : LIGHT, pattern: PATTERN.none, ink: 'rivets' }, () => {
      for (const d of [-0.38, 0.38]) { const p = sideAt(h, Math.min(0.97, Math.max(0.02, t + (d * w) / long)), y + step * 0.32, s, 0.05 + 0.012 * row); lump(b, p[0], p[1], p[2], 0.028, 0.028, 0.028, { seg: 5, rings: 3 }); }
    });
  }
  // The keel band and the band under her rail, green with age.
  for (const s of [1, -1]) for (const [f, r] of [[0.02, 0.05], [0.985, 0.055]] as const) b.with({ color: GREEN, pattern: PATTERN.none, ink: 'band' }, () => tube(b, Array.from({ length: 15 }, (_, i) => { const t = 0.03 + (0.94 * i) / 14; return sideAt(h, t, Math.max(0.06, h.rail(t) * f), s, 0.05); }), r, { seg: 6 }));
}

/** Round shields along her rail: a rim, a dished face with a star, a boss. */
function shields(b: MeshBuilder, h: ShipHull, long: number): void {
  const n = Math.round(long * 1.15), r = Math.min(0.27, 0.17 + long * 0.012);
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const t = 0.1 + (0.74 * i) / (n - 1), p = railAt(h, t, s, 0.02, 0.07), odd = i % 2;
    b.at(compose(translation(...p), rotationZ((-s * Math.PI) / 2)), () => {
      b.with({ color: odd ? GREEN : LIGHT, pattern: PATTERN.none, ink: `shield-rim${odd}` }, () => b.lathe([[r, -0.02], [r * 1.04, 0.02], [r * 0.86, 0.055]], { segments: 14 }));
      b.with({ color: odd ? BRONZE : RED, pattern: PATTERN.none, ink: `shield${odd}` }, () => b.lathe([[r * 0.88, 0.045], [r * 0.5, 0.095], [0, 0.11]], { segments: 14 }));
      b.with({ color: odd ? CORE : LIGHT, pattern: PATTERN.none, ink: 'boss' }, () => { b.lathe([[r * 0.3, 0.09], [r * 0.24, 0.15], [0, 0.18]], { segments: 10 }); for (let k = 0; k < 6; k++) { const a = (k / 3) * Math.PI; tube(b, [[Math.cos(a) * r * 0.32, 0.1, Math.sin(a) * r * 0.32], [Math.cos(a) * r * 0.74, 0.08, Math.sin(a) * r * 0.74]], [0.026, 0.008], { seg: 4 }); } });
    });
  }
}

function hull(b: MeshBuilder, rig: ShipRig): void {
  const h = rig.hull, long = rig.spec.length, big = Math.min(1.5, long / 6);
  plates(b, h, long);
  shields(b, h, long);
  const fy = fistY(h);
  for (const s of [1, -1]) {
    // The braces from the fist's cuff back along her bow, each in three jointed lengths.
    b.with({ color: DARK, pattern: PATTERN.none, ink: 'brace' }, () => tube(b, [[s * 0.1, fy, h.z(1, fy) + 0.12], sideAt(h, 0.95, fy, s, 0.1), sideAt(h, 0.85, fy + 0.03, s, 0.1), sideAt(h, 0.72, fy + 0.05, s, 0.07)], [0.15, 0.17, 0.13, 0.05], { seg: 8, capEnd: true }));
    b.with({ color: LIGHT, pattern: PATTERN.none, ink: 'brace-rings' }, () => { for (const t of [0.93, 0.86, 0.79]) { const p = sideAt(h, t, fy + 0.02, s, 0.12); lump(b, p[0], p[1], p[2], 0.1, 0.19, 0.075, { seg: 8, rings: 5 }); } });
    // Her eye.
    const e = sideAt(h, 0.9, h.rail(0.9) * 0.83, s, 0.06), q = 0.17 * big;
    b.at(compose(translation(...e), rotationZ((-s * Math.PI) / 2)), () => ([['#fbf6ea', q * 1.25, 0.03], [GREEN, q * 0.78, 0.055], ['#2f2a2a', q * 0.4, 0.075]] as const).forEach(([c, r, y], i) => b.with({ color: c, pattern: PATTERN.none, ink: `eye${i}` }, () => b.lathe([[r, y - 0.05], [r, y], [0, y + 0.01]], { segments: 14 }))));
    b.with({ color: FOLD, pattern: PATTERN.none, ink: 'brow' }, () => tube(b, [[e[0] + s * 0.03, e[1] + q * 0.9, e[2] + q * 1.6], [e[0] + s * 0.05, e[1] + q * 1.45, e[2]], [e[0] + s * 0.03, e[1] + q * 1.1, e[2] - q * 1.7]], [0.03, 0.05, 0.02], { seg: 6 }));
  }
  // The fan over her stern: five blades sprung from one root, curling forward, a ball at each tip.
  const y0 = h.rail(0), z0 = h.z(0, y0) + 0.06;
  b.with({ color: DARK, pattern: PATTERN.none, ink: 'fan-root' }, () => b.boxAt([0, y0 - 0.12, z0 - 0.05], [0.5 * big, 0.26, 0.2]));
  for (let i = 0; i < 5; i++) {
    const u = (i - 2) / 2, tall = (1.35 - 0.24 * Math.abs(u)) * big, x = u * 0.17 * big, pts: Vec3[] = [[x, y0 + 0.05, z0 - 0.03], [x * 1.9, y0 + tall * 0.45, z0 - 0.34 * big], [x * 3, y0 + tall * 0.85, z0 - 0.28 * big], [x * 3.7, y0 + tall, z0 + 0.12 * big], [x * 3.9, y0 + tall * 0.88, z0 + 0.36 * big]];
    b.with({ color: i % 2 ? GREEN : BRONZE, pattern: PATTERN.none, ink: `fan${i % 2}` }, () => tube(b, pts, [0.075, 0.095, 0.08, 0.06, 0.04].map((r) => r * big), { seg: 7 }));
    b.with({ color: LIGHT, pattern: PATTERN.none, ink: 'fan-tip' }, () => lump(b, ...pts[4]!, 0.08 * big, 0.08 * big, 0.08 * big, { seg: 8, rings: 5 }));
  }
  // Bronze bands up her masts, and at each head a brazier alight.
  rig.masts.forEach((m, i) => {
    b.with({ color: LIGHT, pattern: PATTERN.none, ink: `mast-band${i}` }, () => { for (const k of [0.03, 0.2, 0.52, 0.8]) { const y = m.foot + (m.head - m.foot) * k, p = onMast(m, y); b.at(translation(p[0], y, p[2]), () => b.lathe([[m.r0 * 1.05, -0.07], [m.r0 * 1.45, -0.04], [m.r0 * 1.45, 0.04], [m.r0 * 1.05, 0.07]], { segments: 10 })); } });
    const p = onMast(m, m.head);
    b.at(translation(p[0], m.head - 0.04, p[2]), () => {
      b.with({ color: BRONZE, pattern: PATTERN.none, ink: `brazier${i}` }, () => b.lathe([[0.05, 0], [0.1, 0.06], [0.24, 0.2], [0.29, 0.34], [0.23, 0.33], [0, 0.28]], { segments: 12 }));
      b.with({ color: FLAME, pattern: PATTERN.glow, ink: `flame${i}`, sway: (_x, y) => Math.max(0, y - m.head - 0.25) * 0.35 }, () => { lump(b, 0, 0.42, 0, 0.17, 0.2, 0.17, { seg: 9, rings: 6 }); tube(b, [[0, 0.46, 0], [0.03, 0.68, 0.02], [-0.02, 0.88, 0]], [0.14, 0.08, 0.008], { seg: 7 }); tube(b, [[0.1, 0.4, 0.03], [0.15, 0.58, 0], [0.12, 0.7, 0.02]], [0.06, 0.04, 0.006], { seg: 6 }); });
      b.with({ color: CORE, pattern: PATTERN.glow, ink: `core${i}` }, () => lump(b, 0, 0.42, 0.09, 0.1, 0.13, 0.1, { seg: 8, rings: 5 }));
    });
  });
}

export const bronzeFist: ItemDrawing = {
  livery: (her) => ({ ...her, bottom: GREEN, boot: GREEN, hull: BRONZE, upper: DARK, wale: GREEN, rail: LIGHT, deck: '#d8b27a', bulkhead: '#b98245', port: FOLD, trim: LIGHT, spar: DARK, rope: '#5c4230', cloth: '#efc266', emblem: '#3f8f7e', seam: '#a87f3a', mark: 2, lid: GREEN, band: GREEN, strake: null }),
  // (Everything else aboard is bronze too, by its lightness; a lamp keeps its light.)
  tint(c, glow) {
    if (glow) return c;
    const l = Math.min(1, (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 235);
    return mixColor(c, l < 0.45 ? mixColor(FOLD, BRONZE, l / 0.45) : mixColor(BRONZE, '#f3d59a', (l - 0.45) / 0.55), 0.78);
  },
  hull,
  sweep: 'aft',
  yard(b, sail, along, from, to) {
    // Bronze caps on her yards, and a green tassel under each.
    for (const u of [from, to]) {
      const p = (y: number): Vec3 => (along === 'x' ? [u, y, 0] : [0, y, u]);
      b.with({ color: LIGHT, pattern: PATTERN.none, ink: 'yard-cap' }, () => lump(b, ...p(0), 0.085, 0.085, 0.085, { seg: 8, rings: 5 }));
      b.with({ color: sail.order % 2 ? RED : GREEN, pattern: PATTERN.none, ink: 'yard-tail', sway: (_x, y) => Math.max(0, -y) * 0.5 }, () => tube(b, [p(-0.06), p(-0.3)], [0.018, 0.05], { seg: 6, capEnd: true }));
    }
  },
};
