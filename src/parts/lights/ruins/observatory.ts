// The Observatory (Home 35): a round stone hall under a deep blue dome with gold stars, its brass telescope out through
// the dome's slit, a stair turret at its side and an armillary sphere before it. In ruin: half the dome gone to bare
// ribs, the wall broken down in steps, the telescope fallen out over it, a tree through the floor.
// Frame and hand: ./kit.ts. Five squares across. The dome is a mesh of its own: it turns (src/life/lights/ruins).

import { compose, rotationX, rotationY, rotationZ, scaling, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { tube } from '@/parts/ground/kit';
import { around, ball, ring, TAU } from '@/parts/monuments/kit';
import { cached } from '../art';
import { block, brokenWall, chance, column, facing, flowers, headed, ivy, look, moss, on, RUIN_LOOK as R, sapling, sweep, weeds, window } from './kit';

const BLUE = '#5673c4', BLUE_DARK = '#3f58a0', NIGHT = '#2f3154';
/** The dome weathered. */
const FADED = '#8fa3b8', FADED_IN = '#5c6470';

/** Heights: the terrace, the wall's top, the dome's foot; the hall's and the dome's radii. */
const T = 0.34, WALL = 2.62, FOOT = 2.98, HALL = 1.6, DOME = 1.42;
/** Eight windows round the hall, the door's place left out. */
const BAYS = 9;
const bay = (i: number): number => (i / BAYS) * TAU;
/** The turret's side. */
const SIDE = -1.95;
/** Where the dome is stood, for the mesh that turns. */
export const OBSERVATORY = { foot: FOOT, slit: 0.62 } as const;

function terrace(b: MeshBuilder, old: boolean): void {
  look(b, old ? R.oldShade : R.shade, PATTERN.stone, 'terrace', () => b.lathe([[2.42, -1.2], [2.42, 0.13], [2.24, 0.13], [2.24, T - 0.05]], { segments: 40 }));
  look(b, old ? R.old : R.trim, PATTERN.none, 'terrace-rim', () => b.lathe([[2.24, T - 0.07], [2.3, T - 0.06], [2.3, T], [2.08, T]], { segments: 40 }));
  look(b, old ? '#cbc4ae' : '#eee2cb', PATTERN.paving, 'terrace-top', () => b.lathe([[2.08, T], [0, T]], { segments: 40 }));
  look(b, old ? R.old : R.trim, PATTERN.none, 'steps', () => {
    for (let i = 0; i < 3; i++) b.box([-0.62 - 0.07 * (2 - i), -0.3, 2.1], [0.62 + 0.07 * (2 - i), ((i + 1) * T) / 3 + (i === 2 ? 0.012 : 0), 2.74 - i * 0.18], { skip: ['bottom', 'n'] });
  });
}

/** A star, flat on a dome at angle t round and p up from its foot. */
function star(b: MeshBuilder, r: number, t: number, p: number, s: number): void {
  b.at(compose(rotationY(t), rotationX(-p), translation(0, 0, r + 0.012), rotationZ(chance(Math.round(t * 50), 1))), () => {
    const pts: Vec3[] = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * TAU, q = i % 2 ? s * 0.42 : s;
      return [Math.sin(a) * q, Math.cos(a) * q, 0];
    });
    b.polygon(pts.reverse());
  });
}

const arc = (r: number, from: number, to: number, n: number): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const p = from + ((to - from) * i) / n;
    return [r * Math.cos(p), r * Math.sin(p)];
  });

