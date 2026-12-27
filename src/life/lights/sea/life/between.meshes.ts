// What lies in the water between the islands, as drawn (World 23): seen through the shallows, corals, kelp and a pale
// bar of sand (each a soft wash lying on the surface, MIST, param a its strength); afloat, a driftwood tree and a
// channel buoy; ashore, a seal, a rock's nesting birds, a heron, a stand of reeds; and a hill brook's fall into the sea.
// Drawn as ./sealife.meshes.ts is: smooth turned bodies in one ink group, few colours, all from the game's palette.
// Sizes in columns; whatever has a front faces +Z.

import type { Vec3 } from '@/core/mat4';
import { MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { ball } from '@/parts/actors/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';
import { fin, lying, loft, mix, smooth, type Rgb } from './sealife.meshes';

export const BETWEEN_LOOK = {
  coral: ['#ef8f86', '#f3b06a', '#b98fd0', '#6fc4b4'],
  kelp: '#5d7a4e',
  kelpPale: '#86975a',
  sand: '#f2e4b8',
  drift: '#a08a72',
  driftEnd: '#d9c7a6',
  buoy: '#d9584a',
  buoyBand: '#f6f1e4',
  seal: '#7f8790',
  sealBelly: '#c3c6c4',
  bird: '#fbfaf4',
  birdBack: '#a9b4bf',
  nest: '#a58d66',
  heron: '#8fa0b2',
  heronPale: '#eef0ec',
  reed: '#93a659',
  reedHead: '#8a6242',
  water: '#8cc6f0',
  streak: '#e6f4fd',
} as const;

/** A wavering blob's outline round (x, z), from its middle. */
function blob(x: number, z: number, rx: number, rz: number, k: number, n = 14): [number, number][] {
  const out: [number, number][] = [[x, z]];
  for (let i = 0; i <= n; i++) {
    const a = ((i % n) / n) * Math.PI * 2, r = 1 + 0.13 * Math.sin(a * 3 + k * 2.1) + 0.08 * Math.sin(a * 5 + k);
    out.push([x + Math.cos(a) * rx * r, z + Math.sin(a) * rz * r]);
  }
  return out;
}

/** Corals under clear water (MIST), about 3 across, three gardens. */
export function coralMesh(shape: number): MeshData {
  const k = Math.abs(Math.floor(shape)) % 3;
  return cached(`between-coral-${k}`, () => {
    const b = new MeshBuilder({ ink: 'between-under' });
    b.setPattern(MIST).setInk('under');
    for (let i = 0; i < 26; i++) {
      // Small heads close together, the biggest in the middle, colours in drifts.
      const a = i * 2.4 + k, d = 0.3 * Math.sqrt(i) * (1 + 0.2 * Math.sin(i * 3.1 + k)), r = (0.23 - 0.004 * i) * (1 + 0.3 * Math.sin(i * 4.3 + k));
      b.setColor(BETWEEN_LOOK.coral[Math.floor(((a + k) / (Math.PI * 2)) * 4 + (i % 5 === 0 ? 1 : 0)) % 4]!);
      lying(b, blob(Math.cos(a) * d, Math.sin(a) * d, r, r * 0.85, i + k, 8), i * 0.0006);
    }
    return b.build();
  });
}

/** A bed of kelp under the water (MIST): long blades all streaming one way (+Z), about 2.4 long. */
export function kelpMesh(shape: number): MeshData {
  const k = Math.abs(Math.floor(shape)) % 3;
  return cached(`between-kelp-${k}`, () => {
    const b = new MeshBuilder({ ink: 'between-under' });
    b.setPattern(MIST).setInk('under');
    for (let i = 0; i < 16; i++) {
      const x = 0.85 * Math.sin(i * 2.4 + k), z0 = -0.7 + 0.65 * Math.cos(i * 1.7 + k * 1.7), long = 0.85 + 0.35 * Math.sin(i * 1.9 + k);
      b.setColor(i % 3 ? BETWEEN_LOOK.kelp : BETWEEN_LOOK.kelpPale);
      // A blade: a ribbon of a few bends, widest in the middle.
      const at = (t: number): [number, number, number] => [x + 0.12 * Math.sin(t * 5 + i), z0 + t * long, 0.06 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88))];
      for (let s = 0; s < 6; s++) {
        const [ax, az, aw] = at(s / 6), [cx, cz, cw] = at((s + 1) / 6);
        lying(b, [[ax - aw, az], [ax + aw, az], [cx + cw, cz], [cx - cw, cz]], i * 0.001);
      }
    }
    return b.build();
  });
}

