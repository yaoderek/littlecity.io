// The shipwrecked's own things (Sea 46): their lantern's light, its road on the water, and the Great Lighthouse as it is seen
// from there, very far. Owner: Sea.

import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { compose, rotationX, translation } from '@/core/mat4';
import { LIGHTS_LOOK as E } from '@/parts/lights/look';
import { cached } from '@/parts/lights/art';
import { FINDS_LOOK } from '@/parts/lights/finds';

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
    for (const r of [1, 0.6]) b.lathe(Array.from({ length: 13 }, (_, i): [number, number] => [Math.sin((i / 12) * Math.PI) * r, -Math.cos((i / 12) * Math.PI) * r]), { segments: 24 });
    return b.build();
  });
}

/** Its flash: a four-pointed star in the XY plane, four short ones between, its long points 1 from the middle. */
export function starMesh(): MeshData {
  return cached('rescue-star', () => {
    const b = new MeshBuilder({ ink: 'rescue-star' });
    b.setPattern(airborne(PATTERN.glow)).setColor(ROAD).setInk('star');
    const W = 0.09;
    for (const [x, y] of [[0, 1], [0, -1], [1, 0], [-1, 0], [0.42, 0.42], [-0.42, 0.42], [0.42, -0.42], [-0.42, -0.42]] as const) {
      const long = Math.hypot(x, y), sx = (-y / long) * W, sy = (x / long) * W;
      b.quad([-sx, -sy, 0], [sx, sy, 0], [x, y, 0], [x, y, 0]);
      b.quad([sx, sy, 0], [-sx, -sy, 0], [x, y, 0], [x, y, 0]);
    }
    return b.build();
  });
}

/** Its light lying on the water round them: a flat wash, radius 1, stronger toward the middle. */
export function poolMesh(): MeshData {
  return cached('rescue-pool', () => {
    const b = new MeshBuilder({ ink: 'rescue-pool' });
    b.setColor(ROAD).setPattern(MIST).setInk('pool');
    [1, 0.72, 0.45].forEach((r, i) => b.lathe([[r, i * 0.01], [0, i * 0.01 + 0.004]], { segments: 28 }));
    return b.build();
  });
}

/** Its road on the water: broad flakes along +Z, thinner and further apart away from it. */
export function roadMesh(): MeshData {
  return cached('rescue-road', () => {
    const b = new MeshBuilder({ ink: 'rescue-road' });
    b.setPattern(airborne(PATTERN.glow)).setColor(ROAD).setInk('road');
    // (Flat leaf-shaped flakes, each its own length, so it reads as light broken by the swell.)
    for (let i = 0; i < 17; i++) {
      const z = 0.15 + i * 0.24, x = 0.24 * Math.sin(i * 2.4) * (0.5 + i / 24), w = (0.16 + 0.13 * Math.abs(Math.sin(i * 1.7))) * (1 - i / 26), d = 0.05;
      b.quad([x - w, 0, z], [x, 0, z + d], [x + w, 0, z], [x, 0, z - d]);
    }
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