/** The dome, its foot at y 0, its slit open toward the door: blue lead in gold ribs, stars, the telescope out of it. */
export function observatoryDome(): MeshData {
  return cached('ruin-observatory-dome', () => {
    const b = new MeshBuilder({ ink: 'observatory-dome' }), H = Math.PI / 2, half = 0.24;
    look(b, R.gold, PATTERN.none, 'track', () => b.lathe([[DOME + 0.02, -0.04], [DOME + 0.09, -0.02], [DOME + 0.09, 0.08], [DOME, 0.1]], { segments: 40 }));
    // The shell, all but the slit: its cheeks run straight up beside it, so each ring opens a little wider than the last.
    const rows = 9;
    for (let i = 0; i < rows; i++) {
      const p0 = (i / rows) * H, p1 = ((i + 1) / rows) * H, r0 = DOME * Math.cos(p0), r1 = DOME * Math.cos(p1);
      const open = (r: number): number => (r <= half * 1.05 ? H : Math.asin(half / r));
      const o0 = open(r0), o1 = open(r1), seg = 30;
      look(b, BLUE, PATTERN.none, 'dome', () => {
        for (let j = 0; j < seg; j++) {
          const t = (o: number, k: number): number => o + ((TAU - 2 * o) * k) / seg;
          const P = (t0: number, p: number): Vec3 => on(t0, DOME * Math.cos(p), DOME * Math.sin(p)), N = (t0: number, p: number): Vec3 => on(t0, Math.cos(p), Math.sin(p));
          const a = t(o0, j), c = t(o0, j + 1), d = t(o1, j + 1), e = t(o1, j);
          b.quad(P(a, p0), P(c, p0), P(d, p1), P(e, p1), { normals: [N(a, p0), N(c, p0), N(d, p1), N(e, p1)] });
        }
      });
    }
    // Gold ribs, but in front where the slit is.
    look(b, R.gold, PATTERN.none, 'ribs', () => {
      for (let i = 1; i < 8; i++) tube(b, arc(DOME + 0.012, 0.04, H * 0.84, 9).map(([r, y]) => on((i / 8) * TAU, r, y)), 0.032, { seg: 5 });
    });
    look(b, '#ffe08a', PATTERN.glow, 'stars', () => {
      for (let i = 1; i < 7; i++) for (const [u, p, s] of [[0.3, 0.34, 0.1], [0.68, 0.62, 0.075], [0.42, 0.93, 0.085]] as const) star(b, DOME, ((i + u) / 8) * TAU, p, s);
    });
    // The slit: the night inside, a gold cheek up each side, its top closed by the crown.
    look(b, NIGHT, PATTERN.none, 'slit', () => {
      const a = arc(DOME - 0.12, 0, H, 9);
      for (let i = 0; i < 9; i++) b.quad([-half, a[i]![1], a[i]![0]], [half, a[i]![1], a[i]![0]], [half, a[i + 1]![1], a[i + 1]![0]], [-half, a[i + 1]![1], a[i + 1]![0]]);
    });
    look(b, R.trim, PATTERN.none, 'cheeks', () => {
      for (const s of [-1, 1]) {
        const p = arc(DOME + 0.07, 0, H, 10), q = arc(DOME - 0.12, 0, H, 10), w = 0.05;
        for (let i = 0; i < 10; i++) {
          const x0 = s * half - (s < 0 ? w : 0), x1 = x0 + w;
          const P = (x: number, k: readonly [number, number]): Vec3 => [x, k[1], k[0]];
          b.quad(P(x0, p[i]!), P(x1, p[i]!), P(x1, p[i + 1]!), P(x0, p[i + 1]!));
          b.quad(P(x1, p[i]!), P(x1, q[i]!), P(x1, q[i + 1]!), P(x1, p[i + 1]!));
          b.quad(P(x0, q[i]!), P(x0, p[i]!), P(x0, p[i + 1]!), P(x0, q[i + 1]!));
        }
      }
    });
    // The crown: a gold cap the slit runs up under, a small ball on it.
    look(b, R.gold, PATTERN.none, 'crown', () => {
      const y = DOME * Math.cos(0.3);
      b.lathe([[0.4, y - 0.05], [0.44, y - 0.01], [0.42, y + 0.05], [0.3, y + 0.12], [0.12, y + 0.17], [0.05, y + 0.22], [0.05, y + 0.28]], { segments: 24 });
      ball(b, 0, y + 0.34, 0, 0.09, 0.09, 10);
    });
    b.at(compose(translation(0, 0.5, 0.35), rotationX(H - OBSERVATORY.slit)), () => telescope(b, false));
    return b.build();
  });
}

