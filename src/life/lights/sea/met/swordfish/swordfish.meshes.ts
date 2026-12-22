// The swordfish as drawn (Sea 36), by the hand that drew the dolphins (../../life/sealife.meshes.ts: a body turned through
// its slices in one ink group, fins thin sheets seen from both sides, a dark dot of an eye): a long steel-blue back over a
// silver belly, a sword as long as its head and shoulders, a tall sickle of a fin, a crescent tail hinged to beat from side
// to side. Faces +Z, its middle at the origin, about 1.9 columns sword and all.
//
//   under     its shape seen under the water (MIST)
//   cut       the V a fin leaves as it cuts the sea (MIST; its strength its param)

import type { Vec3 } from '@/core/mat4';
import { MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { ball } from '@/parts/actors/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';
import { bothSides, fin, LIFE_LOOK, loft, lying, mix, smooth, type Rgb } from '../../life/sealife.meshes';

const HUE = { back: '#4d78a8', flank: '#8db4d0', belly: '#f3f5f1', fin: '#3f6592', sword: '#5d7f9f' } as const;

/** Where its tail turns on its body. */
export const SWORD_HINGE: Vec3 = [0, 0, -0.5];

const skin = (v: number, u: number): Rgb => {
  const belly = smooth(0.02, -0.5, v);
  const back = mix(mix(HUE.back, HUE.flank, smooth(0.55, 0.0, v)), HUE.belly, belly);
  // (Its sword runs out of its brow: darker, one colour all round.)
  return mix(HUE.sword, back, smooth(0.16, 0.34, u));
};

export function swordfishMesh(): MeshData {
  return cached('swordfish-body', () => {
    const b = new MeshBuilder({ ink: 'swordfish' });
    b.setPattern(PATTERN.none).setInk('body');
    loft(b, [
      [1.12, 0.004, 0.003, 0.003, 0.015],
      [1.0, 0.014, 0.008, 0.008, 0.014],
      [0.8, 0.026, 0.013, 0.013, 0.01],
      [0.62, 0.04, 0.024, 0.026, 0.004],
      [0.54, 0.062, 0.06, 0.055, 0],
      [0.45, 0.09, 0.108, 0.088, 0],
      [0.32, 0.118, 0.152, 0.126, 0],
      [0.16, 0.13, 0.168, 0.146, 0],
      [0, 0.124, 0.158, 0.138, 0],
      [-0.16, 0.104, 0.13, 0.114, 0],
      [-0.32, 0.076, 0.094, 0.084, 0],
      [-0.46, 0.048, 0.058, 0.054, 0],
      [-0.53, 0.034, 0.042, 0.04, 0],
      [-0.56, 0.004, 0.004, 0.004, 0],
    ], skin, 14);
    // The tall sickle fin; a small one far back; the long low one beneath.
    fin(b, [[0, 0.13, 0.3], [0, 0.28, 0.23], [0, 0.42, 0.1], [0, 0.47, -0.02], [0, 0.4, 0.0], [0, 0.3, 0.06], [0, 0.2, 0.1], [0, 0.14, 0.08]], HUE.fin);
    fin(b, [[0, 0.07, -0.38], [0, 0.125, -0.45], [0, 0.07, -0.44]], HUE.fin);
    fin(b, [[0, -0.1, -0.2], [0, -0.23, -0.34], [0, -0.15, -0.33], [0, -0.07, -0.36]], HUE.fin);
    for (const s of [-1, 1]) {
      const p = (x: number, y: number, z: number): Vec3 => [s * x, y, z];
      fin(b, [p(0.1, -0.08, 0.3), p(0.21, -0.15, 0.2), p(0.31, -0.21, 0.04), p(0.22, -0.16, 0.1), p(0.11, -0.09, 0.2)], HUE.fin, HUE.flank);
    }
    b.setColor(PALETTE.foam);
    for (const s of [-1, 1]) ball(b, s * 0.078, 0.034, 0.465, 0.018, 0.032, 0.032, 8, 5);
    b.setColor(PALETTE.ink);
    for (const s of [-1, 1]) ball(b, s * 0.09, 0.034, 0.47, 0.012, 0.021, 0.021, 7, 4);
    return b.build();
  });
}

/** Its tail stock and crescent: the hinge at the origin, reaching back along −Z; turned about Y, it beats. */
export function swordfishTailMesh(): MeshData {
  return cached('swordfish-tail', () => {
    const b = new MeshBuilder({ ink: 'swordfish' });
    b.setPattern(PATTERN.none).setInk('body');
    loft(b, [[0.03, 0.004, 0.004, 0.004], [0.015, 0.034, 0.044, 0.042], [-0.06, 0.026, 0.032, 0.03], [-0.12, 0.022, 0.03, 0.028], [-0.14, 0.003, 0.003, 0.003]], (v) => skin(v, 1), 8);
    fin(b, [[0, 0, -0.08], [0, 0.12, -0.14], [0, 0.25, -0.25], [0, 0.33, -0.37], [0, 0.2, -0.28], [0, 0.08, -0.205], [0, 0, -0.19], [0, -0.08, -0.205], [0, -0.2, -0.28], [0, -0.33, -0.37], [0, -0.25, -0.25], [0, -0.12, -0.14]], HUE.fin);
    return b.build();
  });
}

export function swordfishUnderMesh(): MeshData {
  return cached('swordfish-under', () => {
    const b = new MeshBuilder({ ink: 'sealife-under' });
    b.setColor(LIFE_LOOK.under).setPattern(MIST).setInk('under');
    lying(b, [[0, 0.1], ...bothSides([[0, 1.12], [0.025, 0.7], [0.06, 0.54], [0.12, 0.32], [0.13, 0.1], [0.1, -0.18], [0.05, -0.48], [0.03, -0.7]])]);
    for (const s of [-1, 1]) lying(b, [[s * 0.09, 0.3], [s * 0.22, 0.2], [s * 0.31, 0.04], [s * 0.2, 0.1], [s * 0.1, 0.18]]);
    return b.build();
  });
}

/** Two thin lines of white water opening behind a fin at the origin, 1 long. */
export function cutMesh(): MeshData {
  return cached('swordfish-cut', () => {
    const b = new MeshBuilder({ ink: 'swordfish-cut' });
    b.setColor(PALETTE.foam).setPattern(MIST).setInk('cut');
    for (const s of [-1, 1]) lying(b, [[0, 0.06], [s * 0.05, -0.06], [s * 0.16, -0.42], [s * 0.3, -1], [s * 0.22, -0.72], [s * 0.09, -0.36]]);
    return b.build();
  });
}
