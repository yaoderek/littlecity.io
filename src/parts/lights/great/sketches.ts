// Three designs for the Great Lighthouse, to be judged as pictures (Lighthouses 11): tools/light-look.mjs.
import { translation } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { ball, TAU } from '@/parts/monuments/kit';
import { PALETTE } from '@/style/palette';
import { archBand, bay, corbels, cornice, paint, pane, parapet, rib, sides, turned, turret, type Paint } from './kit';

const S: Record<string, Paint> = {
  stone: { color: '#f6efe0', pattern: PATTERN.stone, ink: 'stone' },
  plain: { color: '#f8f2e6', ink: 'plain' },
  shade: { color: '#e3d5bd', pattern: PATTERN.stone, ink: 'shade' },
  trim: { color: '#fdfaf3', ink: 'trim' },
  deep: { color: '#cdb99c', ink: 'deep' },
  dark: { color: '#a08d84', ink: 'dark' },
  red: { color: PALETTE.red, ink: 'red' },
  roof: { color: '#6fb596', pattern: PATTERN.shingles, ink: 'roof' },
  blue: { color: '#6d8ccf', pattern: PATTERN.shingles, ink: 'roofb' },
  gold: { color: '#f3c44e', ink: 'gold' },
  iron: { color: '#5b5963', ink: 'iron' },
  glass: { color: PALETTE.glass, pattern: PATTERN.glass, ink: 'glass' },
  glow: { color: PALETTE.yellow, pattern: PATTERN.glow, ink: 'glow' },
};
const s = (k: string): Paint => S[k]!;

/** The lantern house: a gallery on corbels, a great drum of glass in its bars, a ribbed dome and a gold sun on it. y: the gallery's floor. */
function lantern(b: MeshBuilder, y: number, r: number, h: number, out: number, lit: boolean, roof: Paint, dome = 1): number {
  const n = 16;
  corbels(b, n, r + 0.2, r + out, y - 0.5, 2.2, 0.55, s('trim'));
  paint(b, s('trim'), () => turned(b, 32, [[r + 0.2, y - 0.5], [r + out, y - 0.5], [r + out + 0.18, y - 0.3], [r + out + 0.18, y], [0, y]]));
  parapet(b, n, r + out, y, 1.15, s('iron'), 'rail', 4);
  paint(b, s('trim'), () => turned(b, n, [[r + 0.35, y], [r + 0.35, y + 0.9], [r + 0.1, y + 1], [r - 0.3, y + 1]]));
  paint(b, lit ? s('glow') : { color: '#56607a', pattern: PATTERN.glass, ink: 'panes' }, () => turned(b, n, [[r - 0.1, y + 1], [r - 0.1, y + h]]));
  paint(b, s('iron'), () => {
    sides(b, n, r - 0.1, y + 1, (_i, w) => {
      b.box([-w / 2 - 0.13, 0, -0.1], [-w / 2 + 0.13, h - 1, 0.18], { skip: ['bottom', 'top', 'n'] });
    });
    for (const k of [0.36, 0.7]) turned(b, n, [[r, y + 1 + (h - 1) * k - 0.08], [r + 0.1, y + 1 + (h - 1) * k - 0.06], [r + 0.1, y + 1 + (h - 1) * k + 0.06], [r, y + 1 + (h - 1) * k + 0.08]]);
  });
  const top = y + h;
  cornice(b, n, r, top - 0.1, 0.9, 0.9, s('trim'), 0);
  const D = r + 0.75, H = r * 1.15 * dome;
  const curve: [number, number][] = [];
  for (let i = 0; i <= 9; i++) {
    const t = i / 9;
    curve.push([D * Math.cos((t * Math.PI) / 2) ** 0.8, top + 0.8 + H * Math.sin((t * Math.PI) / 2)]);
  }
  curve[9] = [0.45, top + 0.8 + H];
  paint(b, roof, () => turned(b, n, curve));
  for (let i = 0; i < n; i++) rib(b, ((i + 0.5) / n) * TAU, curve.map(([q, yy]) => [Math.max(0, q / Math.cos(Math.PI / n) - 0.25), q / Math.cos(Math.PI / n) + 0.13, yy + 0.05, 0.22] as const), s('gold'));
  const f = top + 0.8 + H;
  paint(b, s('gold'), () => {
    b.lathe([[0.75, f - 0.15], [0.75, f + 0.15], [0.35, f + 0.5], [0.3, f + 1.5], [0.12, f + 1.7], [0.1, f + 4.6], [0, f + 4.8]], { segments: 10 });
    ball(b, 0, f + 2.4, 0, 0.62, 0.62, 10);
  });
  return f + 4.8;
}

