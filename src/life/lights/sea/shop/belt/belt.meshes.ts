// What the belt's things look like in use (Sea 43), placed by ./belt.show.ts: the kite sail flying, the raft with its false
// sail, a mine afloat, what floats over a sunken ship, a signal rocket and its sparks. Owner: Sea. +Z ahead, y 0 the water.

import { rotationX, translation, type Vec3 } from '@/core/mat4';
import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { stick } from '@/parts/actors/boats/hull';
import { ball } from '@/parts/actors/kit';
import { cached } from '@/parts/lights/art';
import { BELT_COLOURS as C, bellShape, mineShape } from './pieces';

/** Half the kite's span, and how far its tips hang under its middle. */
export const KITE = { half: 1.75, drop: 0.95, chord: 1.15 } as const;
const on = (u: number, v: number): Vec3 => {
  // u across (−1 to 1), v from its leading edge (0) to its trailing one (1): an arch, bellied, its tips drawn in.
  const a = u * 1.15, wide = 1 - 0.45 * u * u;
  return [Math.sin(a) / Math.sin(1.15) * KITE.half, (Math.cos(a) - 1) / (1 - Math.cos(1.15)) * KITE.drop + Math.sin(v * Math.PI) * 0.22 * wide, (0.5 - v) * KITE.chord * wide];
};

/** The kite sail: eight panels, red and cream, its middle's leading edge near the origin. */
export const kiteMesh = (): MeshData =>
  cached('belt-kite', () => {
    const b = new MeshBuilder({ ink: 'belt-kite' });
    const N = 8, M = 4;
    for (let i = 0; i < N; i++) {
      b.with({ color: i === 0 || i === N - 1 ? C.gold : i % 2 ? C.cream : C.red, pattern: airborne(PATTERN.none), ink: `panel${i}` }, () => {
        for (let j = 0; j < M; j++) {
          const p = (di: number, dj: number): Vec3 => on(((i + di) / N) * 2 - 1, (j + dj) / M);
          b.quad(p(0, 0), p(1, 0), p(1, 1), p(0, 1));
          b.quad(p(0, 1), p(1, 1), p(1, 0), p(0, 0));
        }
      });
    }
    return b.build();
  });
/** Where its lines are made fast: its two tips and two points between, in its own frame. */
export const KITE_TIES: readonly Vec3[] = [on(-1, 0.4), on(-0.45, 0.4), on(0.45, 0.4), on(1, 0.4)];

export const mineMesh = (): MeshData =>
  cached('belt-mine', () => {
    const b = new MeshBuilder({ ink: 'belt-mine' });
    mineShape(b, 0.42);
    return b.build();
  });

export const bellMesh = (): MeshData =>
  cached('belt-bell', () => {
    const b = new MeshBuilder({ ink: 'belt-bell' });
    bellShape(b, 0.8);
    return b.build();
  });

/** The raft: five logs lashed, a crooked mast, a patched sail with a ship painted on it, a lantern so it is seen. */
export const raftMesh = (): MeshData =>
  cached('belt-raft', () => {
    const b = new MeshBuilder({ ink: 'belt-raft' });
    b.with({ color: C.wood, pattern: PATTERN.planks, ink: 'logs' }, () => {
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 0.3, l = 1.05 + ((i * 7) % 3) * 0.12;
        stick(b, [x, 0.08, -l], [x, 0.08, l * 0.95], 0.3);
      }
    });
    b.with({ color: C.rope, pattern: PATTERN.none, ink: 'lashing' }, () => {
      for (const z of [-0.62, 0.62]) stick(b, [-0.8, 0.24, z], [0.8, 0.24, z], 0.09);
    });
    b.with({ color: '#8a5a34', pattern: PATTERN.planks, ink: 'mast' }, () => {
      stick(b, [0, 0.1, 0.1], [0.05, 2.55, 0], 0.1);
      stick(b, [-0.98, 2.3, 0.1], [1.0, 2.36, 0.1], 0.07);
      stick(b, [-0.85, 0.75, 0.12], [0.88, 0.72, 0.12], 0.06);
    });
    const N = 6, M = 4;
    const cloth = (x0: number, x1: number, y0: number, y1: number, out: number): void => {
      const at = (i: number, j: number): Vec3 => {
        const u = i / N, v = j / M;
        return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, 0.14 + out + 0.34 * Math.sin(u * Math.PI) * Math.sin((0.15 + v * 0.75) * Math.PI)];
      };
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
        b.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
        b.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j));
      }
    };
    b.with({ color: C.cream, pattern: PATTERN.none, ink: 'sail' }, () => cloth(-0.88, 0.9, 0.76, 2.28, 0));
    b.with({ color: '#c9a878', pattern: PATTERN.none, ink: 'patch' }, () => {
      b.box([0.26, 1.72, 0.44], [0.6, 2.02, 0.47]);
      b.box([-0.62, 0.98, 0.42], [-0.3, 1.24, 0.45]);
    });
    b.with({ color: C.red, pattern: PATTERN.none, ink: 'pennant' }, () => {
      const p: Vec3[] = [[0.05, 2.6, 0], [0.05, 2.34, 0], [-0.62, 2.44, -0.1]];
      b.tri(p[0]!, p[1]!, p[2]!);
      b.tri(p[2]!, p[1]!, p[0]!);
    });
    b.with({ color: '#ffd96e', pattern: airborne(PATTERN.glow), ink: 'lamp' }, () => ball(b, 0.5, 0.42, -0.6, 0.13, 0.16, 0.13, 8, 6));
    return b.build();
  });

