// The Boatyard as drawn (Sea 43): the house laid whole (@/core/whole.ts 'boatyard'), and what is set out on the Docks built
// onto it as it grows. Meshes only. Owner: Sea.
//
// Frame: on the floor, the middle of its first square at the origin, +Z out to the water, its other squares to −X. The
// boathouse stands on the first two squares across, straight behind the slip; the paint shop is the third.
//
//   the boathouse   cream boards under a sea-green roof, its whole front open to the water: a tall round-headed door framed
//                   in coral, a boat's hull hung over it for a sign, a round light in the gable
//   the paint shop  a low lean-to against it, a striped awning out over the bench: pots of every colour, oars against the wall
//
// A light, bright place beside the shipyard's timber and iron.

import { compose, rotationY, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { flat, stick } from '@/parts/actors/boats/hull';
import { PALETTE, RAMPS } from '@/style/palette';
import { cached } from './art';

const CREAM = '#f6ecd6', SEA = '#62b0a4', CORAL = '#ee7f62', SUN = PALETTE.yellow, TIMBER = RAMPS.wood[3]!, DARK = '#6b5348', BLUE = RAMPS.roof[1]!;
/** The boathouse's middle line, its half width, its back and front, its eaves and ridge. */
const MID = -0.5, HALF = 0.93, BACK = -0.45, FRONT = 1.42, EAVES = 1.02, RIDGE = 1.78;

/** A round-headed opening, its foot's middle at the origin. */
function arch(w: number, h: number, n = 12): [number, number][] {
  const r = w / 2, out: [number, number][] = [[r, 0]];
  for (let i = 0; i <= n; i++) out.push([Math.cos((i / n) * Math.PI) * r, h - r + Math.sin((i / n) * Math.PI) * r]);
  out.push([-r, 0]);
  return out;
}

/** One pitched roof over x = ±w about its ridge line, from z0 to z1. */
function gable(b: MeshBuilder, w: number, eaves: number, ridge: number, z0: number, z1: number, over: number, color: string, ink: string): void {
  const t = 0.045, dy = ((ridge - eaves) * over) / w;
  b.with({ color, pattern: PATTERN.shingles, ink }, () => {
    for (const s of [1, -1]) {
      const x = s * (w + over), y = eaves - dy;
      flat(b, [[0, ridge + t, z0], [0, ridge + t, z1], [x, y + t, z1], [x, y + t, z0]], [s, 1, 0]);
      flat(b, [[0, ridge, z0], [0, ridge, z1], [x, y, z1], [x, y, z0]], [-s, -1, 0]);
      flat(b, [[x, y, z0], [x, y, z1], [x, y + t, z1], [x, y + t, z0]], [s, 0, 0]);
      for (const [z, d] of [[z0, -1], [z1, 1]] as const) flat(b, [[0, ridge, z], [0, ridge + t, z], [x, y + t, z], [x, y, z]], [0, 0, d]);
    }
  });
}

export function drawBoatyard(b: MeshBuilder): void {
  // The planked floor under all of it, level with the Docks.
  b.with({ color: RAMPS.wood[5]!, pattern: PATTERN.planks, ink: 'floor' }, () => b.box([-2.48, 0, -0.48], [0.48, 0.035, 1.5], { skip: ['bottom'] }));
  // ── the boathouse ──
  b.at(translation(MID, 0, 0), () => {
    b.with({ color: CREAM, pattern: PATTERN.planks, ink: 'walls' }, () => {
      for (const s of [1, -1]) b.box([s > 0 ? HALF - 0.07 : -HALF, 0, BACK], [s > 0 ? HALF : -HALF + 0.07, EAVES, FRONT], { skip: ['bottom'] });
      b.box([-HALF, 0, BACK], [HALF, EAVES, BACK + 0.07], { skip: ['bottom'] });
      flat(b, [[-HALF, EAVES, BACK], [HALF, EAVES, BACK], [0, RIDGE, BACK]], [0, 0, -1]);
    });
    // The front, cut round the great door: the wall each side of it and over it.
    const door = arch(1.42, 1.24, 14), z = FRONT;
    const roofAt = (x: number): number => EAVES + (RIDGE - EAVES) * (1 - Math.abs(x) / HALF);
    b.with({ color: CREAM, pattern: PATTERN.none, ink: 'walls' }, () => {
      for (const s of [1, -1]) flat(b, [[s * 0.71, 0, z], [s * HALF, 0, z], [s * HALF, EAVES, z], [s * 0.71, roofAt(0.71), z]], [0, 0, 1]);
      for (let i = 1; i + 2 < door.length; i++) {
        const [x0, y0] = door[i]!, [x1, y1] = door[i + 1]!;
        flat(b, [[x0, y0, z], [x0, roofAt(x0), z], [x1, roofAt(x1), z], [x1, y1, z]], [0, 0, 1]);
        if (x0 * x1 < 0) flat(b, [[x0, roofAt(x0), z], [0, RIDGE, z], [x1, roofAt(x1), z]], [0, 0, 1]);
      }
    });
    b.with({ color: CORAL, pattern: PATTERN.none, ink: 'door-frame' }, () => {
      for (let i = 0; i + 1 < door.length; i++) {
        const [x0, y0] = door[i]!, [x1, y1] = door[i + 1]!;
        stick(b, [x0, y0, z + 0.01], [x1, y1, z + 0.01], 0.075, 0.06);
      }
    });
    // Within: the dark of it, its back wall warm with a lamp, a half-built dinghy's ribs, the ways running out.
    b.with({ color: DARK, pattern: PATTERN.none, ink: 'inside' }, () => {
      flat(b, [[-HALF + 0.08, 0.04, BACK + 0.09], [HALF - 0.08, 0.04, BACK + 0.09], [HALF - 0.08, EAVES, BACK + 0.09], [0, RIDGE - 0.06, BACK + 0.09], [-HALF + 0.08, EAVES, BACK + 0.09]], [0, 0, 1]);
      for (const s of [1, -1]) flat(b, [[s * (HALF - 0.075), 0.04, BACK + 0.08], [s * (HALF - 0.075), 0.04, FRONT - 0.02], [s * (HALF - 0.075), EAVES, FRONT - 0.02], [s * (HALF - 0.075), EAVES, BACK + 0.08]], [-s, 0, 0]);
    });
    b.with({ color: SUN, pattern: PATTERN.glow, ink: 'lamp' }, () => b.boxAt([0, 0.98, BACK + 0.16], [0.14, 0.18, 0.1]));
    b.with({ color: TIMBER, pattern: PATTERN.none, ink: 'ways' }, () => {
      for (const s of [1, -1]) b.box([s * 0.3 - 0.05, 0.03, BACK + 0.2], [s * 0.3 + 0.05, 0.09, FRONT + 0.08]);
    });
    b.with({ color: SUN, pattern: PATTERN.none, ink: 'oars-hung' }, () => {
      for (const s of [1, -1]) for (const y of [0.5, 0.66]) stick(b, [s * (HALF - 0.1), y, BACK + 0.25], [s * (HALF - 0.1), y + 0.02, FRONT - 0.2], 0.035);
    });
    gable(b, HALF, EAVES, RIDGE, BACK - 0.1, FRONT + 0.16, 0.13, SEA, 'roof');
    b.with({ color: CREAM, pattern: PATTERN.none, ink: 'barge' }, () => {
      for (const s of [1, -1]) stick(b, [0, RIDGE + 0.02, FRONT + 0.17], [s * (HALF + 0.13), EAVES - 0.09, FRONT + 0.17], 0.07, 0.03);
    });
    // The sign: a little hull hung over the door, coral over white; a round light above it.
    b.at(translation(0, 1.36, FRONT + 0.05), () => {
      b.with({ color: BLUE, pattern: PATTERN.none, ink: 'sign' }, () => {
        flat(b, [[-0.24, 0.07, 0.05], [-0.15, -0.03, 0.05], [0.14, -0.03, 0.05], [0.24, 0.07, 0.05]], [0, 0, 1]);
        b.box([-0.17, 0, -0.04], [0.17, 0.06, 0.045]);
      });
      b.with({ color: PALETTE.white, pattern: PATTERN.none, ink: 'sign-sail' }, () => flat(b, [[0.01, 0.08, 0.03], [0.15, 0.08, 0.03], [0.01, 0.27, 0.03]], [0, 0, 1]));
      b.with({ color: SUN, pattern: PATTERN.none, ink: 'sign-jib' }, () => flat(b, [[-0.02, 0.08, 0.03], [-0.13, 0.08, 0.03], [-0.02, 0.22, 0.03]], [0, 0, 1]));
    });
  });
  // Its other three sides, seen from the town as often as its door is: a coral skirting and corner boards, windows with shutters,
  // a lifebuoy by the back door and a pair of oars crossed in the gable.
  b.at(translation(MID, 0, 0), () => {
    b.with({ color: CORAL, pattern: PATTERN.none, ink: 'trim' }, () => {
      for (const s of [1, -1]) {
        b.box([s > 0 ? HALF - 0.02 : -HALF - 0.015, 0, BACK - 0.015], [s > 0 ? HALF + 0.015 : -HALF + 0.02, 0.12, FRONT + 0.012], { skip: ['bottom'] });
        for (const z of [BACK, FRONT - 0.05]) b.box([s > 0 ? HALF - 0.055 : -HALF - 0.02, 0, z - 0.02], [s > 0 ? HALF + 0.02 : -HALF + 0.055, EAVES - 0.02, z + 0.06], { skip: ['bottom'] });
      }
      b.box([-HALF, 0, BACK - 0.015], [HALF, 0.12, BACK + 0.02], { skip: ['bottom'] });
      b.box([-HALF, EAVES - 0.03, BACK - 0.02], [HALF, EAVES + 0.03, BACK + 0.02]);
    });
    /** A window on a wall: `at` its middle low edge, out along (nx, nz). */
    const window = (x: number, y: number, z: number, nx: number, nz: number, id: string): void => {
      const across = (o: number, out: number): [number, number] => [x + nx * out + nz * o, z + nz * out - nx * o];
      const board = (o0: number, o1: number, y0: number, y1: number, out: number): void => {
        const [ax, az] = across(o0, 0), [cx, cz] = across(o1, out);
        b.box([Math.min(ax, cx), y0, Math.min(az, cz)], [Math.max(ax, cx), y1, Math.max(az, cz)]);
      };
      b.with({ color: PALETTE.white, pattern: PATTERN.none, ink: `${id}-frame` }, () => board(-0.17, 0.17, y, y + 0.36, 0.02));
      b.with({ color: PALETTE.glass, pattern: PATTERN.glass, ink: id }, () => {
        board(-0.135, -0.01, y + 0.035, y + 0.325, 0.032);
        board(0.01, 0.135, y + 0.035, y + 0.325, 0.032);
      });
      b.with({ color: SEA, pattern: PATTERN.none, ink: `${id}-shutters` }, () => {
        board(-0.29, -0.18, y - 0.01, y + 0.37, 0.035);
        board(0.18, 0.29, y - 0.01, y + 0.37, 0.035);
      });
      b.with({ color: TIMBER, pattern: PATTERN.none, ink: `${id}-box` }, () => board(-0.17, 0.17, y - 0.08, y - 0.005, 0.09));
      b.with({ color: SUN, pattern: PATTERN.none, ink: `${id}-flowers` }, () => {
        for (const o of [-0.11, 0, 0.11]) board(o - 0.035, o + 0.035, y - 0.01, y + 0.045, 0.08);
      });
    };
    window(HALF, 0.42, 0.02, 1, 0, 'win-a');
    window(HALF, 0.42, 0.9, 1, 0, 'win-b');
    window(0.42, 0.42, BACK, 0, -1, 'win-c');
    window(-HALF, 0.42, 1.02, -1, 0, 'win-d');
    // The back door, and the lifebuoy beside it.
    b.with({ color: BLUE, pattern: PATTERN.planks, ink: 'back-door' }, () => b.box([-0.62, 0.02, BACK - 0.03], [-0.26, 0.7, BACK]));
    b.with({ color: PALETTE.white, pattern: PATTERN.none, ink: 'back-door-frame' }, () => {
      b.box([-0.67, 0.02, BACK - 0.035], [-0.62, 0.75, BACK]);
      b.box([-0.26, 0.02, BACK - 0.035], [-0.21, 0.75, BACK]);
      b.box([-0.67, 0.7, BACK - 0.035], [-0.21, 0.76, BACK]);
    });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, c = ((i + 1) / 12) * Math.PI * 2, r = 0.115;
      b.with({ color: Math.floor(i / 1.5) % 2 ? PALETTE.white : CORAL, pattern: PATTERN.none, ink: `buoy${Math.floor(i / 1.5) % 2}` }, () => stick(b, [Math.cos(a) * r, 0.58 + Math.sin(a) * r, BACK - 0.045], [Math.cos(c) * r, 0.58 + Math.sin(c) * r, BACK - 0.045], 0.055));
    }
    b.with({ color: SUN, pattern: PATTERN.none, ink: 'oars-crossed' }, () => {
      for (const s of [1, -1]) {
        stick(b, [-s * 0.34, 1.12, BACK - 0.03], [s * 0.2, 1.5, BACK - 0.03], 0.035, 0.02);
        stick(b, [s * 0.14, 1.455, BACK - 0.035], [s * 0.27, 1.55, BACK - 0.035], 0.08, 0.02);
      }
    });
    // On the ridge, a vane: a little sloop that never comes home.
    b.with({ color: DARK, pattern: PATTERN.none, ink: 'vane-post' }, () => stick(b, [0, RIDGE, 0.3], [0, RIDGE + 0.42, 0.3], 0.03));
    b.with({ color: SUN, pattern: PATTERN.none, ink: 'vane' }, () => {
      b.box([-0.012, RIDGE + 0.4, 0.13], [0.012, RIDGE + 0.45, 0.5]);
      for (const s of [1, -1]) {
        flat(b, [[s * 0.012, RIDGE + 0.47, 0.32], [s * 0.012, RIDGE + 0.72, 0.32], [s * 0.012, RIDGE + 0.47, 0.5]], [s, 0, 0]);
        flat(b, [[s * 0.012, RIDGE + 0.47, 0.3], [s * 0.012, RIDGE + 0.66, 0.3], [s * 0.012, RIDGE + 0.47, 0.16]], [s, 0, 0]);
      }
    });
  });
  // ── the paint shop: a lean-to, its bench under a striped awning ──
  const x0 = -2.42, x1 = MID - HALF, zb = -0.36, zf = 0.62, hi = 0.92, lo = 0.68;
  b.with({ color: SEA, pattern: PATTERN.planks, ink: 'shop' }, () => {
    b.box([x0, 0, zb], [x0 + 0.06, lo, zf], { skip: ['bottom'] });
    b.box([x0, 0, zb], [x1, lo, zb + 0.06], { skip: ['bottom'] });
    b.box([x0, 0, zf - 0.06], [x1, lo, zf], { skip: ['bottom'] });
    for (const [z, d] of [[zb, -1], [zf, 1]] as const) flat(b, [[x0, lo, z], [x1, lo, z], [x1, hi, z]], [0, 0, d]);
  });
  b.with({ color: CORAL, pattern: PATTERN.shingles, ink: 'shop-roof' }, () => {
    const z0 = zb - 0.08, z1 = zf + 0.08, xo = x0 - 0.1, yo = lo - 0.03;
    flat(b, [[xo, yo + 0.04, z0], [xo, yo + 0.04, z1], [x1, hi + 0.05, z1], [x1, hi + 0.05, z0]], [-0.3, 1, 0]);
    flat(b, [[xo, yo, z0], [xo, yo, z1], [x1, hi, z1], [x1, hi, z0]], [0.3, -1, 0]);
    flat(b, [[xo, yo, z0], [xo, yo, z1], [xo, yo + 0.04, z1], [xo, yo + 0.04, z0]], [-1, 0, 0]);
    for (const [z, d] of [[z0, -1], [z1, 1]] as const) flat(b, [[xo, yo, z], [xo, yo + 0.04, z], [x1, hi + 0.05, z], [x1, hi, z]], [0, 0, d]);
  });
  b.with({ color: PALETTE.white, pattern: PATTERN.none, ink: 'shop-window-frame' }, () => b.boxAt([x0 - 0.005, 0.27, 0.13], [0.03, 0.3, 0.36]));
  b.with({ color: PALETTE.glass, pattern: PATTERN.glass, ink: 'shop-window' }, () => b.boxAt([x0 - 0.02, 0.3, 0.13], [0.02, 0.24, 0.3]));
  // The awning: stripes of coral and white, sloping down over the bench.
  const n = 6, wA = (x1 - x0) / n;
  for (let i = 0; i < n; i++)
    b.with({ color: i % 2 ? PALETTE.white : SUN, pattern: PATTERN.none, ink: 'awning' }, () => {
      const a = x0 + i * wA, c = a + wA;
      flat(b, [[a, 0.62, zf], [c, 0.62, zf], [c, 0.46, 1.2], [a, 0.46, 1.2]], [0, 1, 0.3]);
      flat(b, [[a, 0.605, zf], [c, 0.605, zf], [c, 0.445, 1.2], [a, 0.445, 1.2]], [0, -1, -0.3]);
      flat(b, [[a, 0.46, 1.2], [c, 0.46, 1.2], [c, 0.38, 1.21], [a, 0.38, 1.21]], [0, 0, 1]);
    });
  b.with({ color: TIMBER, pattern: PATTERN.none, ink: 'shop-posts' }, () => {
    for (const x of [x0 + 0.04, x1 - 0.06]) b.box([x - 0.022, 0, 1.13], [x + 0.022, 0.47, 1.175], { skip: ['bottom'] });
    b.box([x0 + 0.1, 0.03, 0.72], [x1 - 0.1, 0.25, 0.94]);
  });
  // Pots of paint along the bench, and spilt on the boards.
  [CORAL, BLUE, SUN, SEA, PALETTE.white].forEach((c, i) => {
    const x = x0 + 0.18 + i * 0.145;
    b.with({ color: PALETTE.metal, pattern: PATTERN.none, ink: `pot${i}` }, () => b.at(translation(x, 0.25, 0.83), () => b.lathe([[0.045, 0], [0.045, 0.085], [0.036, 0.085], [0.036, 0.07], [0, 0.07]], { segments: 8 })));
    b.with({ color: c, pattern: PATTERN.none, ink: `paint${i}` }, () => b.at(translation(x, 0.322, 0.83), () => b.lathe([[0.037, 0], [0, 0.002]], { segments: 8 })));
  });
  b.with({ color: RAMPS.wood[1]!, pattern: PATTERN.none, ink: 'oars' }, () => {
    for (let i = 0; i < 3; i++) stick(b, [x0 - 0.14, 0.03, 0.42 + i * 0.09], [x0 - 0.03, 0.66, 0.36 + i * 0.09], 0.03);
  });
  b.with({ color: PALETTE.path, pattern: PATTERN.none, ink: 'rope' }, () => b.at(translation(x0 + 0.3, 0.035, 1.36), () => b.lathe([[0.12, 0], [0.13, 0.03], [0.12, 0.07], [0.06, 0.07], [0.055, 0]], { segments: 12 })));
}