/** The great telescope along +Y from its middle: a brass tube in two draws, dark bands, its glass. */
function telescope(b: MeshBuilder, old: boolean): void {
  look(b, old ? '#a98a52' : R.brass, PATTERN.none, 'tube', () => {
    b.lathe([[0.12, -0.4], [0.12, 0.62]], { segments: 14, capBottom: true });
    b.lathe([[0.165, 0.58], [0.165, 1.42], [0.21, 1.47], [0.21, 1.62], [0.17, 1.62]], { segments: 14, capBottom: true });
  });
  look(b, old ? '#7c6238' : R.brassDark, PATTERN.none, 'tube-band', () => {
    ring(b, 0.17, 0.6, 0.04, 0.07, 14);
    ring(b, 0.17, 1.02, 0.03, 0.05, 14);
  });
  look(b, old ? R.dark : '#bfe3ff', old ? PATTERN.none : PATTERN.glass, 'lens', () => b.lathe([[0.17, 1.59], [0.1, 1.61], [0, 1.62]], { segments: 14 }));
}

/** The armillary sphere on its foot: gold rings round a small blue world. */
function armillary(b: MeshBuilder, old: boolean): void {
  const metal = old ? '#9b8d5c' : R.gold;
  look(b, old ? R.old : R.trim, PATTERN.none, 'arm-foot', () => b.lathe([[0.2, 0], [0.2, 0.07], [0.1, 0.12], [0.08, 0.4], [0.14, 0.46], [0, 0.46]], { segments: 12 }));
  b.at(translation(0, 0.76, 0), () => {
    look(b, metal, PATTERN.none, 'arm', () => {
      for (const m of [rotationX(Math.PI / 2), compose(rotationY(Math.PI / 2), rotationX(Math.PI / 2)), rotationZ(0.42)]) b.at(m, () => ring(b, 0.3, -0.018, 0.036, 0.036, 22));
      if (!old) b.at(rotationZ(0.42), () => b.lathe([[0.012, -0.42], [0.012, 0.42]], { segments: 5 }));
    });
    look(b, old ? FADED : BLUE, PATTERN.none, 'arm-world', () => ball(b, 0, 0, 0, 0.1, 0.1, 10));
  });
}

function hall(b: MeshBuilder): void {
  look(b, R.shade, PATTERN.stone, 'base', () => b.lathe([[HALL + 0.12, T], [HALL + 0.12, T + 0.26], [HALL, T + 0.32]], { segments: 36 }));
  look(b, R.stone, PATTERN.plaster, 'wall', () => b.lathe([[HALL, T + 0.3], [HALL, WALL - 0.16]], { segments: 36 }));
  for (let i = 0; i < BAYS; i++) {
    facing(b, bay(i + 0.5), HALL - 0.03, T, () => {
      look(b, R.trim, PATTERN.none, `pilaster${i}`, () => {
        b.box([-0.095, 0, 0], [0.095, WALL - T - 0.2, 0.11], { skip: ['bottom', 'top', 'n'] });
        b.box([-0.14, 0, 0], [0.14, 0.36, 0.17], { skip: ['bottom', 'n'] });
        b.box([-0.14, WALL - T - 0.36, 0], [0.14, WALL - T - 0.22, 0.15], { skip: ['n'] });
      });
    });
    if (i > 0) facing(b, bay(i), HALL - 0.012, T + 0.62, () => window(b, `win${i}`, 0.42, 1.12));
  }
  look(b, R.trim, PATTERN.none, 'cornice', () => b.lathe([[HALL, WALL - 0.22], [HALL + 0.1, WALL - 0.14], [HALL + 0.2, WALL - 0.06], [HALL + 0.2, WALL + 0.02], [DOME, WALL + 0.02]], { segments: 36 }));
  look(b, BLUE, PATTERN.none, 'frieze', () => b.lathe([[HALL + 0.012, WALL - 0.42], [HALL + 0.024, WALL - 0.41], [HALL + 0.024, WALL - 0.24]], { segments: 36 }));
  // The walk round the dome, its rail of little posts.
  look(b, R.trim, PATTERN.none, 'balusters', () => {
    around(b, 27, HALL + 0.12, 0, () => b.boxAt([0, WALL + 0.02, 0], [0.055, 0.2, 0.055], { skip: ['bottom', 'top'] }));
    ring(b, HALL + 0.12, WALL + 0.21, 0.1, 0.06, 36);
  });
  look(b, R.shade, PATTERN.none, 'drum', () => b.lathe([[DOME + 0.03, WALL], [DOME + 0.03, FOOT - 0.03]], { segments: 36 }));
}

