// What is drawn in the air and on the water while she flies (Fighting 48): the ring where a bomb would fall, a gun's line at her,
// and her first flight's raft. Owner: Fighting.
import type { Vec3 } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { tube } from '@/parts/ground/kit';
import { ball } from '@/parts/monuments/kit';
import { cached } from '@/parts/lights/art';
import { LIVERY } from '@/parts/lights/planes/kit';

/** The foe's red: the rings' where shots land on the sea (../fighting/landing/landing.show.ts), purer, for a line is mostly its ink. */
const RED = '#ff2d1a';

const flat = (mesh: MeshData): MeshData => {
  for (let i = 0; i < mesh.normal.length; i += 3) mesh.normal.set([0, 1, 0], i);
  return mesh;
};

/** Where a bomb would come down: a dashed ring 1 in radius and a dot, lying flat, red on a pale edge. */
export function markMesh(): MeshData {
  return cached('glider-mark', () => {
    const b = new MeshBuilder({ ink: 'glider-mark' });
    b.setPattern(airborne(PATTERN.glow)).setInk('mark');
    const n = 48, at = (i: number, r: number, y: number): Vec3 => [Math.sin((i / n) * Math.PI * 2) * r, y, Math.cos((i / n) * Math.PI * 2) * r];
    const band = (r0: number, r1: number, y: number, on: (i: number) => boolean): void => {
      for (let i = 0; i < n; i++) if (on(i)) b.quad(at(i, r0, y), at(i, r1, y), at(i + 1, r1, y), at(i + 1, r0, y));
    };
    const dash = (i: number): boolean => i % 6 < 4;
    b.setColor('#fff4dc');
    band(0.8, 1.06, 0, dash);
    band(0.0, 0.2, 0, () => true);
    b.setColor('#e0492f');
    band(0.86, 1, 0.02, dash);
    band(0.0, 0.14, 0.02, () => true);
    return flat(b.build());
  });
}

/** A gun's line, 1 long along +Z and 1 wide across X, its face to +Y (turned to the eye as it is placed): red. */
export function lineMesh(): MeshData {
  return cached('sky-line', () => {
    const b = new MeshBuilder({ ink: 'sky-line' });
    b.setPattern(airborne(PATTERN.glow)).setInk('line');
    const strip = (x0: number, x1: number, y: number): void => {
      const q: [Vec3, Vec3, Vec3, Vec3] = [[x0, y, 0], [x0, y, 1], [x1, y, 1], [x1, y, 0]];
      b.quad(q[0], q[1], q[2], q[3]);
      b.quad(q[3], q[2], q[1], q[0]);
    };
    b.setColor(RED);
    strip(-0.5, 0.5, 0);
    return flat(b.build());
  });
}

/** The raft to drop one on: logs lashed together, a round target lying on them, a flag to find it by. About three across. */
export function raftMesh(): MeshData {
  return cached('sky-raft', () => {
    const b = new MeshBuilder({ ink: 'sky-raft' });
    b.setPattern(airborne(PATTERN.none)).setInk('log');
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 0.42, l = 1.5 - 0.09 * ((i * 5) % 3);
      b.setColor(i % 2 ? '#a8794e' : '#8f6340');
      tube(b, [[x, 0.06, -l], [x, 0.06, l]], 0.2, { seg: 8 });
    }
    b.setInk('rope').setColor('#e6d2a4');
    for (const z of [-1.05, 1.05]) tube(b, [[-1.45, 0.27, z], [1.45, 0.27, z]], 0.05, { seg: 5 });
    b.setInk('target').setPattern(airborne(PATTERN.glow));
    const disc = (r: number, y: number, colour: string): void => {
      b.setColor(colour);
      const at = (i: number): Vec3 => [Math.sin((i / 28) * Math.PI * 2) * r, y, Math.cos((i / 28) * Math.PI * 2) * r];
      for (let i = 0; i < 28; i++) b.quad([0, y, 0], at(i), at(i + 1), [0, y, 0]);
    };
    disc(1.22, 0.3, LIVERY.cream);
    disc(0.98, 0.31, LIVERY.red);
    disc(0.64, 0.32, LIVERY.cream);
    disc(0.32, 0.33, LIVERY.red);
    b.setPattern(airborne(PATTERN.none)).setInk('pole').setColor(LIVERY.wood);
    tube(b, [[1.2, 0.2, -1.2], [1.2, 2.3, -1.2]], 0.05, { seg: 6 });
    b.setInk('flag').setColor(LIVERY.red);
    const f: [Vec3, Vec3, Vec3, Vec3] = [[1.2, 2.25, -1.2], [2.2, 2.05, -1.1], [2.2, 1.75, -1.1], [1.2, 1.55, -1.2]];
    b.quad(f[0], f[1], f[2], f[3]);
    b.quad(f[3], f[2], f[1], f[0]);
    return b.build();
  });
}

/** A lick of fire at her: an orange tongue with a yellow heart. */
export function flameMesh(): MeshData {
  return cached('sky-flame', () => {
    const b = new MeshBuilder({ ink: 'sky-flame' });
    b.setPattern(airborne(PATTERN.glow)).setInk('flame').setColor('#f08a2e');
    ball(b, 0, 0, 0, 0.42, 0.5, 9);
    b.setInk('heart').setColor('#ffe08a');
    ball(b, 0, -0.08, 0.2, 0.27, 0.32, 8);
    return b.build();
  });
}
