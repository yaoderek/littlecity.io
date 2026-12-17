// (World 13b) The Iron City's ironworks, drawn in the game's own manner (flat warm colours, one pen line round each
// part): what its blocks cannot say of a city of steam.
//
//   a stack     a works' chimney: a tall round stack of warm brick on a stone plinth, tapering, banded in pale stone
//               with an iron hoop under each band, a sooted flaring lip
//   a crane     a wharf's crane: a braced iron tower, its cab under a copper roof, a red-oxide jib out over the water on
//               its ties, the counterweight behind, the hook hanging on its fall
//   the gate    the sea gate between the gate towers: an iron girder bridge on an arched lower chord, a winding house
//               under a copper roof on its middle with a brass toothed wheel either side; and the portcullis hung
//               from it, a great grille of iron bars down to the water, spiked
//   the clock   the Iron Spire's: a brass rim, a pale face that glows at night, twelve marks and two hands
//
// Each is a mesh of its own, standing at its foot's middle (the clock on its back's middle, facing +Z). Pure.

import { rotationX, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { flat, stick } from '@/parts/actors/boats/hull';
import { cached } from '@/parts/lights/art';
import { PALETTE, RAMPS } from '@/style/palette';

/** Iron, its lighter plate, red oxide, brass; the stacks' brick and their bands' stone; soot; a copper roof's green. */
const IRON = '#4b4a55', PLATE = '#6d6a76', OXIDE = '#b0573f', BRASS = '#c9a24c';
const BRICK = '#cf8062', BAND = RAMPS.stone[6]!, SOOT = '#443c42', COPPER = RAMPS.roof[3]!;
const FACE = '#f8efcf';

/** A works' chimney stack `h` tall (world units) from its plinth's foot. */
export function stackMesh(h: number): MeshData {
  return cached(`iron-stack:${h.toFixed(2)}`, () => {
    const b = new MeshBuilder({ ink: 'iron-stack' });
    const y0 = 0.55, r0 = 0.56, r1 = 0.34;
    const rAt = (y: number): number => r0 + ((r1 - r0) * (y - y0)) / (h - 0.5 - y0);
    b.with({ color: RAMPS.stone[7]!, pattern: PATTERN.stone, ink: 'plinth' }, () => {
      b.box([-0.62, 0, -0.62], [0.62, 0.42, 0.62], { skip: ['bottom'] });
      b.lathe([[0.6, 0.42], [0.56, y0]], { segments: 8, smooth: false, start: Math.PI / 8 });
    });
    b.with({ color: BRICK, pattern: PATTERN.brick, ink: 'shaft' }, () => b.lathe([[r0, y0], [r1, h - 0.5]], { segments: 12 }));
    // Three bands of pale stone up it, an iron hoop under each.
    for (let k = 1; k <= 3; k++) {
      const y = y0 + ((h - 0.5 - y0) * k) / 4;
      b.with({ color: BAND, ink: `band${k}` }, () => b.lathe([[rAt(y) + 0.045, y], [rAt(y + 0.34) + 0.045, y + 0.34], [rAt(y + 0.34), y + 0.34]], { segments: 12 }));
      b.with({ color: IRON, ink: `hoop${k}` }, () => b.lathe([[rAt(y - 0.5) + 0.02, y - 0.5], [rAt(y - 0.38) + 0.02, y - 0.38]], { segments: 12 }));
    }
    b.with({ color: SOOT, ink: 'lip' }, () => {
      b.lathe([[r1, h - 0.5], [r1 + 0.12, h - 0.34], [r1 + 0.12, h - 0.1], [r1 + 0.04, h], [r1 - 0.07, h], [r1 - 0.07, h - 0.12], [0, h - 0.12]], { segments: 12 });
    });
    return b.build();
  });
}

/** The Iron Spire's clock, radius `r`, on its back's middle, facing +Z: twelve marks, its hands at ten past ten. */
export function clockMesh(r: number): MeshData {
  return cached(`iron-clock:${r.toFixed(2)}`, () => {
    const b = new MeshBuilder({ ink: 'iron-clock' });
    b.with({ color: BRASS, ink: 'rim' }, () => b.at(rotationX(Math.PI / 2), () => b.lathe([[r + 0.16, 0], [r + 0.16, 0.2], [r + 0.04, 0.26], [r - 0.08, 0.2]], { segments: 24 })));
    const disc = (rr: number, z: number, n = 24): Vec3[] => Array.from({ length: n }, (_, k): Vec3 => [Math.cos((k / n) * Math.PI * 2) * rr, Math.sin((k / n) * Math.PI * 2) * rr, z]);
    b.with({ color: FACE, pattern: PATTERN.glow, ink: 'face' }, () => flat(b, disc(r - 0.08, 0.2), [0, 0, 1]));
    // A mark at each hour (the quarters' broader), and the two hands, on the face's own ink: drawn, not outlined.
    const bar = (a: number, ra: number, rb: number, w: number, z: number): void => {
      const dx = Math.sin(a), dy = Math.cos(a), px = Math.cos(a) * w * 0.5, py = -Math.sin(a) * w * 0.5;
      flat(b, [[dx * ra - px, dy * ra - py, z], [dx * ra + px, dy * ra + py, z], [dx * rb + px, dy * rb + py, z], [dx * rb - px, dy * rb - py, z]], [0, 0, 1]);
    };
    b.with({ color: PALETTE.ink, pattern: PATTERN.none, ink: 'face' }, () => {
      for (let k = 0; k < 12; k++) bar((k / 12) * Math.PI * 2, (r - 0.08) * (k % 3 === 0 ? 0.7 : 0.78), (r - 0.08) * 0.92, k % 3 === 0 ? 0.2 : 0.11, 0.212);
      bar((-58 * Math.PI) / 180, -0.14, r * 0.5, 0.2, 0.224);
      bar((60 * Math.PI) / 180, -0.18, r * 0.76, 0.13, 0.236);
    });
    b.with({ color: BRASS, pattern: PATTERN.none, ink: 'face' }, () => flat(b, disc(0.16, 0.248, 10), [0, 0, 1]));
    return b.build();
  });
}

/** A wharf's crane: its tower `tall` (world units) from its foot, its jib out along +Z. */
export function craneMesh(tall: number): MeshData {
  return cached(`iron-crane:${tall.toFixed(2)}`, () => {
    const b = new MeshBuilder({ ink: 'iron-crane' });
    const T = tall, w0 = 0.5, w1 = 0.34, bays = 5;
    const wAt = (y: number): number => w0 + ((w1 - w0) * y) / T;
    // The tower: four legs braced with a cross in each bay of each side.
    b.with({ color: IRON, ink: 'tower' }, () => {
      for (const sx of [1, -1]) for (const sz of [1, -1]) stick(b, [sx * w0, 0, sz * w0], [sx * w1, T, sz * w1], 0.15);
      for (let k = 0; k < bays; k++) {
        const ya = (T * k) / bays, yb = (T * (k + 1)) / bays, a = wAt(ya), c = wAt(yb);
        for (const s of [1, -1]) {
          stick(b, [-a, ya, s * a], [c, yb, s * c], 0.085);
          stick(b, [a, ya, s * a], [-c, yb, s * c], 0.085);
          stick(b, [s * a, ya, -a], [s * c, yb, c], 0.085);
          stick(b, [s * a, ya, a], [s * c, yb, -c], 0.085);
          stick(b, [-c, yb, s * c], [c, yb, s * c], 0.085);
          stick(b, [s * c, yb, -c], [s * c, yb, c], 0.085);
        }
      }
    });
    // The cab on its turntable: plate, a lit window each side and before, a copper roof.
    b.with({ color: IRON, ink: 'turntable' }, () => b.box([-0.6, T, -0.75], [0.6, T + 0.12, 0.7]));
    b.with({ color: PLATE, ink: 'cab' }, () => b.box([-0.5, T + 0.12, -0.55], [0.5, T + 0.95, 0.55], { skip: ['bottom'] }));
    b.with({ color: PALETTE.yellow, pattern: PATTERN.glow, ink: 'cab' }, () => {
      for (const s of [1, -1]) flat(b, [[s * 0.508, T + 0.45, -0.25], [s * 0.508, T + 0.45, 0.3], [s * 0.508, T + 0.78, 0.3], [s * 0.508, T + 0.78, -0.25]], [s, 0, 0]);
      flat(b, [[-0.3, T + 0.45, 0.558], [0.3, T + 0.45, 0.558], [0.3, T + 0.78, 0.558], [-0.3, T + 0.78, 0.558]], [0, 0, 1]);
    });
    b.with({ color: COPPER, ink: 'cab-roof' }, () => {
      const y = T + 0.95;
      flat(b, [[-0.6, y, -0.65], [-0.6, y, 0.65], [0, y + 0.34, 0.65], [0, y + 0.34, -0.65]], [-1, 1, 0]);
      flat(b, [[0.6, y, -0.65], [0.6, y, 0.65], [0, y + 0.34, 0.65], [0, y + 0.34, -0.65]], [1, 1, 0]);
      for (const s of [1, -1]) flat(b, [[-0.6, y, s * 0.65], [0.6, y, s * 0.65], [0, y + 0.34, s * 0.65]], [0, 0, s]);
    });
    b.with({ color: OXIDE, ink: 'weight' }, () => b.box([-0.42, T + 0.12, -1.5], [0.42, T + 0.75, -0.72]));
    // The jib: two red chords laced together, from the cab's front up and out.
    const foot: Vec3 = [0, T + 0.4, 0.6], tip: Vec3 = [0, T + 4.3, 6.0];
    const on = (f: number, x: number, lift = 0): Vec3 => [x, foot[1] + (tip[1] - foot[1]) * f + lift, foot[2] + (tip[2] - foot[2]) * f];
    b.with({ color: OXIDE, ink: 'jib' }, () => {
      const half = (f: number): number => 0.3 - 0.2 * f;
      for (const s of [1, -1]) stick(b, on(0, s * half(0)), on(1, s * half(1)), 0.14);
      const n = 8;
      for (let k = 0; k < n; k++) {
        const fa = k / n, fb = (k + 1) / n, s = k % 2 === 0 ? 1 : -1;
        stick(b, on(fa, s * half(fa)), on(fb, -s * half(fb)), 0.085);
      }
      stick(b, on(1, -0.14), on(1, 0.14), 0.2);
    });
    // The mast over the cab, the ties from its head to the jib's and back to the counterweight.
    const head: Vec3 = [0, T + 3.3, -0.35];
    b.with({ color: IRON, ink: 'mast' }, () => {
      for (const s of [1, -1]) stick(b, [s * 0.4, T + 0.95, -0.45], head, 0.12);
      stick(b, head, on(1, 0, 0.05), 0.06);
      stick(b, head, on(0.5, 0, 0.05), 0.05);
      stick(b, head, [0, T + 0.75, -1.4], 0.06);
    });
    // The fall and its hook.
    b.with({ color: IRON, ink: 'fall' }, () => stick(b, on(1, 0), [0, tip[1] - 3.4, tip[2]], 0.05));
    b.with({ color: BRASS, ink: 'block' }, () => b.box([-0.14, tip[1] - 3.75, tip[2] - 0.14], [0.14, tip[1] - 3.4, tip[2] + 0.14]));
    b.with({ color: IRON, ink: 'hook' }, () => {
      stick(b, [0, tip[1] - 3.75, tip[2]], [0, tip[1] - 4.0, tip[2]], 0.07);
      stick(b, [0, tip[1] - 4.0, tip[2]], [0.16, tip[1] - 4.05, tip[2]], 0.07);
      stick(b, [0.16, tip[1] - 4.05, tip[2]], [0.18, tip[1] - 3.88, tip[2]], 0.07);
    });
    return b.build();
  });
}

/**
 * The sea gate's bridge: `span` long (along Z, its middle at the origin, the deck at y = 0), its two girders `half`
 * either side of its middle line.
 */
export function gateBridgeMesh(span: number, half: number): MeshData {
  return cached(`iron-gate:${span}:${half}`, () => {
    const b = new MeshBuilder({ ink: 'iron-gate' });
    const L = span / 2, top = 1.5, sag = 1.7, n = Math.round(span);
    const low = (z: number): number => -sag * (z / L) * (z / L);
    b.with({ color: IRON, ink: 'girders' }, () => {
      for (const sx of [1, -1]) {
        const x = sx * half;
        for (let k = 0; k < n; k++) {
          const za = -L + (span * k) / n, zb = -L + (span * (k + 1)) / n;
          stick(b, [x, low(za), za], [x, low(zb), zb], 0.22);
          stick(b, [x, low(za), za], [x, top, za], 0.13);
          const up = k < n / 2;
          stick(b, [x, up ? low(za) : top, za], [x, up ? top : low(zb), zb], 0.1);
        }
        stick(b, [x, low(L), L], [x, top, L], 0.13);
        stick(b, [x, top, -L], [x, top, L], 0.2);
      }
      // The deck's beams across, and the rail's top across each end.
      for (let k = 0; k <= n; k += 2) stick(b, [-half, 0, -L + (span * k) / n], [half, 0, -L + (span * k) / n], 0.14);
    });
    b.with({ color: RAMPS.wood[3]!, pattern: PATTERN.planks, ink: 'deck' }, () => b.box([-half + 0.08, -0.06, -L], [half - 0.08, 0.04, L]));
    // The winding house on its middle, and a brass toothed wheel on the outside of each girder.
    b.with({ color: PLATE, ink: 'winch' }, () => b.box([-half + 0.15, 0.04, -0.9], [half - 0.15, 1.7, 0.9], { skip: ['bottom'] }));
    b.with({ color: PALETTE.yellow, pattern: PATTERN.glow, ink: 'winch' }, () => {
      for (const s of [1, -1]) for (const z of [-0.45, 0.45]) flat(b, [[s * (half - 0.142), 0.75, z - 0.2], [s * (half - 0.142), 0.75, z + 0.2], [s * (half - 0.142), 1.3, z + 0.2], [s * (half - 0.142), 1.3, z - 0.2]], [s, 0, 0]);
    });
    b.with({ color: COPPER, ink: 'winch-roof' }, () => {
      const y = 1.7, w = half + 0.05, d = 1.1;
      flat(b, [[-w, y, -d], [w, y, -d], [w, y + 0.55, 0], [-w, y + 0.55, 0]], [0, 1, -1]);
      flat(b, [[-w, y, d], [w, y, d], [w, y + 0.55, 0], [-w, y + 0.55, 0]], [0, 1, 1]);
      for (const s of [1, -1]) flat(b, [[s * w, y, -d], [s * w, y, d], [s * w, y + 0.55, 0]], [s, 0, 0]);
    });
    for (const s of [1, -1]) {
      for (const [zc, r] of [[-1.9, 0.62], [1.75, 0.46]] as const) {
        const x = s * (half + 0.16), cy = 0.62;
        const rim: Vec3[] = [];
        const teeth = 14;
        for (let k = 0; k < teeth * 2; k++) {
          const a = (k / (teeth * 2)) * Math.PI * 2, rr = k % 2 === 0 ? r : r * 0.84;
          rim.push([x, cy + Math.sin(a) * rr, zc + Math.cos(a) * rr]);
        }
        b.with({ color: BRASS, pattern: PATTERN.none, ink: `wheel${s}${zc}` }, () => {
          flat(b, rim, [s, 0, 0]);
          // (Its back a hair behind its face: a wheel has thickness, and no face lies in another's.)
          flat(b, rim.map((p): Vec3 => [p[0] - s * 0.04, p[1], p[2]]), [-s, 0, 0]);
        });
        b.with({ color: IRON, pattern: PATTERN.none, ink: `wheel${s}${zc}` }, () => {
          const hub: Vec3[] = Array.from({ length: 8 }, (_, k): Vec3 => [x + s * 0.01, cy + Math.sin((k / 8) * Math.PI * 2) * r * 0.3, zc + Math.cos((k / 8) * Math.PI * 2) * r * 0.3]);
          flat(b, hub, [s, 0, 0]);
        });
      }
    }
    return b.build();
  });
}

/**
 * The sea gate's portcullis: a grille `span` wide (along Z) hanging from y = 0 down `drop`, its bars about a column
 * apart, a spike at each bar's foot; two chains up to the winding house.
 */
export function gateGrilleMesh(span: number, drop: number): MeshData {
  return cached(`iron-grille:${span}:${drop.toFixed(2)}`, () => {
    const b = new MeshBuilder({ ink: 'iron-grille' });
    const L = span / 2 - 0.25, n = Math.round(span), rows = Math.max(2, Math.round(drop / 1.5));
    b.with({ color: IRON, ink: 'grille' }, () => {
      for (let k = 0; k <= n; k++) {
        const z = -L + (2 * L * k) / n;
        stick(b, [0, 0, z], [0, -drop + 0.35, z], 0.17);
        // Its spike.
        stick(b, [0, -drop + 0.35, z], [0, -drop, z], 0.17, 0.06);
      }
      for (let r = 0; r <= rows; r++) {
        const y = -0.3 - ((drop - 1.1) * r) / rows;
        stick(b, [0, y, -L - 0.1], [0, y, L + 0.1], 0.2, 0.15);
      }
    });
    b.with({ color: BRASS, ink: 'grille-chains' }, () => {
      for (const z of [-L * 0.5, L * 0.5]) stick(b, [0, 0, z], [0, 1.4, z * 0.4], 0.07);
    });
    return b.build();
  });
}
