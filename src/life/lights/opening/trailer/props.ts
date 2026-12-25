// The opening film's small things (Slice 07): her boat and the two aboard, and the arms that stand in the water. The game's own drawings. Owner: Slice.

import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { rand } from '@/core/rand';
import { assemblePerson, buildPerson, lookOf, PIECES, rigOf } from '@/parts/people/person';
import { poseOf, rigMatrices, type Pose, type PoseName } from '@/parts/people/pose';
import { hash } from '../../films/ink/maths';
import { pack, type Packed } from '../../films/ink/pack';
import { lanternMesh, RIG, sailMesh } from '../../sea/meshes';
import { STORM_RIG, stormHullMesh, stormMastMesh } from '../boat';


/** One of the two who come ashore (the landing's own: ../../walker.ts), in a pose. */
export function person(seed: number, i: number, still: PoseName, more: Partial<Pose> = {}, phase = 0): MeshData {
  const look = lookOf((rand(seed, 'settler', i) * 1e9) >>> 0, false), rig = rigOf(look);
  const m = rigMatrices(look, { ...poseOf(still, phase), ...more }, new Float32Array(80), 0, rig);
  const b = new MeshBuilder({ ink: `opening-${i}` });
  assemblePerson(buildPerson(look, `opening-${i}`), PIECES.map((_, k) => m.subarray(k * 16, k * 16 + 16)), b);
  return b.build();
}

export interface Boat {
  hull: Packed;
  mast: Packed;
  sail: Packed;
  lamp: Packed;
  /** Where the lantern hangs, whole, in her frame. */
  lampAt: [number, number, number];
  sailAt: [number, number, number];
  mastAt: [number, number, number];
}
export function boatOf(): Boat {
  const hull = stormHullMesh(), R = STORM_RIG, fore = 0.064;
  return {
    hull: pack([hull]), mast: pack([stormMastMesh()]), sail: pack([sailMesh()]), lamp: pack([lanternMesh()]),
    mastAt: [0, R.breakY, R.mastZ], sailAt: [0, R.breakY + R.yardUp, R.mastZ + fore], lampAt: [0, R.breakY + R.headUp, R.mastZ + fore],
  };
}
export const seats = (): [number, number, number][] => [0, 1].map((i) => [0, RIG.seat.y + 0.02, RIG.seat.z + i * 0.95]);
export const pair = (seed: number, still: PoseName, more: Partial<Pose> = {}): Packed[] => [0, 1].map((i) => pack([person(seed, i, still, more)]));

/**
 * One arm of what lives under the sea, standing out of it: 1 high and tapering, its tip curled; its skin dark, its under side pale
 * with two rows of cups. `look`: 0 to 5, each bent its own way.
 */
export function arm(look: number): Packed {
  const b = new MeshBuilder({ ink: `arm-${look}` }), rows = 60, seg = 28, lean = [-0.35, 0.28, -0.12, 0.45, -0.5, 0.1][look % 6]!, curl = [4.6, 5.6, 3.6, 4.2, 5.2, 6.2][look % 6]!, wave = 0.5 + 0.4 * hash(look, 1);
  const mid: [number, number][] = [[0, -0.12]], way: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const u = j / rows, a = lean * Math.sin(u * 3) * wave * 1.4 + curl * Math.max(0, u - 0.5) ** 2 * 3.2 * (1 + u), l = 1.62 / rows;
    way.push(a);
    const p = mid[j]!;
    mid.push([p[0] + Math.sin(a) * l, p[1] + Math.cos(a) * l]);
  }
  const r = (u: number): number => 0.1 * (1 - u) ** 0.82 + 0.006;
  type P = [number, number, number];
  const ring = (j: number, i: number): { p: P; n: P; under: number } => {
    const u = j / rows, t = (i / seg) * Math.PI * 2, a = way[j]!, m = mid[j]!, c = Math.cos(t), s = Math.sin(t), q = r(u) * (1 + 0.035 * Math.sin(j * 1.7) * (1 - u));
    // (Its inner side, toward the curl: +x turned by its heading.)
    const nx = Math.cos(a) * c, ny = -Math.sin(a) * c;
    return { p: [m[0] + nx * q, m[1] + ny * q, s * q * 0.92 + 0.05 * Math.sin(u * 4 + look)], n: [nx, ny, s], under: c };
  };
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) {
    const A = ring(j + 1, i), B = ring(j + 1, i + 1), C = ring(j, i + 1), D = ring(j, i), pale = (A.under + C.under) / 2 > 0.52;
    b.setColor(pale ? '#d58a72' : hash(look * 7 + Math.floor(j / 3), Math.floor(i / 3)) > 0.8 ? '#6d2f4d' : '#84395a').setPattern(PATTERN.none).setInk(pale ? 'pale' : 'skin');
    b.quad(A.p, B.p, C.p, D.p, { normals: [A.n, B.n, C.n, D.n] });
  }
  for (let j = 8; j < rows - 3; j += Math.max(1, Math.round(2.4 * (1 - j / rows)) + 1)) for (const side of [-1, 1]) {
    const u = j / rows, a = way[j]!, m = mid[j]!, q = r(u), t = side * 0.42, n: P = [Math.cos(a) * Math.cos(t), -Math.sin(a) * Math.cos(t), Math.sin(t)], o: P = [m[0] + n[0] * q * 1.03, m[1] + n[1] * q * 1.03, n[2] * q + 0.05 * Math.sin(u * 4 + look)];
    const ux: P = [Math.sin(a), Math.cos(a), 0], uz: P = [n[1] * ux[2] - n[2] * ux[1], n[2] * ux[0] - n[0] * ux[2], n[0] * ux[1] - n[1] * ux[0]];
    const disc = (rad: number, up: number, colour: string, ink: string): void => {
      b.setColor(colour).setPattern(PATTERN.none).setInk(ink);
      const at = (k: number): P => { const w = (k / 12) * Math.PI * 2, x = Math.cos(w) * rad, y = Math.sin(w) * rad; return [o[0] + ux[0] * x + uz[0] * y + n[0] * up, o[1] + ux[1] * x + uz[1] * y + n[1] * up, o[2] + ux[2] * x + uz[2] * y + n[2] * up]; };
      const c: P = [o[0] + n[0] * up, o[1] + n[1] * up, o[2] + n[2] * up];
      for (let k = 0; k < 12; k++) b.tri(c, at(k), at(k + 1), { normals: [n, n, n] });
    };
    disc(q * 0.36, q * 0.05, '#f2c09a', `cup-${j}`);
    disc(q * 0.17, q * 0.1, '#5a2236', `cup-in-${j}`);
  }
  return pack([b.build()]);
}
