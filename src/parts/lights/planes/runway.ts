// The runway as drawn (Fighting 48): a strip three squares wide and twelve long, her hangar over the first three.
// Meshes only. Owner: Fighting.
//
// Frame: on the ground, the middle of the strip's first row at the origin, +Z the way she takes off.
//
//   the strip     warm grey paving with a pale kerb, broad white dashes down its middle, bars at both ends, tyre marks where she sets down
//   the lamps     six a side along the kerb, lit by night, gold; two red ones at the far end
//   the hangar    cream boards under a round roof in red and cream, its front open, a gold winged sun over the door; inside a
//                 lamp, a bench, a spare propeller. On its shoulder a small lookout with lit windows
//   beside it     the windsock on its mast, drums of fuel, a crate of bombs, a ladder

import { compose, rotationX, rotationY, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { face, flat, stick } from '@/parts/actors/boats/hull';
import { cached } from '@/parts/lights/art';
import { PALETTE, RAMPS } from '@/style/palette';
import { bomb, LIVERY as L, propeller } from './kit';

export const RUNWAY = { wide: 3, long: 12, shed: 3 } as const;
const Z0 = -0.5, END = RUNWAY.long - 0.5, HALF = RUNWAY.wide / 2, FLOOR = 0.05;
/** Over the ground: what wheels roll on. */
export const RUNWAY_FLOOR = FLOOR;
/** The hangar: half its width, its back and front, where its roof springs from and its crown. */
const W = 1.44, BACK = -0.4, FRONT = 2.42, SPRING = 0.72, CROWN = 1.86;
const arc = (k: number, n: number, grow = 0): [number, number] => {
  const a = Math.PI * (1 - k / n);
  return [Math.cos(a) * (W + grow), SPRING + Math.sin(a) * (CROWN - SPRING + grow)];
};

function strip(b: MeshBuilder): void {
  b.with({ color: '#b3a89f', pattern: PATTERN.paving, ink: 'strip' }, () => b.box([-HALF + 0.08, 0, Z0 + 0.04], [HALF - 0.08, FLOOR, END - 0.04], { skip: ['bottom'] }));
  b.with({ color: RAMPS.stone[5]!, pattern: PATTERN.none, ink: 'kerb' }, () => {
    for (const s of [1, -1]) b.box([s > 0 ? HALF - 0.1 : -HALF + 0.02, 0, Z0 + 0.02], [s > 0 ? HALF - 0.02 : -HALF + 0.1, FLOOR + 0.05, END - 0.02], { skip: ['bottom'] });
    b.box([-HALF + 0.02, 0, END - 0.1], [HALF - 0.02, FLOOR + 0.05, END - 0.02], { skip: ['bottom'] });
  });
  const mark = (x: number, z: number, w: number, l: number, color: string, ink: string): void => void b.with({ color, pattern: PATTERN.none, ink }, () => flat(b, [[x - w / 2, FLOOR + 0.008, z - l / 2], [x + w / 2, FLOOR + 0.008, z - l / 2], [x + w / 2, FLOOR + 0.008, z + l / 2], [x - w / 2, FLOOR + 0.008, z + l / 2]], [0, 1, 0]));
  for (let z = 4.65; z < END - 1.6; z += 1.2) mark(0, z, 0.22, 0.74, PALETTE.white, 'line');
  for (const z of [3.3, END - 0.82]) for (const x of [-1.02, -0.68, -0.34, 0.34, 0.68, 1.02]) mark(x, z, 0.24, 1.05, PALETTE.white, 'bars');
  for (const [x, z, l] of [[-0.34, 5.0, 1.5], [0.36, 5.15, 1.7], [-0.31, 6.9, 0.9], [0.4, 7.1, 0.7]] as const) mark(x, z, 0.05, l, '#867b74', 'tyres');
}

/** A low lamp on the kerb. */
function lamp(b: MeshBuilder, x: number, z: number, color: string): void {
  b.at(translation(x, FLOOR + 0.05, z), () => {
    b.with({ color: L.iron, pattern: PATTERN.none, ink: 'lamp-foot' }, () => b.lathe([[0.06, 0], [0.045, 0.06], [0.03, 0.13]], { segments: 8 }));
    b.with({ color, pattern: PATTERN.glow, ink: 'lamp' }, () => b.lathe([[0.03, 0.12], [0.075, 0.16], [0.075, 0.22], [0, 0.29]], { segments: 9 }));
  });
}

function hangar(b: MeshBuilder): void {
  const N = 14;
  // Its boards to where the roof springs, a red skirting.
  b.with({ color: L.cream, pattern: PATTERN.planks, ink: 'walls' }, () => {
    for (const s of [1, -1]) b.box([s > 0 ? W - 0.07 : -W, FLOOR, BACK], [s > 0 ? W : -W + 0.07, SPRING, FRONT], { skip: ['bottom'] });
    b.box([-W, FLOOR, BACK], [W, SPRING, BACK + 0.06], { skip: ['bottom'] });
    b.polygon(Array.from({ length: N + 1 }, (_, k): Vec3 => { const [x, y] = arc(N - k, N, -0.01); return [x, y, BACK]; }).reverse());
  });
  b.with({ color: L.red, pattern: PATTERN.none, ink: 'skirting' }, () => {
    for (const s of [1, -1]) b.box([s > 0 ? W - 0.02 : -W - 0.02, FLOOR, BACK - 0.02], [s > 0 ? W + 0.02 : -W + 0.02, 0.18, FRONT], { skip: ['bottom'] });
    b.box([-W, FLOOR, BACK - 0.02], [W, 0.18, BACK + 0.01], { skip: ['bottom'] });
  });
  // The round roof: broad stripes across it, a lip over the front.
  const stripes = 5, z0 = BACK - 0.08, z1 = FRONT + 0.14;
  for (let i = 0; i < stripes; i++) {
    const a = z0 + ((z1 - z0) * i) / stripes, c = z0 + ((z1 - z0) * (i + 1)) / stripes;
    b.with({ color: i % 2 ? L.cream : L.red, pattern: PATTERN.none, ink: `roof${i}` }, () => {
      for (let k = 0; k < N; k++) {
        const p = arc(k, N, 0.07), q = arc(k + 1, N, 0.07), n = (v: [number, number]): Vec3 => { const x = v[0] / (W * W), y = (v[1] - SPRING) / (CROWN - SPRING) ** 2, l = Math.hypot(x, y) || 1; return [x / l, y / l, 0]; };
        face(b, [[p[0], p[1], a], [q[0], q[1], a], [q[0], q[1], c], [p[0], p[1], c]], [n(p), n(q), n(q), n(p)]);
      }
    });
  }
  // Within: dark boards, a warm back wall, a lamp hung from the ridge.
  b.with({ color: '#8d6a50', pattern: PATTERN.none, ink: 'inside' }, () => {
    for (let k = 0; k < N; k++) {
      const p = arc(k, N, 0), q = arc(k + 1, N, 0);
      flat(b, [[p[0], p[1], BACK + 0.07], [q[0], q[1], BACK + 0.07], [q[0], q[1], FRONT + 0.1], [p[0], p[1], FRONT + 0.1]], [-(p[0] + q[0]), -1, 0]);
    }
    for (const s of [1, -1]) flat(b, [[s * (W - 0.075), SPRING + 0.004, BACK + 0.06], [s * W, SPRING + 0.004, BACK + 0.06], [s * W, SPRING + 0.004, FRONT], [s * (W - 0.075), SPRING + 0.004, FRONT]], [0, 1, 0]);
    for (const s of [1, -1]) flat(b, [[s * (W - 0.075), FLOOR, BACK + 0.06], [s * (W - 0.075), SPRING, BACK + 0.06], [s * (W - 0.075), SPRING, FRONT], [s * (W - 0.075), FLOOR, FRONT]], [-s, 0, 0]);
  });
  b.with({ color: '#a87f5e', pattern: PATTERN.none, ink: 'back-wall' }, () => b.polygon([[-W + 0.07, FLOOR, BACK + 0.075], [W - 0.07, FLOOR, BACK + 0.075], ...Array.from({ length: N + 1 }, (_, k): Vec3 => { const [x, y] = arc(N - k, N, 0.02); return [x, y, BACK + 0.075]; })]));
  b.with({ color: L.lamp, pattern: PATTERN.glow, ink: 'hung-lamp' }, () => b.at(translation(0, CROWN - 0.38, 1.2), () => b.lathe([[0.12, 0], [0.15, 0.05], [0.05, 0.16], [0, 0.16]], { segments: 10 })));
  b.at(compose(translation(-0.72, 0.86, BACK + 0.12), rotationZ(0.9)), () => propeller(b.setPattern(PATTERN.none), 0.4, 2));
  b.with({ color: L.wood, pattern: PATTERN.none, ink: 'bench' }, () => b.box([0.5, FLOOR, BACK + 0.1], [1.3, 0.42, BACK + 0.4]));
  [L.red, L.blue, L.gold].forEach((c, i) => b.with({ color: c, pattern: PATTERN.none, ink: `can${i}` }, () => b.boxAt([0.68 + i * 0.22, 0.42, BACK + 0.24], [0.13, 0.15, 0.13])));
  // The arch over her door, a gold winged sun on it.
  b.with({ color: L.wood, pattern: PATTERN.none, ink: 'arch' }, () => {
    for (let k = 0; k < N; k++) {
      const p = arc(k, N, 0.03), q = arc(k + 1, N, 0.03);
      stick(b, [p[0], p[1], FRONT + 0.13], [q[0], q[1], FRONT + 0.13], 0.09, 0.13);
    }
    for (const s of [1, -1]) b.box([s * (W + 0.02) - 0.06, FLOOR, FRONT + 0.05], [s * (W + 0.02) + 0.06, SPRING + 0.02, FRONT + 0.2], { skip: ['bottom'] });
  });
  b.at(translation(0, CROWN + 0.1, FRONT + 0.2), () => {
    b.with({ color: L.gold, pattern: PATTERN.glow, ink: 'sun' }, () => b.at(rotationX(Math.PI / 2), () => b.lathe([[0.2, 0], [0.17, 0.05], [0, 0.07]], { segments: 16 })));
    b.with({ color: L.cream, pattern: PATTERN.none, ink: 'sun-wings' }, () => {
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) for (const d of [1, -1]) flat(b, [[s * 0.18, 0.09 - i * 0.1, d * 0.02], [s * (0.78 - i * 0.17), 0.17 - i * 0.1, d * 0.02], [s * (0.72 - i * 0.17), 0.08 - i * 0.1, d * 0.02], [s * 0.18, 0.0 - i * 0.09, d * 0.02]], [0, 0, d]);
    });
  });
  // The lookout on its shoulder.
  b.at(translation(0.74, CROWN - 0.24, 0.35), () => {
    b.with({ color: L.wood, pattern: PATTERN.none, ink: 'look-foot' }, () => b.box([-0.3, -0.1, -0.3], [0.3, 0.16, 0.3]));
    b.with({ color: L.cream, pattern: PATTERN.none, ink: 'look' }, () => b.box([-0.33, 0.16, -0.33], [0.33, 0.28, 0.33]));
    b.with({ color: L.lamp, pattern: PATTERN.glow, ink: 'look-glass' }, () => b.box([-0.29, 0.28, -0.29], [0.29, 0.5, 0.29]));
    b.with({ color: L.cream, pattern: PATTERN.none, ink: 'look' }, () => {
      for (const x of [-0.29, 0.29]) for (const z of [-0.29, 0.29]) b.boxAt([x, 0.28, z], [0.07, 0.24, 0.07]);
    });
    b.with({ color: L.red, pattern: PATTERN.none, ink: 'look-roof' }, () => b.at(compose(translation(0, 0.5, 0), rotationY(Math.PI / 4)), () => b.lathe([[0.56, 0], [0.5, 0.05], [0, 0.34]], { segments: 4, smooth: false, capBottom: true })));
    b.with({ color: L.gold, pattern: PATTERN.none, ink: 'look-knob' }, () => b.at(translation(0, 0.83, 0), () => b.lathe([[0, 0], [0.05, 0.04], [0, 0.1]], { segments: 8 })));
  });
}

