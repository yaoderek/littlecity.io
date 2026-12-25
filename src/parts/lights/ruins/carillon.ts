// The Carillon (Home 35): a slim white bell tower on an open arched foot, a clock on each side, its belfry full of gold
// bells under a green copper cap; in the arch of its foot the great brass drum that plays them, turning. In ruin: the tower
// broken at half its height, one clock hanging, the great bell cracked on the ground, the drum rusted fast in its cradle.
// Frame and hand: ./kit.ts. Five squares across. The drum is a mesh of its own, its axle along X (src/life/lights/ruins).

import { compose, rotationX, rotationY, rotationZ, scaling, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { ball, ring, TAU } from '@/parts/monuments/kit';
import { cached } from '../art';
import { bell, block, brokenRun, chance, column, flowers, headed, ivy, look, moss, RUIN_LOOK as R, sapling, weeds, window } from './kit';

const COPPER = '#5fae97', COPPER_DARK = '#478a78', ROSE = '#d98a76', OLD_COPPER = '#8fae9f', INK = '#3a3f58';
/** The terrace, the foot's top, the shaft's top, the belfry's top; half-widths of each. */
const T = 0.34, FOOT = 2.2, SHAFT = 4.5, BELL = 6.0, HF = 1.42, HS = 0.98;
export const CARILLON = { at: [0, 1.28, 0.2] as const, r: 0.72 } as const;

const four = (b: MeshBuilder, fn: (i: number) => void): void => {
  for (let i = 0; i < 4; i++) b.at(rotationY((i * Math.PI) / 2), () => fn(i));
};

function base(b: MeshBuilder, old: boolean): void {
  look(b, old ? R.oldShade : R.shade, PATTERN.stone, 'foot', () => b.box([-2.3, -1.2, -2.0], [2.3, T - 0.08, 2.0], { skip: ['bottom', 'top'] }));
  look(b, old ? R.old : R.trim, PATTERN.paving, 'yard', () => b.box([-2.38, T - 0.08, -2.08], [2.38, T, 2.08], { skip: ['bottom'] }));
  look(b, old ? R.old : R.trim, PATTERN.none, 'steps', () => {
    b.box([-1.0, -0.4, 2.08], [1.0, T - 0.12, 2.32], { skip: ['bottom', 'n'] });
    b.box([-1.12, -0.4, 2.32], [1.12, T - 0.24, 2.54], { skip: ['bottom', 'n'] });
  });
}

function clock(b: MeshBuilder, r: number, old: boolean, hands: readonly [number, number]): void {
  const disc = (q: number, z: number): void => void b.at(rotationX(Math.PI / 2), () => b.lathe([[q, 0], [q, z], [0, z]], { segments: 26 }));
  look(b, old ? '#a4925f' : R.gold, PATTERN.none, 'clock-rim', () => disc(r + 0.08, 0.07));
  look(b, old ? '#dcd8c8' : '#fffdf4', PATTERN.none, 'clock', () => disc(r, 0.085));
  look(b, old ? R.oldDark : INK, PATTERN.none, 'clock-marks', () => {
    for (let i = 0; i < 12; i++) if (!old || i % 5 !== 2) b.at(compose(rotationZ((-i / 12) * TAU), translation(0, r * 0.82, 0.092)), () => b.box([-0.02, i % 3 ? -0.03 : -0.06, 0], [0.02, 0.05, 0.008], { skip: ['n'] }));
    hands.forEach((a, k) => b.at(compose(rotationZ(-a), translation(0, 0, 0.1)), () => b.box([-0.024, -0.06, 0], [0.024, r * (k ? 0.76 : 0.5), 0.012], { skip: ['n'] })));
  });
}

/** The brass drum about its axle (along X): its pins stand in rows, as a music box's. */
export function carillonDrum(): MeshData {
  return cached('ruin-carillon-drum', () => {
    const b = new MeshBuilder({ ink: 'carillon-drum' });
    drum(b, false);
    return b.build();
  });
}
function drum(b: MeshBuilder, old: boolean): void {
  const { r } = CARILLON, h = 0.86, body = old ? R.rust : R.brass, dark = old ? '#7a5240' : R.brassDark;
  b.at(rotationZ(-Math.PI / 2), () => {
    look(b, body, PATTERN.none, 'drum', () => b.lathe([[r, -h], [r, h]], { segments: 28 }));
    look(b, dark, PATTERN.none, 'drum-rim', () => {
      for (const y of [-h - 0.02, -0.3, 0.26, h - 0.05]) ring(b, r + 0.005, y, 0.07, 0.05, 28);
    });
    look(b, old ? '#86604a' : '#e9bd58', PATTERN.none, 'drum-end', () => b.lathe([[r, -h], [r, h], [0, h]].slice(1) as [number, number][], { segments: 28 }));
    look(b, dark, PATTERN.none, 'axle', () => b.lathe([[0.09, -1.12], [0.09, 1.12]], { segments: 10, capTop: true, capBottom: true }));
  });
  look(b, old ? '#a7785a' : '#fff0b8', PATTERN.none, 'pins', () => {
    for (let k = 0; k < 9; k++) for (let i = 0; i < 14; i++) if (chance(i + k * 14, 6) < 0.42) b.at(compose(rotationX(((i + 0.5 * (k % 2)) / 14) * TAU), translation(-0.72 + k * 0.18, r, 0)), () => b.box([-0.03, -0.01, -0.03], [0.03, 0.075, 0.03], { skip: ['bottom'] }));
  });
}

export function carillonWhole(): MeshData {
  return cached('ruin-carillon', () => {
    const b = new MeshBuilder({ ink: 'carillon' });
    base(b, false);
    // The foot: four corner piers and the arches between; front and back open, the drum seen in it.
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      look(b, R.stone, PATTERN.stone, 'pier', () => b.boxAt([x * (HF - 0.24), T, z * (HF - 0.24)], [0.48, FOOT - T, 0.48], { skip: ['bottom', 'top'] }));
      look(b, R.trim, PATTERN.none, 'pier-foot', () => b.boxAt([x * (HF - 0.24), T, z * (HF - 0.24)], [0.6, 0.2, 0.6], { skip: ['bottom'] }));
    }
    look(b, R.shade, PATTERN.none, 'floor-over', () => b.box([-HF, FOOT - 0.1, -HF], [HF, FOOT, HF]));
    look(b, R.shade, PATTERN.stone, 'back', () => b.box([-HF + 0.4, T, -HF + 0.06], [HF - 0.4, FOOT, -HF + 0.2], { skip: ['bottom', 'top'] }));
    four(b, (i) => {
      // The arch over each opening: its spandrel cut in steps round the curve.
      const w = HF - 0.48, y0 = FOOT - 0.1 - w * 0.72, n = 12;
      look(b, R.stone, PATTERN.none, 'spandrel', () => {
        for (const z of [HF - 0.005, HF - 0.4]) for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI, c = ((k + 1) / n) * Math.PI, P = (t: number): Vec3 => [w * Math.cos(t), y0 + w * 0.68 * Math.sin(t), z];
          const p = P(a), q = P(c), up = FOOT - 0.08;
          if (z > HF - 0.1) b.quad([q[0], q[1], z], [p[0], p[1], z], [p[0], up, z], [q[0], up, z]);
          else b.quad([p[0], p[1], z], [q[0], q[1], z], [q[0], up, z], [p[0], up, z]);
          b.quad([p[0], p[1], HF - 0.4], [p[0], p[1], HF], [q[0], q[1], HF], [q[0], q[1], HF - 0.4]);
        }
      });
      look(b, ROSE, PATTERN.none, 'arch', () => {
        for (let k = 0; k < 11; k++) b.at(compose(translation(0, y0, HF), rotationZ(((k + 0.5) / 11 - 0.5) * Math.PI)), () => b.box([-0.085, w * 0.7, -0.02], [0.085, w * 0.7 + (k === 5 ? 0.24 : 0.17), 0.045 + (k === 5 ? 0.03 : 0)], { skip: ['n'] }));
      });
      look(b, R.trim, PATTERN.none, 'cornice', () => b.box([-HF - 0.12, FOOT, HF - 0.3], [HF + 0.12, FOOT + 0.14, HF + 0.12]));
      // The shaft over it: two tall windows, a rose band, the clock.
      if (i !== 2) for (const x of [-0.42, 0.42]) b.at(translation(x, FOOT + 0.3, HS), () => window(b, `shaft${i}${x}`, 0.26, 0.7));
      look(b, ROSE, PATTERN.none, 'band', () => b.box([-HS - 0.03, FOOT + 1.12, HS - 0.1], [HS + 0.03, FOOT + 1.2, HS + 0.03]));
      b.at(translation(0, SHAFT - 0.62, HS + 0.02), () => {
        // The clock stands up into its own little gable.
        look(b, R.trim, PATTERN.none, 'clock-stand', () => b.polygon(headed(1.2, 1.3, 0).map(([x, y, z]): Vec3 => [x, y - 0.7, z])));
        look(b, R.shade, PATTERN.none, 'clock-stand', () => b.polygon(headed(1.2, 1.3, -0.05).map(([x, y, z]): Vec3 => [x, y - 0.7, z]).reverse()));
        clock(b, 0.5, false, [TAU * 0.84, TAU * 0.1]);
      });
      look(b, R.trim, PATTERN.none, 'shaft-top', () => b.box([-HS - 0.14, SHAFT, HS - 0.3], [HS + 0.14, SHAFT + 0.12, HS + 0.14]));
      look(b, R.trim, PATTERN.none, 'corner', () => b.box([HS - 0.14, FOOT + 0.1, HS - 0.14], [HS + 0.045, SHAFT, HS + 0.045], { skip: ['bottom', 'top'] }));
      // The belfry: open, a column at each corner and one between, bells hung in every bay.
      for (const x of [-0.86, 0, 0.86]) if (x < 0.8) b.at(translation(x, SHAFT + 0.12, 0.86), () => column(b, BELL - SHAFT - 0.12, x ? 0.085 : 0.06));
      for (const x of [-0.43, 0.43]) {
        b.at(translation(x, BELL - 0.16, 0.78), () => bell(b, 0.23));
        b.at(translation(x, BELL - 0.72, 0.78), () => bell(b, 0.15));
      }
      look(b, R.trim, PATTERN.none, 'belfry-top', () => b.box([-1.02, BELL, 0.6], [1.02, BELL + 0.16, 1.06]));
      look(b, ROSE, PATTERN.none, 'belfry-rail', () => b.box([-0.86, SHAFT + 0.36, 0.84], [0.86, SHAFT + 0.42, 0.89]));
      for (const x of [-1.0]) b.at(translation(x, BELL + 0.16, 1.0), () => look(b, R.gold, PATTERN.none, 'finial', () => {
        b.lathe([[0.07, 0], [0.04, 0.12], [0.02, 0.2]], { segments: 8 });
        ball(b, 0, 0.25, 0, 0.07, 0.07, 8);
      }));
    });
    look(b, R.stone, PATTERN.plaster, 'shaft', () => b.box([-HS, FOOT, -HS], [HS, SHAFT, HS], { skip: ['bottom'] }));
    look(b, R.shade, PATTERN.none, 'belfry-roof', () => b.box([-0.95, BELL - 0.04, -0.95], [0.95, BELL + 0.06, 0.95]));
    // A lamp on the belfry's floor, lit at dusk.
    look(b, '#ffe6a8', PATTERN.glass, 'belfry-light', () => ball(b, 0, SHAFT + 0.3, 0, 0.26, 0.2, 12));
    // The great bell in the middle.
    b.at(translation(0, BELL - 0.12, 0), () => bell(b, 0.42));
    // The cap: copper, swelling and drawn in to a lantern and a gold spike.
    look(b, COPPER, PATTERN.none, 'cap', () => b.lathe([[1.0, BELL + 0.14], [1.1, BELL + 0.32], [1.04, BELL + 0.58], [0.78, BELL + 0.86], [0.46, BELL + 1.06], [0.3, BELL + 1.26], [0.24, BELL + 1.44]], { segments: 8 }));
    look(b, COPPER_DARK, PATTERN.none, 'cap-ribs', () => {
      for (let i = 0; i < 8; i++) {
        const pts: [number, number][] = [[1.1, 0.32], [1.04, 0.58], [0.78, 0.86], [0.46, 1.06], [0.3, 1.26]];
        for (let k = 0; k + 1 < pts.length; k++) {
          const [r0, y0] = pts[k]!, [r1, y1] = pts[k + 1]!, len = Math.hypot(r1 - r0, y1 - y0);
          b.at(compose(rotationY((i / 8) * TAU), translation(0, BELL + y0, r0), rotationX(-Math.atan2(r0 - r1, y1 - y0))), () => b.box([-0.03, 0, -0.02], [0.03, len, 0.035], { skip: ['n'] }));
        }
      }
    });
    look(b, R.gold, PATTERN.none, 'spike', () => {
      ring(b, 0.27, BELL + 1.42, 0.08, 0.05, 14);
      b.lathe([[0.2, BELL + 1.46], [0.13, BELL + 1.6], [0.035, BELL + 1.72], [0.02, BELL + 2.15]], { segments: 10 });
      ball(b, 0, BELL + 1.86, 0, 0.09, 0.09, 10);
    });
    // The drum's cradle.
    look(b, R.shade, PATTERN.none, 'cradle', () => {
      for (const x of [-1.04, 1.04]) b.box([x - 0.08, T, CARILLON.at[2] - 0.2], [x + 0.08, CARILLON.at[1] + 0.02, CARILLON.at[2] + 0.2], { skip: ['bottom'] });
    });
    // Two clipped trees in tubs, one on each side of the steps.
    for (const x of [-1.9, 1.9]) {
      b.at(translation(x, 0, 1.6), () => {
        look(b, ROSE, PATTERN.none, 'tub', () => b.lathe([[0.17, T], [0.24, T + 0.28], [0, T + 0.28]], { segments: 12 }));
        look(b, '#6fae62', PATTERN.leaves, 'clipped', () => {
          ball(b, 0, T + 0.55, 0, 0.29, 0.27, 12);
          ball(b, 0, T + 0.95, 0, 0.19, 0.18, 12);
        });
      });
    }
    return b.build();
  });
}