/** A bar of sand just under the water (MIST), about 5 long: a wide pale wash, paler along its back. */
export function sandbarMesh(): MeshData {
  return cached('between-sandbar', () => {
    const b = new MeshBuilder({ ink: 'between-under' });
    b.setPattern(MIST).setInk('under').setColor(BETWEEN_LOOK.sand);
    lying(b, blob(0, 0, 1.25, 2.6, 1, 22));
    lying(b, blob(0.1, 0.1, 0.8, 1.9, 2, 20), 0.002);
    lying(b, blob(0.15, 0.2, 0.36, 1.2, 3, 16), 0.004);
    return b.build();
  });
}

/** A tree the sea has had for years, afloat: a bare silver trunk, its root end up, one broken limb. About 1.5 long; its waterline at y 0. */
export function driftwoodMesh(): MeshData {
  return cached('between-driftwood', () => {
    const b = new MeshBuilder({ ink: 'between-drift' });
    b.setPattern(PATTERN.none).setInk('wood');
    const bark = (v: number, u: number): Rgb => mix(BETWEEN_LOOK.drift, BETWEEN_LOOK.driftEnd, 0.35 * smooth(0, 1, v) + 0.5 * smooth(0.94, 1, u));
    loft(b, [[0.78, 0.02, 0.02, 0.02, 0.01], [0.76, 0.06, 0.06, 0.06, 0.01], [0.4, 0.075, 0.075, 0.075, 0.02], [0, 0.085, 0.085, 0.085, 0.02], [-0.45, 0.1, 0.1, 0.1, 0.03], [-0.66, 0.15, 0.13, 0.12, 0.05], [-0.7, 0.02, 0.02, 0.02, 0.05]], bark, 8);
    // Roots, and the limb.
    const limb = (p: Vec3, q: Vec3, r: number): void => {
      b.setColor(BETWEEN_LOOK.drift);
      for (let i = 0; i <= 12; i++) {
        const t = i / 12, n = r * (1 - 0.55 * t);
        ball(b, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t, n, n, n, 6, 4);
      }
    };
    limb([0.05, 0.1, -0.66], [0.24, 0.32, -0.8], 0.05);
    limb([-0.06, 0.1, -0.66], [-0.22, 0.24, -0.84], 0.045);
    limb([0, 0.08, 0.15], [0.12, 0.38, 0.34], 0.045);
    return b.build();
  });
}

/** A channel buoy: a red can with a pale band, a cage and a lamp's cap over it. About 1.1 high; its waterline at y 0. */
export function buoyMesh(): MeshData {
  return cached('between-buoy', () => {
    const b = new MeshBuilder({ ink: 'between-buoy' });
    b.setPattern(PATTERN.none).setInk('buoy').setColor(BETWEEN_LOOK.buoy);
    b.lathe([[0.2, -0.16], [0.3, -0.04], [0.32, 0.12], [0.24, 0.2]], { segments: 12, capTop: true });
    b.lathe([[0.15, 0.2], [0.11, 0.42]], { segments: 10 });
    b.setColor(BETWEEN_LOOK.buoyBand);
    b.lathe([[0.112, 0.42], [0.09, 0.56]], { segments: 10 });
    b.setColor(BETWEEN_LOOK.buoy);
    b.lathe([[0.092, 0.56], [0.075, 0.72]], { segments: 10, capTop: true });
    b.setInk('cap');
    b.lathe([[0.15, 0.78], [0.004, 0.98]], { segments: 10 });
    ball(b, 0, 0.75, 0, 0.06, 0.05, 0.06, 8, 4);
    return b.build();
  });
}

/** The corks of a net set in a ring, about 1.7 across, on the water. */
export function netMesh(): MeshData {
  return cached('between-net', () => {
    const b = new MeshBuilder({ ink: 'between-net' });
    b.setPattern(PATTERN.none).setInk('corks');
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, r = 0.85 + 0.06 * Math.sin(a * 3);
      b.setColor(i % 4 ? PALETTE.yellow : BETWEEN_LOOK.buoy);
      ball(b, Math.cos(a) * r, 0.02, Math.sin(a) * r, 0.055, 0.045, 0.055, 6, 4);
    }
    return b.build();
  });
}