/** A: the Pharos. A stepped palace of a tower: eight sides with a giant's niche in each, then arcades, then a round crown. */
export function pharos(lit: boolean): MeshData {
  const b = new MeshBuilder({ ink: 'great-a' });
  // The podium in the city: battered, a gate in each side.
  paint(b, s('shade'), () => turned(b, 8, [[11, -4], [10.6, 0], [10.2, 0.2]]));
  sides(b, 8, 10, 0, (_i, w) => {
    const a = { w: 3, sill: 0, top: 3.7, deep: 1.1 };
    bay(b, w, 4.6, a, s('stone'), s('deep'), s('dark'));
    archBand(b, a, 0.4, 0.18, s('red'));
    for (const x of [-3, 3]) pane(b, x, 1.6, 0.6, 1.3, s('trim'), s('glass'));
  });
  cornice(b, 8, 10, 4.6, 1, 0.7, s('trim'), 6);
  parapet(b, 8, 10.6, 5.6, 1.1, s('trim'), 'rail', 9);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU, R = 10.2 / Math.cos(Math.PI / 8);
    turret(b, Math.sin(a) * R, Math.cos(a) * R, -3, 1.15, 10, 3.2, s('stone'), s('trim'), s('roof'), s('gold'));
  }
  // The first stage: a giant's niche in every side, its corners piers.
  const y1 = 5.6, h1 = 21, r1 = 7.6;
  sides(b, 8, r1, y1, (_i, w) => {
    const a = { w: 3.7, sill: 1, top: 15.4, deep: 1.5, cuts: 12 };
    bay(b, w, h1, a, s('stone'), s('deep'), s('shade'));
    archBand(b, a, 0.45, 0.22, s('red'));
    b.at(translation(0, 0, -1.5), () => {
      for (const y of [2, 6, 10]) {
        for (const x of [-0.85, 0.85]) pane(b, x, y, 0.85, 2.2, s('trim'), s('glass'));
        paint(b, s('trim'), () => b.box([-1.85, y - 0.75, 0], [1.85, y - 0.4, 0.8], { skip: ['n', 'e', 'w'] }));
      }
    });
    for (const x of [-1.6, 0, 1.6]) pane(b, x, 17.2, 0.8, 1.9, s('trim'), s('glass'));
  });
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU, R = r1 / Math.cos(Math.PI / 8);
    turret(b, Math.sin(a) * R, Math.cos(a) * R, y1 - 1, 1.05, h1 + 3.4, 4, s('plain'), s('trim'), s('roof'), s('gold'));
  }
  cornice(b, 8, r1, y1 + h1, 1.2, 0.9, s('trim'), 4);
  parapet(b, 8, r1 + 0.8, y1 + h1 + 1.2, 1.1, s('trim'), 'rail', 7);
  // The second: sixteen sides, two arcades, open to the sky.
  const y2 = y1 + h1 + 1.2, r2 = 5.3;
  for (const [k, h] of [[0, 7.4], [1, 6.4]] as const) {
    const y = y2 + k * 8.2;
    sides(b, 16, r2, y, (_i, w) => {
      const a = { w: w * 0.62, sill: 0.4, top: h - 1.1, deep: 1.1 };
      bay(b, w, h, a, s('stone'), s('deep'), s('dark'));
      archBand(b, a, 0.18, 0.12, s('trim'));
    });
    cornice(b, 16, r2, y + h, 0.8, 0.55, k ? s('trim') : s('red'), 3);
  }
  const y3 = y2 + 15.4, r3 = 3.8;
  parapet(b, 16, r2 + 0.45, y3, 1, s('trim'), 'rail', 3);
  sides(b, 12, r3, y3, (_i, w) => {
    const a = { w: w * 0.5, sill: 1.2, top: 7, deep: 0.5 };
    bay(b, w, 9.5, a, s('stone'), s('deep'), s('glass'));
    archBand(b, a, 0.16, 0.12, s('red'));
  });
  lantern(b, y3 + 10, 3.7, 7.4, 1.9, lit, s('roof'));
  return b.build();
}