// ── what is set out as it grows ──────────────────────────────────────────
// Each stands on one Dock square, its foot's middle at the origin.

/** A dinghy bottom up on two trestles, freshly painted. */
function upturned(color: string, keel: string): (b: MeshBuilder) => void {
  return (b) => {
    b.with({ color: TIMBER, ink: 'trestles' }, () => {
      for (const z of [-0.24, 0.24]) {
        for (const s of [1, -1]) stick(b, [s * 0.2, 0, z], [s * 0.05, 0.26, z], 0.035);
        stick(b, [-0.22, 0.25, z], [0.22, 0.25, z], 0.04);
      }
    });
    const ts = [0, 0.15, 0.35, 0.6, 0.8, 0.93, 1], zAt = (t: number): number => -0.44 + 0.9 * t, w = (t: number): number => 0.2 * (t < 0.4 ? 0.7 + 0.3 * (t / 0.4) : Math.sqrt(Math.max(0, 1 - ((t - 0.4) / 0.6) ** 2.2)));
    b.with({ color, ink: 'boat' }, () => {
      for (let i = 0; i + 1 < ts.length; i++) {
        const a = ts[i]!, c = ts[i + 1]!, ring = (t: number): Vec3[] => [0, 1, 2, 3, 4].map((k) => { const th = (k / 4) * Math.PI; return [Math.cos(th) * w(t), 0.27 + Math.sin(th) ** 0.8 * 0.17, zAt(t)]; });
        const p = ring(a), q = ring(c);
        for (let k = 0; k < 4; k++) flat(b, [p[k]!, q[k]!, q[k + 1]!, p[k + 1]!], [Math.cos(((k + 0.5) / 4) * Math.PI), 1, 0]);
      }
      flat(b, [0, 1, 2, 3, 4].map((k): Vec3 => { const th = (k / 4) * Math.PI; return [Math.cos(th) * w(0), 0.27 + Math.sin(th) ** 0.8 * 0.17, zAt(0)]; }), [0, 0, -1]);
    });
    b.with({ color: keel, ink: 'boat-keel' }, () => b.box([-0.015, 0.43, -0.42], [0.015, 0.47, 0.34]));
  };
}
/** A sail hung out to dry on a pole between two posts. */
function drying(a: string, c: string): (b: MeshBuilder) => void {
  return (b) => {
    b.with({ color: TIMBER, ink: 'posts' }, () => {
      for (const s of [1, -1]) stick(b, [s * 0.42, 0, 0], [s * 0.42, 0.98, 0], 0.045);
      stick(b, [-0.46, 0.95, 0], [0.46, 0.95, 0], 0.035);
    });
    for (let i = 0; i < 5; i++)
      b.with({ color: i % 2 ? c : a, ink: 'sail' }, () => {
        const x0 = -0.37 + i * 0.148, x1 = x0 + 0.148, f = (k: number): number => 0.03 + 0.04 * Math.sin((k / 5) * Math.PI);
        for (const s of [1, -1]) flat(b, [[x0, 0.94, s * 0.012], [x1, 0.94, s * 0.012], [x1, 0.24 + 0.05 * Math.abs(i - 1.5), f(i + 1) + s * 0.012], [x0, 0.24 + 0.05 * Math.abs(i - 2.5), f(i) + s * 0.012]], [0, 0.1, s]);
      });
  };
}
/** Spars in a rack, and a stack of bright buoys. */
const spars = (b: MeshBuilder): void => {
  b.with({ color: TIMBER, ink: 'rack' }, () => {
    for (const z of [-0.3, 0.3]) for (const s of [1, -1]) stick(b, [s * 0.17 - 0.12, 0, z], [s * 0.17 - 0.12, 0.36, z], 0.04);
    for (const z of [-0.3, 0.3]) stick(b, [-0.3, 0.1, z], [0.06, 0.1, z], 0.04);
  });
  b.with({ color: RAMPS.wood[5]!, ink: 'spars' }, () => {
    for (const [x, y] of [[-0.22, 0.14], [-0.13, 0.14], [-0.04, 0.14], [-0.175, 0.21], [-0.085, 0.21]] as const) stick(b, [x, y, -0.46], [x, y, 0.46], 0.065);
  });
  [[0.28, 0, -0.2, CORAL], [0.3, 0, 0.12, SUN], [0.27, 0.19, -0.04, PALETTE.white]].forEach(([x, y, z, c], i) => {
    b.with({ color: c as string, ink: `buoy${i}` }, () => b.at(translation(x as number, y as number, z as number), () => b.lathe([[0.02, 0], [0.11, 0.05], [0.12, 0.12], [0.06, 0.21], [0.015, 0.27], [0, 0.27]], { segments: 10 })));
  });
};
/** Crates of gear, a coil of rope, a cask of pitch. */
const crates = (b: MeshBuilder): void => {
  b.with({ color: RAMPS.wood[2]!, ink: 'crates' }, () => {
    b.at(compose(translation(-0.18, 0, -0.14), rotationY(0.2)), () => b.boxAt([0, 0, 0], [0.34, 0.28, 0.34], { skip: ['bottom'] }));
    b.at(compose(translation(-0.2, 0.28, -0.12), rotationY(-0.25)), () => b.boxAt([0, 0, 0], [0.24, 0.2, 0.24], { skip: ['bottom'] }));
  });
  b.with({ color: DARK, ink: 'cask' }, () => b.at(translation(0.24, 0, -0.2), () => b.lathe([[0.11, 0], [0.145, 0.14], [0.11, 0.28], [0, 0.28]], { segments: 10 })));
  b.with({ color: PALETTE.path, ink: 'coil' }, () => b.at(translation(0.12, 0, 0.24), () => b.lathe([[0.14, 0], [0.15, 0.04], [0.14, 0.08], [0.07, 0.08], [0.065, 0]], { segments: 12 })));
};
export const BOATYARD_THINGS: readonly { name: string; draw(b: MeshBuilder): void }[] = [
  { name: 'dinghy-coral', draw: upturned(CORAL, PALETTE.white) },
  { name: 'sail-sun', draw: drying(SUN, PALETTE.white) },
  { name: 'spars', draw: spars },
  { name: 'dinghy-blue', draw: upturned(BLUE, SUN) },
  { name: 'crates', draw: crates },
  { name: 'sail-coral', draw: drying(CORAL, PALETTE.white) },
];
export function boatyardThing(i: number): MeshData {
  const th = BOATYARD_THINGS[i % BOATYARD_THINGS.length]!;
  return cached(`boatyard-${th.name}`, () => {
    const b = new MeshBuilder({ ink: `boatyard-${th.name}` });
    th.draw(b);
    return b.build();
  });
}