/** A seal hauled out, lying along +Z: a fat smooth body, the head held up, the hind flippers together behind. About 1.05 long; it lies on y 0. */
export function sealMesh(): MeshData {
  return cached('between-seal', () => {
    const b = new MeshBuilder({ ink: 'between-seal' });
    b.setPattern(PATTERN.none).setInk('body');
    const skin = (v: number, u: number): Rgb => mix(BETWEEN_LOOK.seal, BETWEEN_LOOK.sealBelly, smooth(0.15, -0.6, v - 0.5 * smooth(0.35, 0, u)));
    loft(b, [
      [0.52, 0.004, 0.004, 0.004, 0.33],
      [0.5, 0.05, 0.045, 0.04, 0.33],
      [0.45, 0.075, 0.07, 0.06, 0.345],
      [0.38, 0.1, 0.095, 0.09, 0.345],
      [0.29, 0.115, 0.1, 0.14, 0.31],
      [0.18, 0.165, 0.13, 0.19, 0.225],
      [0.04, 0.215, 0.15, 0.165, 0.17],
      [-0.12, 0.21, 0.145, 0.145, 0.148],
      [-0.28, 0.15, 0.11, 0.11, 0.115],
      [-0.41, 0.07, 0.06, 0.06, 0.075],
      [-0.46, 0.004, 0.004, 0.004, 0.07],
    ], skin, 14);
    const dark = mix(BETWEEN_LOOK.seal, PALETTE.ink, 0.14);
    for (const s of [-1, 1]) {
      fin(b, [[s * 0.17, 0.12, 0.2], [s * 0.3, 0.03, 0.18], [s * 0.36, 0.015, 0.08], [s * 0.27, 0.03, 0.04], [s * 0.19, 0.08, 0.06]], dark);
      fin(b, [[0, 0.07, -0.42], [s * 0.07, 0.07, -0.47], [s * 0.15, 0.1, -0.6], [s * 0.05, 0.08, -0.56]], dark);
    }
    b.setColor(PALETTE.ink);
    for (const s of [-1, 1]) ball(b, s * 0.058, 0.375, 0.445, 0.014, 0.016, 0.012, 6, 4);
    ball(b, 0, 0.345, 0.515, 0.02, 0.014, 0.012, 6, 4);
    return b.build();
  });
}

/** Sea birds on their nests, close together on a rock's top a column wide: white, grey-backed, each its own way. They sit on y 0. */
export function nestsMesh(): MeshData {
  return cached('between-nests', () => {
    const b = new MeshBuilder({ ink: 'between-nests' });
    b.setPattern(PATTERN.none).setInk('birds');
    for (const [x, z, yaw] of [[-0.24, -0.22, 0.4], [0.22, -0.26, -0.7], [0.02, 0.06, 2.6], [-0.27, 0.27, 1.5], [0.29, 0.22, 3.6]] as const) {
      const c = Math.cos(yaw), s = Math.sin(yaw);
      const at = (px: number, py: number, pz: number, r: number, h: number, col: string | Rgb): void => {
        b.setColor(col);
        ball(b, x + px * c + pz * s, py, z - px * s + pz * c, r, h, r, 7, 5);
      };
      at(0, 0.02, 0, 0.15, 0.05, BETWEEN_LOOK.nest);
      at(0, 0.11, 0, 0.1, 0.08, BETWEEN_LOOK.bird);
      at(0, 0.13, -0.05, 0.085, 0.07, BETWEEN_LOOK.birdBack);
      at(0, 0.23, 0.08, 0.05, 0.055, BETWEEN_LOOK.bird);
      at(0, 0.225, 0.14, 0.02, 0.016, PALETTE.yellow);
    }
    return b.build();
  });
}