/** B: the Old Giant. One mighty stem, flaring into the rock like a tree, a broad red stripe winding up it with a stair on its edge, and an enormous lantern house. */
export function giant(lit: boolean): MeshData {
  const b = new MeshBuilder({ ink: 'great-b' });
  const H = 47, turns = 3.5, pitch = H / turns, seg = 48;
  const r = (y: number): number => 4.5 + 6.2 * Math.exp(-Math.max(-4, y) / 9) + 0.9 * Math.max(0, (y - 38) / 9) ** 2;
  const P = (a: number, y: number, more = 0): [number, number, number] => [(r(y) + more) * Math.sin(a), y, (r(y) + more) * Math.cos(a)];
  // The stem in two winding stripes.
  for (let j = -2; j < turns * 2 + 1; j++) {
    const p = j % 2 === 0 ? s('stone') : { color: PALETTE.red, pattern: PATTERN.plaster, ink: 'stripe' };
    paint(b, p, () => {
      for (let i = 0; i < seg; i++) for (let k = 0; k < 4; k++) {
        const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
        const y = (a: number, v: number): number => Math.max(-4, Math.min(H, ((j + v / 4) * pitch) / 2 + (a / TAU) * pitch));
        const [ya, yb, yc, yd] = [y(a0, k), y(a1, k), y(a1, k + 1), y(a0, k + 1)];
        if (yc - yb < 1e-3 && yd - ya < 1e-3) continue;
        b.quad(P(a0, ya), P(a1, yb), P(a1, yc), P(a0, yd));
      }
    });
  }
  // The stair on the stripe's edge, its wall, its lamps.
  const wide = 1.15, steps = 240;
  for (let i = 0; i < steps; i++) {
    const u0 = i / steps, u1 = (i + 1) / steps, y0 = -2 + (H - 1) * u0, y1 = -2 + (H - 1) * u1, a0 = (y0 / pitch) * TAU, a1 = (y1 / pitch) * TAU;
    paint(b, s('trim'), () => {
      b.quad(P(a0, y0, wide), P(a1, y1, wide), P(a1, y1), P(a0, y0));
      const up = (q: [number, number, number], h: number): [number, number, number] => [q[0], q[1] + h, q[2]];
      b.quad(up(P(a0, y0, wide), -0.55), up(P(a1, y1, wide), -0.55), up(P(a1, y1, wide), 0.75), up(P(a0, y0, wide), 0.75));
      b.quad(up(P(a1, y1, wide - 0.2), 0), up(P(a0, y0, wide - 0.2), 0), up(P(a0, y0, wide - 0.2), 0.75), up(P(a1, y1, wide - 0.2), 0.75));
      b.quad(up(P(a0, y0, wide), 0.75), up(P(a1, y1, wide), 0.75), up(P(a1, y1, wide - 0.2), 0.75), up(P(a0, y0, wide - 0.2), 0.75));
    });
    paint(b, s('deep'), () => b.quad([P(a0, y0)[0], y0 - 0.9, P(a0, y0)[2]], [P(a1, y1)[0], y1 - 0.9, P(a1, y1)[2]], [P(a1, y1, wide)[0], y1 - 0.55, P(a1, y1, wide)[2]], [P(a0, y0, wide)[0], y0 - 0.55, P(a0, y0, wide)[2]]));
  }
  // Windows winding up between.
  for (let i = 0; i < 40; i++) {
    const y = 3 + i * 1.05, a = (y / pitch + 0.52) * TAU + (i % 2) * 0.5;
    b.at([Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, Math.sin(a) * (r(y + 0.8) + 0.02), y, Math.cos(a) * (r(y + 0.8) + 0.02), 1], () => pane(b, 0, 0, 0.62, 1.4, s('trim'), s('glass')));
  }
  // Roots: eight buttresses running down into the city.
  for (let i = 0; i < 8; i++) rib(b, ((i + 0.5) / 8) * TAU, [[9, 14.5, -4, 1.7], [8, 12.4, 0, 1.6], [6.5, 9.9, 6, 1.4], [5, 7.6, 12, 1.2], [5, 6.4, 16, 1]], s('shade'));
  corbels(b, 20, 5.4, 7, H - 0.3, 2.6, 0.6, s('trim'));
  paint(b, s('trim'), () => turned(b, 40, [[5.4, H - 0.3], [7.1, H - 0.3], [7.1, H + 0.3], [0, H + 0.3]]));
  parapet(b, 20, 7, H + 0.3, 1.1, s('trim'), 'battlement', 2);
  sides(b, 16, 5, H + 0.3, (_i, w) => bay(b, w, 4.4, { w: w * 0.6, sill: 0, top: 3.4, deep: 0.8 }, s('stone'), s('deep'), s('glass')));
  lantern(b, H + 5.2, 4.9, 8, 2, lit, { color: PALETTE.red, pattern: PATTERN.shingles, ink: 'roofr' }, 1.1);
  return b.build();
}