/** Over a sunken ship: her masthead still standing out of the water with a torn flag, a cask and a plank adrift by it. */
export const lostMesh = (): MeshData =>
  cached('belt-lost', () => {
    const b = new MeshBuilder({ ink: 'belt-lost' });
    b.with({ color: '#8a6a4c', pattern: PATTERN.planks, ink: 'mast' }, () => {
      stick(b, [0, -0.3, 0], [0.42, 2.3, 0.12], 0.15);
      stick(b, [-0.62, 1.36, 0.3], [1.12, 1.72, -0.1], 0.1);
      stick(b, [0.95, 0.05, 0.75], [1.75, 0.07, 0.15], 0.15);
    });
    // Her crow's nest, and the stays still fast to it.
    b.with({ color: C.wood, pattern: PATTERN.planks, ink: 'nest' }, () => b.at(translation(0.3, 1.78, 0.08), () => b.lathe([[0, 0], [0.2, 0], [0.27, 0.3], [0.21, 0.3], [0.16, 0.06], [0, 0.06]], { segments: 10 })));
    b.with({ color: C.rope, pattern: PATTERN.none, ink: 'stays' }, () => {
      stick(b, [0.36, 1.95, 0.1], [-0.55, 0, 0.62], 0.035);
      stick(b, [0.36, 1.95, 0.1], [0.2, 0, -0.85], 0.035);
    });
    b.with({ color: '#8f8a92', pattern: PATTERN.none, ink: 'rag' }, () => {
      const q: Vec3[] = [[0.42, 2.28, 0.12], [0.36, 1.98, 0.1], [-0.16, 1.92, 0.24], [-0.02, 2.08, 0.2], [-0.34, 2.16, 0.26]];
      for (let i = 1; i + 1 < q.length; i++) {
        b.tri(q[0]!, q[i]!, q[i + 1]!);
        b.tri(q[i + 1]!, q[i]!, q[0]!);
      }
    });
    b.with({ color: C.wood, pattern: PATTERN.planks, ink: 'cask' }, () => ball(b, -0.7, 0.05, -0.35, 0.24, 0.2, 0.3, 10, 7));
    b.with({ color: C.dark, pattern: PATTERN.metal, ink: 'hoop' }, () => b.box([-0.95, 0.04, -0.38], [-0.45, 0.27, -0.32]));
    return b.build();
  });

export const rocketMesh = (): MeshData =>
  cached('belt-rocket', () => {
    const b = new MeshBuilder({ ink: 'belt-rocket' });
    b.setPattern(airborne(PATTERN.none));
    b.setInk('body').setColor(C.red);
    b.lathe([[0.1, 0], [0.1, 0.42], [0.15, 0.42], [0, 0.72]], { segments: 10 });
    b.setInk('stick').setColor(C.wood);
    stick(b, [0.1, -0.6, 0], [0.1, 0.3, 0], 0.04);
    b.setPattern(airborne(PATTERN.glow)).setInk('fire').setColor('#ffd96e');
    b.at(rotationX(Math.PI), () => b.lathe([[0.1, 0], [0.13, 0.12], [0, 0.5]], { segments: 8 }));
    return b.build();
  });

export const SPARKS = ['#ff8a4c', '#ffd24a', '#fff6d2'] as const;
/** One spark, its head at the origin and its tail 1 behind it (−Z), as light: no pen line round it (MIST; param a its strength). */
export const sparkMesh = (look: number): MeshData =>
  cached(`belt-spark${look}`, () => {
    const b = new MeshBuilder({ ink: `belt-spark${look}` });
    b.setPattern(MIST).setInk('spark').setColor(SPARKS[look % SPARKS.length]!);
    ball(b, 0, 0, 0, 0.11, 0.11, 0.14, 7, 5);
    b.at(rotationX(-Math.PI / 2), () => b.lathe([[0.09, 0.05], [0, 1]], { segments: 6 }));
    return b.build();
  });
/** The hook at a grapnel line's end. */
export const hookMesh = (): MeshData =>
  cached('belt-hook', () => {
    const b = new MeshBuilder({ ink: 'belt-hook' });
    b.setPattern(airborne(PATTERN.metal)).setColor(C.dark).setInk('hook');
    stick(b, [0, 0, -0.32], [0, 0, 0.12], 0.07);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5, x = Math.cos(a), y = Math.sin(a);
      stick(b, [0, 0, 0.12], [x * 0.2, y * 0.2, 0.08], 0.06);
      stick(b, [x * 0.2, y * 0.2, 0.08], [x * 0.26, y * 0.26, -0.12], 0.05);
    }
    return b.build();
  });