/** A heron standing in the shallows, about 0.95 high, its feet at y 0. */
export function heronMesh(): MeshData {
  return cached('between-heron', () => {
    const b = new MeshBuilder({ ink: 'between-heron' });
    b.setPattern(PATTERN.none).setInk('bird');
    b.setColor('#8f7f5c');
    for (const s of [-1, 1]) b.box([s * 0.045 - 0.011, -0.05, -0.011], [s * 0.045 + 0.011, 0.36, 0.011]);
    const skin = (v: number): Rgb => mix(BETWEEN_LOOK.heron, BETWEEN_LOOK.heronPale, smooth(0.1, -0.5, v));
    loft(b, [[0.17, 0.004, 0.004, 0.004, 0.5], [0.13, 0.06, 0.06, 0.07, 0.49], [0.02, 0.095, 0.08, 0.095, 0.45], [-0.13, 0.08, 0.06, 0.07, 0.41], [-0.27, 0.03, 0.025, 0.025, 0.365], [-0.33, 0.004, 0.004, 0.004, 0.35]], skin, 10);
    // The neck, an S up to the small head.
    b.setColor(BETWEEN_LOOK.heronPale);
    for (let i = 0; i <= 9; i++) {
      const t = i / 9;
      ball(b, 0, 0.52 + 0.33 * t, 0.14 + 0.07 * Math.sin(t * Math.PI * 1.7), 0.036 - 0.01 * t, 0.045, 0.036 - 0.01 * t, 7, 4);
    }
    ball(b, 0, 0.875, 0.12, 0.036, 0.034, 0.06, 8, 4);
    fin(b, [[0, 0.895, 0.1], [0, 0.9, 0.02], [0, 0.875, -0.1], [0, 0.88, 0.04]], PALETTE.ink);
    b.setColor(PALETTE.yellow);
    b.box([-0.012, 0.86, 0.16], [0.012, 0.88, 0.34]);
    return b.build();
  });
}

/** A stand of reeds in still water, about 0.9 across: thin blades and brown heads, from y 0. */
export function reedsMesh(shape: number): MeshData {
  const k = Math.abs(Math.floor(shape)) % 3;
  return cached(`between-reeds-${k}`, () => {
    const b = new MeshBuilder({ ink: 'between-reeds' });
    b.setPattern(PATTERN.none).setInk('reeds');
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4 + k, d = 0.12 * Math.sqrt(i), x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.55 + 0.28 * Math.sin(i * 1.7 + k) ** 2, lean = 0.12 * Math.sin(i * 2.9 + k);
      const w = 0.024, c = Math.cos(a), s = Math.sin(a);
      fin(b, [[x - w * c, -0.05, z - w * s], [x + w * c, -0.05, z + w * s], [x + lean + 0.004, h, z + lean]], mix(BETWEEN_LOOK.reed, PALETTE.foam, 0.06 * (i % 3)));
      if (i % 3 === 0) {
        b.setColor(BETWEEN_LOOK.reedHead);
        ball(b, x + lean, h + 0.05, z + lean, 0.028, 0.085, 0.028, 6, 5);
      }
    }
    return b.build();
  });
}

/** A brook's fall in its own frame: the lip at the origin, going out along +Z, `h` down to the sea. A run of the brook behind it. */
export function fallMesh(h: number): MeshData {
  return cached(`between-fall-${h.toFixed(1)}`, () => {
    const b = new MeshBuilder({ ink: 'between-fall' });
    b.setPattern(PATTERN.none).setInk('water').setColor(BETWEEN_LOOK.water);
    b.box([-0.3, -0.04, -1.5], [0.3, 0.035, 0.04]);
    b.box([-0.34, -0.3, 0], [0.34, 0.02, 0.14]);
    b.box([-0.38, -h, 0.08], [0.38, -0.2, 0.24]);
    b.setInk('foam').setColor(PALETTE.foam);
    ball(b, 0, -h, 0.3, 0.72, 0.09, 0.5, 14, 4);
    ball(b, -0.4, -h, 0.5, 0.34, 0.07, 0.28, 10, 4);
    ball(b, 0.42, -h, 0.42, 0.3, 0.07, 0.3, 10, 4);
    return b.build();
  });
}
/** One paler streak that slides down a fall's face, 0.7 long, hanging from the origin. */
export function streakMesh(): MeshData {
  return cached('between-streak', () => {
    const b = new MeshBuilder({ ink: 'between-fall' });
    b.setPattern(PATTERN.none).setInk('water').setColor(BETWEEN_LOOK.streak);
    b.box([-0.05, -0.7, -0.015], [0.05, 0, 0.02]);
    return b.build();
  });
}