/** C: the Crown. Eight ribs rise out of the rock, lean together, and open like a hand round the lamp; a slim tower inside them, rings of arches between. */
export function crown(lit: boolean): MeshData {
  const b = new MeshBuilder({ ink: 'great-c' });
  const n = 8, R = (y: number): number => (y < 34 ? 4.6 + 9.2 * ((34 - y) / 40) ** 2.1 : 4.6 + 3.4 * ((y - 34) / 20) ** 1.8);
  const prof: [number, number, number, number][] = [];
  for (let y = -6; y <= 55; y += 1.5) {
    const deep = y < 34 ? 1.5 + 1.6 * ((34 - y) / 40) : 1.5 - 0.9 * ((y - 34) / 21);
    prof.push([R(y) - deep, R(y), y, y < 34 ? 1.25 + 0.6 * ((34 - y) / 40) : 1.25 - 0.7 * ((y - 34) / 21)]);
  }
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU;
    rib(b, a, prof, s('stone'), true);
    // A red edge up each, and a gold point.
    rib(b, a, prof.map(([, o, y, t]) => [o - 0.1, o + 0.16, y, t * 0.42] as const), s('red'));
    const e = prof[prof.length - 1]!;
    b.at(translation(Math.sin(a) * (e[1] - 0.3), e[2], Math.cos(a) * (e[1] - 0.3)), () => paint(b, s('gold'), () => b.lathe([[0.42, 0], [0.55, 0.35], [0.2, 1.3], [0, 2.8]], { segments: 8 })));
  }
  // The tower inside.
  const y0 = -4;
  paint(b, s('plain'), () => turned(b, 16, [[4.6, y0], [3.9, 8], [3.2, 24], [3, 44]]));
  for (let k = 0; k < 14; k++) sides(b, 16, 4.6 - 1.6 * Math.min(1, (k * 3 + 6) / 30), y0 + 3.6 + k * 3, (i) => { if ((i + k) % 2 === 0) pane(b, 0, 0, 0.55, 1.5, s('trim'), s('glass')); });
  // Rings of arches between the ribs.
  for (const [y, h, w0] of [[3, 7, 1], [15, 5.4, 1], [26, 4.4, 1]] as const) {
    const q = R(y + h) * Math.cos(Math.PI / n) - 0.9;
    b.at(translation(0, 0, 0), () => sides(b, n, q, y, (_i, w) => {
      const m = w - 0.6 * w0;
      bay(b, m, h, { w: m * 0.8, sill: 0, top: h - 0.9, deep: 0.8, pointed: true, cuts: 12 }, s('shade'), s('deep'));
      b.at([-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, -0.8, 1], () => bay(b, m, h, { w: m * 0.8, sill: 0, top: h - 0.9, deep: 0.01, pointed: true, cuts: 12 }, s('shade'), s('deep')));
    }));
    cornice(b, n, q, y + h, 0.7, 0.5, s('trim'), 2.8);
    parapet(b, n, q + 0.45, y + h + 0.7, 0.9, s('trim'), 'rail', 6);
  }
  lantern(b, 44.5, 3.5, 9, 1.3, lit, s('roof'));
  return b.build();
}
