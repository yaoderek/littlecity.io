// The firework rocket as it is drawn (Fighting 41): a paper toy on a stick, and what its shell throws. Nose to +Z. Owner: Fighting.

import { rotationX, translation } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { cached } from '@/parts/lights/art';
import { SHELLS } from './tune';

const PAPER = '#f7ecd2', RED = '#d8503f', BLUE = '#4f8fd0', GOLD = '#f0c35c', WOOD = '#c99255', INKY = '#6d5a52';

const lighter = (hex: string, k: number): string => `#${[1, 3, 5].map((i) => Math.round(255 * k + parseInt(hex.slice(i, i + 2), 16) * (1 - k)).toString(16).padStart(2, '0')).join('')}`;

/** About 1.1 long without its stick, which trails 1.3 behind. */
export function rocketMesh(): MeshData {
  return cached('firework-rocket', () => {
    const b = new MeshBuilder({ ink: 'firework-rocket' }), none = airborne(PATTERN.none);
    b.at(rotationX(Math.PI / 2), () => {
      b.setPattern(none).setInk('body');
      // (Its paper wound in bands, red and cream.)
      for (let i = 0; i < 5; i++) {
        // (Lit from within, a paper lantern: at night it is seen.)
        b.setPattern(airborne(PATTERN.glow)).setColor(i % 2 ? PAPER : RED);
        b.lathe([[0.15, -0.35 + i * 0.13], [0.15, -0.35 + (i + 1) * 0.13]], { segments: 14 });
      }
      b.setColor(GOLD).setPattern(none).setInk('band');
      b.lathe([[0.15, 0.28], [0.178, 0.29], [0.178, 0.34], [0.15, 0.35]], { segments: 14 });
      b.setColor(BLUE).setInk('cap');
      b.lathe([[0.15, 0.3], [0.225, 0.33], [0.12, 0.58], [0, 0.76]], { segments: 14 });
      b.setColor(INKY).setInk('bell');
      b.lathe([[0, -0.33], [0.1, -0.4], [0.12, -0.44], [0.15, -0.35]], { segments: 12 });
    });
    b.setColor(WOOD).setPattern(none).setInk('stick');
    b.at(translation(0, -0.185, -0.55), () => b.boxAt([0, 0, 0], [0.06, 0.06, 1.7]));
    b.setColor(GOLD).setInk('ties');
    for (const z of [0.12, -0.22]) b.at(translation(0, -0.17, z), () => b.boxAt([0, 0, 0], [0.13, 0.09, 0.05]));
    return b.build();
  });
}

/** One petal of the shell: a streak from its bright head at the origin back along -Z to a point 1 away. `part`: 0 the round, 1 its heart, 2 the crackle. */
export function petalMesh(shell: number, part: number): MeshData {
  return cached(`firework-petal-${shell}-${part}`, () => {
    const b = new MeshBuilder({ ink: 'firework-shell' }), color = SHELLS[shell]![part]!;
    b.setPattern(airborne(PATTERN.glow)).setInk('petal');
    b.at(rotationX(-Math.PI / 2), () => {
      // (A drop, round at its head and drawn out to a point, all of one colour: a pale cap made a pencil of it.)
      b.setColor(lighter(color, part === 2 ? 0 : 0.12));
      b.lathe([[0, -0.03], [0.3, -0.015], [0.46, 0.02], [0.5, 0.07], [0.4, 0.24], [0.22, 0.55], [0, 1]], { segments: 7 });
    });
    // (Flat, as light is: one way up for all of it.)
    const mesh = b.build();
    for (let i = 0; i < mesh.normal.length; i += 3) mesh.normal.set([0, 0, 1], i);
    return mesh;
  });
}

/** (2026-12-29, Derek: "should have some stars coming out") A star of the shell: five points, plump in the middle, 1 across, its facets two shades of its colour. */
export function starMesh(shell: number, part: number): MeshData {
  return cached(`firework-big-star-${shell}-${part}`, () => {
    const b = new MeshBuilder({ ink: 'firework-shell' }), color = SHELLS[shell]![part]!;
    b.setPattern(airborne(PATTERN.glow)).setInk('petal');
    const rim = Array.from({ length: 10 }, (_, i): [number, number, number] => {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.235 : 0.52;
      return [Math.cos(a) * r, Math.sin(a) * r, 0];
    });
    // (One way up for all of it: its two shades are its light, no crease is inked across it.)
    const normals = Array.from({ length: 3 }, (): [number, number, number] => [0, 1, 0]);
    for (const side of [1, -1]) for (let i = 0; i < 10; i++) {
      const p = rim[i]!, q = rim[(i + 1) % 10]!, mid: [number, number, number] = [0, 0, 0.2 * side];
      b.setColor(lighter(color, i % 2 ? 0.05 : 0.42));
      b.polygon(side > 0 ? [mid, p, q] : [mid, q, p], { normals });
    }
    return b.build();
  });
}

/** An ember or a star of the crackle: a little six-pointed jack, 1 across. */
export function starletMesh(shell: number, part: number): MeshData {
  return cached(`firework-star-${shell}-${part}`, () => {
    const b = new MeshBuilder({ ink: 'firework-shell' });
    b.setPattern(airborne(PATTERN.glow)).setInk('petal').setColor(part < 0 ? '#ffd27a' : SHELLS[shell]![part]!);
    for (const turn of [0, 1, 2]) {
      const p = (u: number, v: number): [number, number, number] => (turn === 0 ? [u, v, 0] : turn === 1 ? [0, u, v] : [v, 0, u]);
      const pts = Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2, r = i % 2 ? 0.15 : 0.5;
        return p(Math.cos(a) * r, Math.sin(a) * r);
      });
      // (One way up for all of it: no crease is inked across a spark.)
      const normals = pts.map((): [number, number, number] => [0, 1, 0]);
      b.polygon(pts, { normals });
      b.polygon([...pts].reverse(), { normals });
    }
    return b.build();
  });
}
