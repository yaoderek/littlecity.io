// The shipwrecked's own things (Sea 46): their lantern and its light, and the Great Lighthouse as it is seen
// from there, very far. Owner: Sea.

import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { compose, rotationX, rotationY, translation } from '@/core/mat4';
import { LIGHTS_LOOK as E } from '@/parts/lights/look';
import { cached } from '@/parts/lights/art';
import { FINDS_LOOK } from '@/parts/lights/finds';

type V3 = [number, number, number];
const BRASS = '#d9a24a', IRON = '#5b4a48', HAZE = '#8f9dbb';

/** The lantern in his hand, hung by its ring at the origin, 0.62 tall: a brass cap and foot, four bars, a round glass full of light. */
export function handLampMesh(): MeshData {
  return cached('rescue-lamp', () => {
    const b = new MeshBuilder({ ink: 'rescue-lamp' });
    b.setPattern(PATTERN.none).setColor(IRON).setInk('ring');
    for (let i = 0; i < 10; i++) {
      const p = (k: number): [number, number, number] => [Math.cos((k / 10) * Math.PI * 2) * 0.065, -0.065 + Math.sin((k / 10) * Math.PI * 2) * 0.065, 0], [x0, y0] = p(i), [x1, y1] = p(i + 1);
      for (const z of [0.012, -0.012]) b.quad(...((z > 0 ? [[x0, y0, z], [x0 * 1.3, y0 * 1.12, z], [x1 * 1.3, y1 * 1.12, z], [x1, y1, z]] : [[x1, y1, z], [x1 * 1.3, y1 * 1.12, z], [x0 * 1.3, y0 * 1.12, z], [x0, y0, z]]) as [V3, V3, V3, V3]));
    }
    b.setColor(BRASS).setInk('cap');
    b.lathe([[0.2, -0.25], [0.21, -0.235], [0.1, -0.16], [0.07, -0.12], [0, -0.11]], { segments: 14 });
    b.setInk('foot');
    b.lathe([[0, -0.62], [0.17, -0.62], [0.18, -0.57], [0.13, -0.55]], { segments: 14 });
    b.setPattern(airborne(PATTERN.glow)).setInk('glass');
    // (Whitest at its heart, amber at the rims.)
    for (const [color, line] of [['#ffc566', [[0.12, -0.55], [0.155, -0.49]]], ['#ffe9ad', [[0.155, -0.49], [0.168, -0.41], [0.158, -0.33]]], ['#ffc566', [[0.158, -0.33], [0.125, -0.25]]]] as const) {
      b.setColor(color);
      b.lathe(line.map(([r, y]): [number, number] => [r, y]), { segments: 14 });
    }
    b.setPattern(PATTERN.none).setColor(IRON).setInk('bars');
    for (let i = 0; i < 4; i++) b.at(rotationY((i * Math.PI) / 2 + Math.PI / 4), () => b.boxAt([0.178, -0.57, 0], [0.022, 0.33, 0.022]));
    return b.build();
  });
}

/** The staff he holds it up on: 1 tall from the origin, its short arm out to -X 0.24 from its head. */
export function staffMesh(): MeshData {
  return cached('rescue-staff', () => {
    const b = new MeshBuilder({ ink: 'rescue-staff' });
    b.setPattern(PATTERN.none).setColor(E.crate).setInk('staff');
    b.boxAt([0, 0, 0], [0.045, 1.04, 0.045]);
    b.boxAt([-0.13, 0.98, 0], [0.27, 0.035, 0.04]);
    return b.build();
  });
}

/** A barrel afloat on its side, whole at both ends, its middle at the origin, along Z. */
export function barrelMesh(): MeshData {
  return cached('rescue-barrel', () => {
    const b = new MeshBuilder({ ink: 'rescue-barrel' });
    b.at(compose(rotationX(Math.PI / 2), translation(0, -0.17, 0)), () => {
      b.setColor(E.crate).setInk('staves').setPattern(PATTERN.planks);
      b.lathe([[0, 0], [0.12, 0], [0.145, 0.09], [0.15, 0.17], [0.145, 0.25], [0.12, 0.34], [0, 0.34]], { segments: 12 });
      b.setColor(E.crateBand).setInk('hoops').setPattern(PATTERN.none);
      for (const y of [0.06, 0.28]) b.lathe([[0.135, y - 0.018], [0.148, y - 0.018], [0.15, y + 0.018], [0.135, y + 0.018]], { segments: 12 });
    });
    return b.build();
  });
}

/** The boulder the highest one stands on, its flat top at 0.62: broken rock, two smaller against it. */
export function boulderMesh(): MeshData {
  return cached('rescue-boulder', () => {
    const b = new MeshBuilder({ ink: 'rescue-boulder' });
    const rock = (x: number, z: number, r: number, h: number, seed: number): void => {
      const n = 8, ring = (y: number, k: number, s: number): [number, number, number][] =>
        Array.from({ length: n }, (_, i) => {
          const a = (i / n) * Math.PI * 2 + 0.2 * Math.sin(seed + i * 2.3), q = r * k * (1 + 0.16 * Math.sin(seed * 3.1 + i * 1.9 + s));
          return [x + Math.cos(a) * q, y, z + Math.sin(a) * q];
        });
      const rows = [ring(-0.1, 1.05, 0), ring(h * 0.45, 0.98, 1), ring(h * 0.88, 0.76, 2), ring(h, 0.52, 3)];
      for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) b.quad(rows[j]![i]!, rows[j + 1]![i]!, rows[j + 1]![(i + 1) % n]!, rows[j]![(i + 1) % n]!);
      const top = rows[3]!;
      for (let i = 1; i + 1 < n; i++) b.tri(top[0]!, top[i + 1]!, top[i]!);
    };
    b.setColor(FINDS_LOOK.reef).setPattern(PATTERN.rock).setInk('rock');
    rock(0, 0, 0.6, 0.62, 1);
    b.setInk('rock-b');
    rock(0.42, 0.34, 0.34, 0.3, 4);
    b.setInk('rock-c');
    rock(-0.44, 0.2, 0.3, 0.36, 7);
    return b.build();
  });
}

/**
 * The Great Lighthouse in the haze: one tone, no ink, its foot lost in the cloud. A broad stepped foot, the tall shaft, its
 * two galleries, the lantern room (dark) and the roof. 10 tall from y 0; the instance's first number is how much of it shows.
 */
export function greatHazeMesh(): MeshData {
  return cached('rescue-great', () => {
    const b = new MeshBuilder({ ink: 'rescue-great' });
    b.setColor(HAZE).setPattern(MIST).setInk('haze');
    b.lathe([
      [1.9, 0], [1.75, 1.1], [1.35, 1.15], [1.2, 2.2], [0.95, 2.3], [0.78, 5.1], [1.02, 5.15], [1.02, 5.4], [0.7, 5.45], [0.55, 7.5], [0.84, 7.55], [0.84, 7.8], [0.46, 7.85], [0.46, 8.75], [0.62, 8.8], [0, 10],
    ], { segments: 16, smooth: false });
    return b.build();
  });
}
