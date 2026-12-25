// The shipwrecked's own things (Sea 46): their lantern's light, its road on the water, and the Great Lighthouse as it is seen
// from there, very far. Owner: Sea.

import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { cached } from '@/parts/lights/art';

const LIGHT = '#ffc65a', ROAD = '#ffd684', HAZE = '#8f9dbb';

/** The lantern's glow, 0.24 tall from y 0. */
export function glowMesh(): MeshData {
  return cached('rescue-glow', () => {
    const b = new MeshBuilder({ ink: 'rescue-glow' });
    b.setPattern(airborne(PATTERN.glow)).setColor(LIGHT).setInk('glow');
    b.lathe([[0, 0], [0.085, 0.04], [0.1, 0.12], [0.085, 0.2], [0, 0.24]], { segments: 8 });
    return b.build();
  });
}

/** Its light in the air: soft shells, radius 1. */
export function haloMesh(): MeshData {
  return cached('rescue-halo', () => {
    const b = new MeshBuilder({ ink: 'rescue-halo' });
    b.setColor(LIGHT).setPattern(MIST).setInk('halo');
    for (const r of [1, 0.7, 0.45]) b.lathe(Array.from({ length: 7 }, (_, i): [number, number] => [Math.sin((i / 6) * Math.PI) * r, -Math.cos((i / 6) * Math.PI) * r]), { segments: 12 });
    return b.build();
  });
}

/** Its road on the water: broad flakes along +Z, thinner and further apart away from it. */
export function roadMesh(): MeshData {
  return cached('rescue-road', () => {
    const b = new MeshBuilder({ ink: 'rescue-road' });
    b.setPattern(airborne(PATTERN.glow)).setColor(ROAD).setInk('road');
    for (const [z, x, wide, deep] of [[0.2, 0, 0.7, 0.34], [0.8, 0.09, 0.6, 0.3], [1.45, -0.1, 0.5, 0.28], [2.1, 0.07, 0.4, 0.24], [2.8, -0.06, 0.3, 0.2], [3.5, 0.04, 0.2, 0.16]] as const) b.boxAt([x, 0, z], [wide, 0.012, deep]);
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