export function carillonRuin(): MeshData {
  return cached('ruin-carillon-old', () => {
    const b = new MeshBuilder({ ink: 'carillon-old' }), j = (i: number): number => (chance(i, 4) - 0.5) * 0.35;
    base(b, true);
    // The foot's piers, the front left one down; two arches still hold up a corner of the shaft at the back.
    for (const [x, z, h] of [[-1, -1, FOOT - T], [1, -1, FOOT - T], [1, 1, FOOT - T], [-1, 1, 0.7]] as const) {
      look(b, R.old, PATTERN.stone, 'pier', () => b.boxAt([x * (HF - 0.24), T, z * (HF - 0.24)], [0.48, h, 0.48], { skip: ['bottom'] }));
      look(b, R.oldShade, PATTERN.none, 'pier-foot', () => b.boxAt([x * (HF - 0.24), T, z * (HF - 0.24)], [0.6, 0.2, 0.6], { skip: ['bottom'] }));
    }
    look(b, R.oldShade, PATTERN.stone, 'back', () => b.box([-HF + 0.4, T, -HF + 0.06], [HF - 0.4, FOOT, -HF + 0.2], { skip: ['bottom', 'top'] }));
    // What the arch springs from, broken off: stones stepping out from the right pier.
    look(b, R.old, PATTERN.none, 'arch', () => {
      for (let k = 0; k < 5; k++) b.at(compose(translation(0, FOOT - 0.1 - 0.68, HF - 0.24), rotationZ(-((4.6 - k) / 5) * Math.PI * 0.5 - 0.1 * k * 0)), () => b.box([-0.12, 0.66, -0.2], [0.12, 0.9, 0.2]));
      b.box([HF - 0.46, FOOT - 0.02, -HF], [HF + 0.1, FOOT + 0.14, HF + 0.06]);
      b.box([-HF - 0.1, FOOT - 0.02, -HF - 0.06], [HF + 0.1, FOOT + 0.14, -HF + 0.5]);
    });
    // The shaft: the back corner stands, broken in steps down both sides.
    const y = FOOT + 0.12;
    brokenRun(b, [-HS, y, -HS + 0.1], [HS, y, -HS + 0.1], 10, (u) => 0.7 + 1.9 * u + j(u * 40));
    brokenRun(b, [HS - 0.1, y, HS], [HS - 0.1, y, -HS], 10, (u) => 0.35 + 2.2 * u * u + j(u * 60), [[0.22, 0.36]]);
    look(b, R.oldShade, PATTERN.none, 'corner', () => b.box([HS - 0.14, y, -HS - 0.05], [HS + 0.05, y + 2.35, -HS + 0.14], { skip: ['bottom'] }));
    // One clock still up on the right wall, hanging askew.
    b.at(compose(translation(HS + 0.03, y + 1.0, -0.42), rotationY(Math.PI / 2), rotationZ(0.24)), () => clock(b, 0.46, true, [TAU * 0.52, TAU * 0.3]));
    // Another lies on the steps.
    b.at(compose(translation(-0.95, T + 0.16, 2.02), rotationY(-0.35), rotationX(-0.9)), () => clock(b, 0.5, true, [TAU * 0.7, TAU * 0.05]));
    // The cap where it fell: half its copper, on its side at the left.
    b.at(compose(translation(-1.55, T + 0.34, -0.1), rotationY(0.5), rotationZ(1.25), scaling(0.86)), () => {
      const prof: [number, number][] = [[1.0, -0.3], [1.1, -0.12], [1.04, 0.14], [0.78, 0.42], [0.46, 0.62], [0.3, 0.82]];
      look(b, OLD_COPPER, PATTERN.none, 'cap', () => b.lathe(prof, { segments: 8 }));
      look(b, '#4f6a62', PATTERN.none, 'cap-in', () => b.lathe([[0, 0.3], [0.95, -0.28]], { segments: 8 }));
      look(b, '#a4925f', PATTERN.none, 'spike', () => b.lathe([[0.2, 0.84], [0.13, 1.0], [0.03, 1.12], [0.02, 1.4]], { segments: 8 }));
    });
    // The great bell, down on the front of the yard and cracked; small ones round it.
    b.at(compose(translation(0.62, T + 0.86, 1.62), rotationY(0.6), rotationZ(0.42)), () => {
      bell(b, 0.5, '#a5915a', '#6d5f3c');
      look(b, '#4a4030', PATTERN.none, 'crack', () => b.box([-0.02, -0.86, 0.36], [0.025, -0.42, 0.45]));
    });
    for (const [i, [x, z, r]] of ([[1.55, 1.25, 0.2], [-0.15, 1.35, 0.15], [1.95, 0.35, 0.16]] as const).entries()) b.at(compose(translation(x, T + r * 0.9, z), rotationY(i * 1.7), rotationZ(1.4)), () => bell(b, r, i % 2 ? '#98a27a' : '#a5915a', '#6d5f3c'));
    // The drum, rusted fast, one end out of its cradle.
    b.at(compose(translation(0.1, CARILLON.at[1] - 0.22, 0.0), rotationZ(0.16)), () => drum(b, true));
    look(b, R.oldShade, PATTERN.none, 'cradle', () => b.box([0.96, T, -0.2], [1.12, CARILLON.at[1], 0.2], { skip: ['bottom'] }));
    for (const [i, [x, py, z, s]] of ([[-0.9, T, 0.95, 0.34], [-1.35, T, 1.1, 0.26], [-0.5, T, 1.0, 0.22], [1.9, T, 1.65, 0.28], [2.2, T, -0.9, 0.24], [-2.0, T, 1.3, 0.3], [0.1, 0.12, 2.45, 0.26], [1.35, 0.05, 2.4, 0.3], [-1.75, 0.02, 2.35, 0.24], [2.45, 0, 0.9, 0.24], [0.0, T, 0.9, 0.18]] as const).entries()) block(b, x, py, z, s, i, i % 3 ? R.old : R.oldShade);
    sapling(b, -0.55, T, -0.55, 2.3);
    ivy(b, 34, 0.18, (u, i) => ({ p: [HF - 0.05 + 0.1 * Math.sin(i), T + 2.0 * u, HF - 0.25 + 0.28 * Math.sin(i * 2.2)], t: 0 }), 3);
    ivy(b, 30, 0.17, (u, i) => ({ p: [HS - 0.35 + 0.35 * Math.sin(i * 1.9), y + 1.9 * u, -HS + 0.24], t: 0 }), 6);
    ivy(b, 18, 0.15, (u, i) => ({ p: [HS + 0.04, y + 0.2 + 1.7 * u, -HS + 0.2 + 0.2 * Math.sin(i * 2.4)], t: 0 }), 8);
    ivy(b, 16, 0.15, (u, i) => ({ p: [-HF + 0.24 + 0.24 * Math.sin(i * 2.6), T + 0.7 * u, HF], t: 0 }), 11);
    for (const [i, [x, py, z, r]] of ([[1.4, FOOT + 0.14, 0.7, 0.24], [-0.9, FOOT + 0.14, -1.2, 0.24], [0.9, T, 0.85, 0.26], [-1.9, T, -1.4, 0.32], [1.95, T, -1.6, 0.26], [-0.5, T, 1.75, 0.2]] as const).entries()) moss(b, x, py, z, r, i);
    for (const [i, [x, py, z]] of ([[-2.2, T, 0.9], [2.15, T, 1.3], [1.7, T, -0.5], [0.2, T, 1.9], [-1.25, 0.05, 2.45], [2.5, 0, 0.2], [-2.5, 0, -0.8], [1.0, 0.05, 2.6]] as const).entries()) weeds(b, x, py, z, 0.3 + 0.18 * chance(i, 2), i);
    flowers(b, [[-0.2, T, 1.7], [1.3, T, 0.6], [2.1, T, 0.8], [-1.6, T, 1.8], [1.9, 0.05, 2.45], [-2.5, 0, 0.4]]);
    return b.build();
  });
}