/** Where the windsock's mast stands, and how high it flies. */
const SOCK: Vec3 = [-HALF + 0.17, FLOOR, 3.05], SOCK_UP = 2.05;
function beside(b: MeshBuilder): void {
  b.at(translation(...SOCK), () => {
    b.with({ color: PALETTE.white, pattern: PATTERN.none, ink: 'mast' }, () => b.lathe([[0.045, 0], [0.028, SOCK_UP], [0, SOCK_UP]], { segments: 8 }));
    b.with({ color: L.gold, pattern: PATTERN.none, ink: 'truck' }, () => b.at(translation(0, SOCK_UP, 0), () => b.lathe([[0, 0], [0.05, 0.04], [0, 0.1]], { segments: 8 })));
    // The sock streams with the wind, a little hung down.
    const n = 5, at = (u: number): Vec3 => [0.04 + u * 0.92, SOCK_UP - 0.12 - 0.16 * u * u, 0], r = (u: number): number => 0.145 - 0.075 * u, seg = 10;
    for (let i = 0; i < n; i++)
      b.with({ color: i % 2 ? PALETTE.white : L.red, pattern: PATTERN.none, ink: `sock${i}`, sway: (x) => 0.3 * Math.max(0, x) }, () => {
        const p = (u: number, k: number): Vec3 => { const c = at(u), a = (k / seg) * Math.PI * 2; return [c[0], c[1] + Math.cos(a) * r(u), c[2] + Math.sin(a) * r(u)]; }, m = (k: number): Vec3 => [0, Math.cos((k / seg) * Math.PI * 2), Math.sin((k / seg) * Math.PI * 2)];
        for (let k = 0; k < seg; k++) for (const d of [1, -1] as const) face(b, [p(i / n, k), p(i / n, k + 1), p((i + 1) / n, k + 1), p((i + 1) / n, k)], [m(k), m(k + 1), m(k + 1), m(k)].map((v): Vec3 => [v[0] * d, v[1] * d, v[2] * d]));
      });
  });
  [[1.2, 2.82, L.blue], [1.24, 3.1, L.red]].forEach(([x, z, c], i) => b.at(translation(x as number, FLOOR, z as number), () => {
    b.with({ color: c as string, pattern: PATTERN.none, ink: `drum${i}` }, () => b.lathe([[0.12, 0], [0.12, 0.32], [0, 0.32]], { segments: 12 }));
    b.with({ color: L.cream, pattern: PATTERN.none, ink: `drum-band${i}` }, () => b.lathe([[0.124, 0.13], [0.128, 0.13], [0.128, 0.2], [0.124, 0.2]], { segments: 12 }));
  }));
  b.with({ color: L.wood, pattern: PATTERN.none, ink: 'crate' }, () => b.box([1.02, FLOOR, 3.34], [1.36, 0.16, 3.78]));
  b.setPattern(PATTERN.none);
  for (const x of [1.1, 1.27]) bomb(b, x, 0.23, 3.55, 0.62);
}

export function drawRunway(b: MeshBuilder): void {
  strip(b);
  hangar(b);
  beside(b);
  for (let i = 0; i < 6; i++) for (const s of [1, -1]) if (!(s > 0 && i === 0)) lamp(b, s * (HALF - 0.06), 3.6 + i * 1.45, L.lamp);
  for (const x of [-0.7, 0.7]) lamp(b, x, END - 0.06, '#ff7a5c');
}
export function runwayMesh(): MeshData {
  return cached('runway-whole', () => {
    const b = new MeshBuilder({ ink: 'runway' });
    drawRunway(b);
    return b.build();
  });
}