/** The door under its porch: two columns, a gable with a gold sun, blue leaves. */
function porch(b: MeshBuilder): void {
  const z0 = HALL - 0.1, z1 = 2.14, h = 1.5;
  b.at(translation(0, T, 0), () => {
    look(b, R.trim, PATTERN.none, 'door-frame', () => b.at(translation(0, 0, HALL + 0.03), () => b.polygon(headed(0.74, 1.24, 0))));
    look(b, BLUE_DARK, PATTERN.planks, 'door', () => b.at(translation(0, 0, HALL + 0.04), () => b.polygon(headed(0.56, 1.12, 0))));
    look(b, R.gold, PATTERN.none, 'door-ring', () => {
      for (const s of [-1, 1]) ball(b, s * 0.06, 0.52, HALL + 0.06, 0.03, 0.03, 6);
    });
    for (const s of [-1, 1]) b.at(translation(s * 0.52, 0, z1 - 0.14), () => column(b, h, 0.09));
    look(b, R.trim, PATTERN.none, 'beam', () => b.box([-0.7, h, z0], [0.7, h + 0.15, z1]));
    look(b, R.stone, PATTERN.none, 'gable', () => b.polygon([[-0.66, h + 0.15, z1 - 0.03], [0.66, h + 0.15, z1 - 0.03], [0, h + 0.5, z1 - 0.03]]));
    look(b, BLUE, PATTERN.none, 'porch-roof', () => {
      for (const s of [-1, 1]) {
        const e: Vec3 = [s * 0.76, h + 0.13, z1 + 0.05], f: Vec3 = [s * 0.76, h + 0.13, z0], g: Vec3 = [0, h + 0.55, z0], k: Vec3 = [0, h + 0.55, z1 + 0.05];
        if (s > 0) b.quad(e, f, g, k);
        else b.quad(f, e, k, g);
        const d = (p: Vec3): Vec3 => [p[0], p[1] - 0.07, p[2]];
        b.polygon(s > 0 ? [d(e), e, k, d(k)] : [d(k), k, e, d(e)]);
      }
    });
    look(b, R.gold, PATTERN.none, 'sun', () => b.at(compose(translation(0, h + 0.29, z1 - 0.02), rotationX(Math.PI / 2)), () => b.lathe([[0.1, 0], [0.1, 0.02], [0, 0.03]], { segments: 14 })));
  });
}

/** The stair turret at the side, a blue cone on it and a gold moon on that. */
function turret(b: MeshBuilder): void {
  b.at(translation(SIDE + 0.42, 0, -0.55), () => {
    const r = 0.5, h = 3.3;
    look(b, R.shade, PATTERN.stone, 'turret-foot', () => b.lathe([[r + 0.1, -1.2], [r + 0.1, T + 0.26], [r, T + 0.32]], { segments: 20 }));
    look(b, R.stone, PATTERN.plaster, 'turret', () => b.lathe([[r, T + 0.3], [r, h]], { segments: 20 }));
    look(b, R.trim, PATTERN.none, 'turret-band', () => {
      b.lathe([[r, WALL - 0.24], [r + 0.05, WALL - 0.2], [r + 0.05, WALL - 0.1], [r, WALL - 0.06]], { segments: 20 });
      b.lathe([[r, h - 0.1], [r + 0.1, h - 0.02], [r + 0.1, h + 0.05], [r, h + 0.05]], { segments: 20 });
    });
    for (const [t, y] of [[-0.35, 0.95], [-1.15, 1.75], [-0.2, 2.62], [-1.5, 2.62], [-2.8, 2.62]] as const) facing(b, t, r - 0.012, y, () => window(b, `slit${t}`, 0.16, 0.4));
    look(b, BLUE, PATTERN.shingles, 'turret-roof', () => b.lathe([[r + 0.02, h + 0.02], [r + 0.17, h + 0.02], [r + 0.17, h + 0.07], [r * 0.62, h + 0.52], [r * 0.24, h + 1.0], [0, h + 1.3]], { segments: 20 }));
    look(b, R.gold, PATTERN.none, 'moon', () => {
      b.lathe([[0.02, h + 1.22], [0.014, h + 1.5]], { segments: 6 });
      ball(b, 0, h + 1.34, 0, 0.05, 0.05, 8);
      // A crescent: the outer round, then back along the inner.
      const n = 12, pts: Vec3[] = [];
      for (let i = 0; i <= n; i++) pts.push([Math.cos(0.7 + (i / n) * 4.88) * 0.17, h + 1.66 + Math.sin(0.7 + (i / n) * 4.88) * 0.17, 0]);
      const inner = (i: number): Vec3 => [0.055 + Math.cos(0.95 + (i / n) * 4.38) * 0.125, h + 1.66 + Math.sin(0.95 + (i / n) * 4.38) * 0.125, 0];
      for (const s of [1, -1]) for (let i = 0; i < n; i++) {
        const q: Vec3[] = [pts[i]!, pts[i + 1]!, inner(i + 1), inner(i)].map((p) => [p[0], p[1], s * 0.015]);
        b.polygon(s > 0 ? q : q.reverse());
      }
    });
  });
}

