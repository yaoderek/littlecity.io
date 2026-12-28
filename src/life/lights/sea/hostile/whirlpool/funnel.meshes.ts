// (Look 12) A whirlpool's own water as a mesh: its funnel, one across its reach (the rim at radius 1, y in the same
// measure), with ridges winding down it and a torn lip rolling over its edge; the spray that comes off the lip; and what
// it has caught. Painted by src/render/shaders/whirl.ts (WHIRL_PATTERN). Owner: Look.

import { compose, rotationX, rotationY, translation, type Vec3 } from '@/core/mat4';
import { rand } from '@/core/rand';
import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData, type PatternId } from '@/gen/mesh';
import { smoothBall } from '@/gen/soft';
import { cached } from '@/parts/lights/art';
import { WHIRL, whirlDrop } from '@/render/whirl';
import { PALETTE, RAMPS } from '@/style/palette';

/** The funnel's own pattern (shaders/whirl.ts). */
const WHIRL_PATTERN = airborne(44 as PatternId);
const TAU = Math.PI * 2;

const part01 = (k: number): number => Math.max(0, Math.min(1, k));
/** How torn the lip is at an angle: 1 rolling and breaking, 0 the water pouring over with no lip at all. */
export function tornAt(a: number): number {
  const k = part01((0.42 + 0.34 * Math.sin(a * 2 + 0.6) + 0.3 * Math.sin(a * 3 + 2.1) + 0.16 * Math.sin(a * 7 + 0.4) - 0.42) / 0.3);
  return k * k * (3 - 2 * k);
}
/** How high it stands there (of the reach). */
export function lipAt(a: number): number {
  const k = 0.5 + 0.24 * Math.sin(a * 5 + 1) + 0.2 * Math.sin(a * 9 + 2.4) + 0.14 * Math.sin(a * 17 + 0.7);
  return tornAt(a) * (0.022 + 0.05 * part01(k) ** 1.4);
}

/** The funnel, turning as one: its lines run on it by themselves. Its colour tells the shader the lip (WHIRL_WATER); its ink is the sea's: no pen line round it. */
export function funnelMesh(): MeshData {
  return cached('whirl-funnel', () => {
    const b = new MeshBuilder({ ink: 'whirl' });
    b.setColor('#000000').setPattern(WHIRL_PATTERN).setInkId(new MeshBuilder({ ink: 'terrain' }).inkOf('sea'));
    const N = 144;
    // Rows from the flat sea, down its bend, up the lip's back where there is one, over it and under it, then down the wall.
    type Row = { at: (a: number) => readonly [number, number]; up: number; hollow?: boolean };
    const bend = (e: number): Row => ({ at: () => [e, whirlDrop(e, 1)], up: 0 });
    const lip = (e: number, inward: number, k: number, up: number, hollow = false): Row => ({ up, hollow, at: (a) => { const h = lipAt(a), q = e - inward * h; return [q, whirlDrop(q, 1) + k * h]; } });
    const rows: Row[] = [
      // (Its outermost row lies a hair under the sheet, past the edge of the opening: no gap between the two.)
      { at: () => [WHIRL.out + 0.012, -0.0006], up: 0 },
      ...[1.42, 1.36, 1.27, 1.19, 1.12, 1.07].map(bend),
      lip(1.03, 0, 0.28, 0.3), lip(1.008, 0, 0.8, 0.8), lip(0.99, 0.35, 1, 1), lip(0.976, 0.6, 0.72, 0.9),
      lip(0.972, 0.2, 0.3, 0.3, true),
    ];
    const wall = 26;
    for (let j = 0; j <= wall; j++) {
      const t = j / wall, e = 0.965 * (1 - t) ** 1.15 + WHIRL.throat * 0.5 * (1 - (1 - t) ** 1.15);
      rows.push({
        up: 0,
        at: (a) => {
          // (Ridges down the paths of the water, deepest half way.)
          const p = a - WHIRL.wind * Math.log(e), k = Math.sin(Math.PI * Math.min(1, (0.965 - e) * 1.15)) ** 0.8;
          return [e, whirlDrop(e, 1) + 0.016 * k * (Math.sin(p * 5) + 0.5 * Math.sin(p * 8 + 1.3))];
        },
      });
    }
    const point = (j: number, i: number): Vec3 => {
      const a = (i / N) * TAU, [d, y] = rows[j]!.at(a);
      return [Math.cos(a) * d, y, Math.sin(a) * d];
    };
    const grid = rows.map((_, j) => Array.from({ length: N + 1 }, (_, i) => point(j, i % N)));
    const normal = (j: number, i: number): Vec3 => {
      const u = grid[Math.max(0, j - 1)]![i]!, v = grid[Math.min(rows.length - 1, j + 1)]![i]!, l = grid[j]![(i + N - 1) % N]!, r = grid[j]![(i + 1) % N]!;
      const ax = v[0] - u[0], ay = v[1] - u[1], az = v[2] - u[2], bx = r[0] - l[0], by = r[1] - l[1], bz = r[2] - l[2];
      const n: Vec3 = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx], k = Math.hypot(...n) || 1;
      return [n[0] / k, n[1] / k, n[2] / k];
    };
    const normals = rows.map((_, j) => Array.from({ length: N + 1 }, (_, i) => normal(j, i % N)));
    const torn = Array.from({ length: N + 1 }, (_, i) => Math.round(255 * tornAt(((i % N) / N) * TAU)));
    for (let j = 0; j + 1 < rows.length; j++) {
      const o = rows[j]!, n = rows[j + 1]!, g = o.hollow || n.hollow ? 255 : 0;
      for (let i = 0; i < N; i++) {
        const at = (row: Row, k: number): readonly [number, number, number] => [torn[k]!, torn[i]! + torn[i + 1]! > 60 ? g : 0, Math.round(255 * row.up * (torn[k]! / 255))];
        b.quad(grid[j]![i]!, grid[j + 1]![i]!, grid[j + 1]![i + 1]!, grid[j]![i + 1]!, {
          normals: [normals[j]![i]!, normals[j + 1]![i]!, normals[j + 1]![i + 1]!, normals[j]![i + 1]!],
          colors: [at(o, i), at(n, i), at(n, i + 1), at(o, i + 1)],
        });
      }
    }
    // The bottom of it.
    const last = grid[rows.length - 1]!, low = last[0]![1] - 0.03;
    for (let i = 0; i < N; i++) b.tri(last[i]!, [0, low, 0], last[i + 1]!, { normals: [[0, 1, 0], [0, 1, 0], [0, 1, 0]] });
    return b.build();
  });
}