/** The flagstaff at the paint shop's back corner, with a pennant a level: foot at the origin, the pennants streaming to +X. */
export const STAFF_AT: Vec3 = [-2.28, 0, 1.36];
const PENNANTS = [CORAL, SUN, BLUE, PALETTE.white, SEA];
export function boatyardStaff(level: number): MeshData {
  return cached(`boatyard-staff${level}`, () => {
    const b = new MeshBuilder({ ink: 'boatyard-staff' });
    b.with({ color: PALETTE.white, ink: 'staff' }, () => {
      b.lathe([[0.035, 0], [0.022, 2.5], [0, 2.5]], { segments: 7 });
    });
    b.with({ color: SUN, ink: 'truck' }, () => b.at(translation(0, 2.5, 0), () => b.lathe([[0, 0], [0.045, 0.03], [0.045, 0.06], [0, 0.09]], { segments: 7 })));
    for (let i = 0; i < level; i++) {
      const y = 2.42 - i * 0.24;
      b.with({ color: PENNANTS[i % PENNANTS.length]!, ink: `pennant${i}`, sway: (x) => 0.35 * Math.max(0, x) }, () => {
        for (const s of [1, -1]) flat(b, [[0.02, y, s * 0.004], [0.02, y - 0.19, s * 0.004], [0.6, y - 0.095, s * 0.004]], [0, 0, s]);
      });
    }
    return b.build();
  });
}