/** The Observatory mended, all but its dome. */
export function observatoryWhole(): MeshData {
  return cached('ruin-observatory', () => {
    const b = new MeshBuilder({ ink: 'observatory' });
    terrace(b, false);
    hall(b);
    porch(b);
    turret(b);
    b.at(compose(translation(1.78, T, 0.92), scaling(1.2)), () => armillary(b, false));
    return b.build();
  });
}

/** The Observatory as she finds it. */
export function observatoryRuin(): MeshData {
  return cached('ruin-observatory-old', () => {
    const b = new MeshBuilder({ ink: 'observatory-old' });
    terrace(b, true);
    // The wall: whole at the back where the dome still sits, stepping down to the front and the right.
    const n = 36, back = Math.PI * 1.12;
    const lean = (t: number): number => Math.cos(t - back) * 0.5 + 0.5;
    const top = (i: number): number => {
      const t = ((i + 0.5) / n) * TAU, w = Math.abs(((i + 0.5) / n) * BAYS - Math.round(((i + 0.5) / n) * BAYS));
      const h = T + 0.35 + (WALL - T) * Math.min(1, Math.max(0, lean(t) * 1.75 - 0.32)) + (chance(i, 3) - 0.5) * 0.25;
      if (Math.min(t, TAU - t) < 0.24) return T;
      // The windows of the broken part stand open to the sky.
      return h < WALL - 0.3 && w < 0.17 ? Math.min(h, T + 0.6) : Math.min(WALL, h);
    };
    brokenWall(b, HALL, 0.2, T, n, top, 'wall');
    for (let i = 1; i < BAYS; i++) if (lean(bay(i)) > 0.74) facing(b, bay(i), HALL - 0.012, T + 0.62, () => {
      look(b, R.old, PATTERN.none, `gap${i}`, () => b.polygon(headed(0.54, 1.19, 0.03)));
      look(b, R.hollow, PATTERN.none, `gap${i}-in`, () => b.polygon(headed(0.42, 1.12, 0.036)));
      look(b, R.oldShade, PATTERN.none, `gap${i}`, () => b.box([-0.31, -0.08, -0.02], [0.31, 0, 0.1]));
    });
    look(b, R.oldShade, PATTERN.none, 'cornice', () => {
      const p = [[HALL, WALL - 0.2], [HALL + 0.12, WALL - 0.07], [HALL + 0.12, WALL + 0.02], [DOME - 0.1, WALL + 0.02]] as const;
      sweep(b, p, back - 0.8, back + 0.62, 10);
      // Its broken ends, so it is seen to be stone and not a sheet.
      b.polygon([...p, [DOME - 0.1, WALL - 0.2] as const].map(([r, y]) => on(back + 0.62, r, y)));
      b.polygon([...p, [DOME - 0.1, WALL - 0.2] as const].map(([r, y]) => on(back - 0.8, r, y)).reverse());
    });
    // Half a dome on what is left of it, bare ribs over the rest.
    const H = Math.PI / 2, cols = 26, rows = 8;
    b.at(translation(0, WALL, 0), () => {
      for (let j = 0; j < cols; j++) {
        const t0 = back - 1.75 + (j / cols) * 3.5, t1 = back - 1.75 + ((j + 1) / cols) * 3.5, off = Math.abs((t0 + t1) / 2 - back);
        for (let i = 0; i < rows; i++) {
          // Broken along a line that climbs from its sides to its crown.
          if (off > 0.95 + 0.72 * (i / rows) + (chance(j * 9 + i, 6) - 0.5) * 0.3 || (i > 6 && off > 0.9)) continue;
          const p0 = (i / rows) * H, p1 = ((i + 1) / rows) * H, N = (t: number, p: number): Vec3 => on(t, Math.cos(p), Math.sin(p));
          const P = (t: number, p: number, r: number): Vec3 => on(t, r * Math.cos(p), r * Math.sin(p));
          look(b, chance(j * 5 + i, 4) < 0.16 ? '#a7b6bf' : FADED, PATTERN.none, 'dome', () => b.quad(P(t0, p0, DOME), P(t1, p0, DOME), P(t1, p1, DOME), P(t0, p1, DOME), { normals: [N(t0, p0), N(t1, p0), N(t1, p1), N(t0, p1)] }));
          look(b, FADED_IN, PATTERN.none, 'dome-in', () => b.quad(P(t1, p0, DOME - 0.05), P(t0, p0, DOME - 0.05), P(t0, p1, DOME - 0.05), P(t1, p1, DOME - 0.05)));
        }
      }
      look(b, R.iron, PATTERN.none, 'ribs', () => {
        [1, 0.62, 1, 1, 1, 1, 0.8, 0.45].forEach((u, i) => {
          const t = ((i + 0.5) / 8) * TAU, foot = Math.abs(((t - back + Math.PI * 3) % TAU) - Math.PI) < 1.75 ? 0.03 : 0.5;
          if (u >= 0.99 || foot > 0.1) tube(b, arc(DOME + 0.01, foot, H * Math.max(u, 0.93), 10).map(([r, y]) => on(t, r, y)), 0.034, { seg: 5 });
        });
        ring(b, 0.16, DOME - 0.03, 0.06, 0.06, 12);
      });
    });
    // The telescope, fallen out over the low side of the wall, its glass on the ground.
    b.at(compose(translation(0.95, 1.28, 0.8), rotationY(0.98), rotationX(Math.PI / 2 + 0.5), scaling(1.18)), () => telescope(b, true));
    // The turret's stump, its stair showing.
    b.at(translation(SIDE + 0.42, 0, -0.55), () => {
      look(b, R.oldShade, PATTERN.stone, 'turret-foot', () => b.lathe([[0.6, -1.2], [0.6, T + 0.26], [0.5, T + 0.32]], { segments: 20 }));
      brokenWall(b, 0.5, 0.13, T + 0.3, 16, (i) => 1.15 + 1.5 * (0.5 + 0.5 * Math.cos(((i - 11) / 16) * TAU)) + (chance(i, 9) - 0.5) * 0.4, 'turret');
      look(b, R.hollow, PATTERN.none, 'turret-dark', () => b.lathe([[0.37, 0.9], [0, 0.9]], { segments: 16 }));
    });
    // What is left of the porch: one column up, one down, a piece of the gable on the steps.
    b.at(translation(-0.52, T, 2.0), () => column(b, 1.1, 0.09, R.old, R.oldShade));
    b.at(compose(translation(0.5, T, 2.0)), () => look(b, R.old, PATTERN.none, 'stump', () => {
      b.boxAt([0, 0, 0], [0.27, 0.1, 0.27], { skip: ['bottom'] });
      b.lathe([[0.11, 0.1], [0.095, 0.4], [0, 0.44]], { segments: 10 });
    }));
    b.at(compose(translation(0.95, 0.12, 2.3), rotationY(-0.5), rotationZ(Math.PI / 2 - 0.12)), () => look(b, R.old, PATTERN.none, 'shaft', () => b.lathe([[0.095, 0], [0.085, 0.8]], { segments: 10, capTop: true, capBottom: true })));
    b.at(compose(translation(-1.78, T, 1.0), rotationZ(0.22), scaling(1.2)), () => armillary(b, true));
    for (const [i, [x, y, z, s]] of ([[0.9, T, 1.5, 0.3], [1.25, T, 1.2, 0.22], [0.35, T, 1.75, 0.2], [1.35, 0.1, 2.2, 0.3], [-0.2, 0.16, 2.35, 0.24], [2.2, 0.08, 0.2, 0.26], [1.95, T, 0.1, 0.2], [0.2, T, 0.7, 0.34], [0.75, T, 0.35, 0.28], [-0.95, 0.1, 2.35, 0.2], [-1.6, 0.1, 1.9, 0.26]] as const).entries()) block(b, x, y, z, s, i, i % 3 ? R.old : R.oldShade);
    // A sheet of the dome's lead lying where it slid.
    b.at(compose(translation(1.35, 0.4, 1.75), rotationY(0.7), rotationX(-0.5)), () => look(b, FADED, PATTERN.none, 'sheet', () => {
      const e = (x: number, z: number): number => 0.18 - (x * x + z * z) * 0.5;
      const G = [-0.36, 0, 0.36];
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        const q: Vec3[] = [[G[i]!, 0, G[j + 1]!], [G[i + 1]!, 0, G[j + 1]!], [G[i + 1]!, 0, G[j]!], [G[i]!, 0, G[j]!]].map(([x, , z]) => [x!, e(x!, z!), z!]);
        b.polygon(q);
        b.polygon([...q].reverse());
      }
    }));
    sapling(b, -0.28, T, -0.1, 1.9);
    // Ivy hung over the broken edge of the wall and down inside it, and along the ribs.
    ivy(b, 26, 0.17, (u, i) => ({ p: on(back - 1.22 + 0.16 * Math.sin(i * 2.3), HALL - 0.1 + (i % 2 ? 0.14 : -0.14), T + 0.3 + 1.7 * (1 - u)), t: 0 }), 9);
    ivy(b, 26, 0.18, (u, i) => ({ p: on(back + 1.2 + 0.18 * Math.sin(i * 1.9), HALL - 0.1 + (i % 2 ? 0.14 : -0.14), T + 0.2 + 1.9 * (1 - u)), t: 0 }), 12);
    ivy(b, 20, 0.13, (u, i) => {
      const p = 0.1 + 1.25 * u;
      return { p: on(back + 1.7 + (i % 2 ? 0.05 : -0.05), (DOME + 0.02) * Math.cos(p), WALL + (DOME + 0.02) * Math.sin(p)), t: 0 };
    }, 15);
    flowers(b, [[1.5, T, -0.35], [1.68, T, -0.1], [-0.95, T, 1.75], [0.62, T, 1.72], [-1.3, T, 1.45], [0.3, T, 0.3], [0.1, T, 0.52], [2.3, 0.12, 0.75], [-2.32, 0.12, 0.7], [0.55, T, -0.4]]);
    ivy(b, 30, 0.19, (u, i) => ({ p: on(back - 0.85 + 0.35 * Math.sin(u * 6 + i) * (1 - u) + 0.2 * u, HALL + 0.03, T + 2.1 * u), t: 0 }));
    ivy(b, 24, 0.17, (u, i) => ({ p: on(back + 0.95 + 0.3 * Math.sin(u * 5 + i * 1.7) * (1 - 0.6 * u), HALL + 0.03, T + 1.7 * u), t: 0 }), 3);
    ivy(b, 18, 0.15, (u, i) => ({ p: [SIDE + 0.42 + 0.52 * Math.sin(-0.4 + 0.5 * Math.sin(i * 2.1)), T + 1.5 * u, -0.55 + 0.52 * Math.cos(-0.4 + 0.5 * Math.sin(i * 2.1))], t: 0 }), 6);
    for (const [i, [x, y, z, r]] of ([[1.75, T, -0.7, 0.3], [-1.5, T, 1.2, 0.26], [-0.45, T, 1.85, 0.2], [0.7, T, -1.8, 0.28], [2.36, 0.12, -0.6, 0.22], [-0.3, 0.12, 2.5, 0.16], [0.45, T, 0.25, 0.3], [1.1, T, 1.75, 0.18]] as const).entries()) moss(b, x, y, z, r, i);
    for (const [i, [x, y, z]] of ([[1.45, T, -1.3], [-1.15, T, 1.55], [0.75, T, 1.25], [1.95, 0.1, 1.35], [-2.1, 0.1, 1.2], [0.1, T, 1.35], [-0.72, 0.05, 2.55], [2.45, 0, 0.6]] as const).entries()) weeds(b, x, y, z, 0.28 + 0.16 * chance(i, 2), i);
    return b.build();
  });
}