/** Spray torn off the lip: fine drops drawn out long, flung up and on the way the water goes, in sheaves. (A wash, as mist is: the pen drew each one round, a shard of paper.) */
export function sprayMesh(look: number): MeshData {
  return cached(`whirl-spray-${look}`, () => {
    const b = new MeshBuilder({ ink: 'whirl-spray' });
    b.setColor(PALETTE.foam).setPattern(MIST).setInk('spray');
    for (let i = 0; i < 150; i++) {
      const r = (k: string): number => rand(look, 'whirl-spray', k, i);
      const sheaf = Math.floor(r('sheaf') * 11), a = (sheaf / 11) * TAU + (r('a') + r('b') - 1) * 0.3;
      const up = 0.015 + 0.13 * r('up') ** 2.2, d = 1.0 - 0.1 * r('d'), len = 0.006 + 0.016 * r('len') * (1.1 - up * 4);
      // On its way round (toward a smaller angle), up and in.
      const dir: Vec3 = [Math.sin(a) * 0.8 - Math.cos(a) * 0.3, 0.25 + 0.6 * r('lean'), -Math.cos(a) * 0.8 - Math.sin(a) * 0.3];
      const yaw = Math.atan2(dir[0], dir[2]), pitch = Math.atan2(dir[1], Math.hypot(dir[0], dir[2]));
      const thick = 0.0011 + 0.0014 * r('w');
      b.at(compose(translation(Math.cos(a) * d, up, Math.sin(a) * d), rotationY(yaw), rotationX(-pitch)), () => smoothBall(b, 0, 0, 0, thick, thick, len, 6, 4));
    }
    return b.build();
  });
}

/** Mist lying along the lip: low long rolls of it, thin. */
export function mistMesh(): MeshData {
  return cached('whirl-mist', () => {
    const b = new MeshBuilder({ ink: 'whirl-mist' });
    b.setColor(PALETTE.foam).setPattern(MIST).setInk('mist');
    smoothBall(b, 0, 0.35, 0, 1, 0.42, 0.5, 14, 7);
    smoothBall(b, 0.75, 0.25, 0.1, 0.7, 0.3, 0.4, 12, 6);
    smoothBall(b, -0.8, 0.22, -0.05, 0.65, 0.26, 0.38, 12, 6);
    return b.build();
  });
}

/** A ship's mast broken off short, its yard still across it with a rag of sail: about 3.4 long, its middle at the origin, along Z. */
export function mastMesh(): MeshData {
  return cached('whirl-mast', () => {
    const b = new MeshBuilder({ ink: 'whirl-mast' });
    b.at(compose(translation(0, 0, -1.7), rotationX(Math.PI / 2)), () => {
      b.setColor(RAMPS.wood[3]!).setPattern(PATTERN.planks).setInk('mast');
      b.lathe([[0, 0], [0.11, 0.02], [0.1, 1.6], [0.075, 3.1], [0.03, 3.42], [0, 3.3]], { segments: 8 });
    });
    b.setColor(RAMPS.wood[4]!).setInk('yard');
    b.boxAt([0.12, 0, 0.75], [1.9, 0.09, 0.09]);
    b.setColor('#efe4c8').setPattern(PATTERN.cloth).setInk('rag');
    const rag: Vec3[] = [[-0.7, 0.07, 0.72], [0.55, 0.07, 0.72], [0.4, 0.02, -0.02], [0.1, 0.05, 0.22], [-0.2, 0.01, -0.3], [-0.42, 0.05, 0.1]];
    for (let i = 1; i + 1 < rag.length; i++) b.tri(rag[0]!, rag[i]!, rag[i + 1]!).tri(rag[0]!, rag[i + 1]!, rag[i]!);
    return b.build();
  });
}
