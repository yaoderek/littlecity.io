// The Colossus's small parts (Fighting 25; World 18): its eyes, the iron round its ankles and its wrist, what breaks off it. Its body is
// ./giant.ts's.

import type { Vec3 } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { ball } from '@/parts/monuments/kit';
import { mixColor, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { IRON } from '../iron.meshes';

/** An eye, a ball of radius 1: burning, or free and calm. */
export function eyeMesh(free: boolean): MeshData {
  return cached(`colossus-eye-${free}`, () => {
    const b = new MeshBuilder({ ink: 'colossus-eye' });
    b.setPattern(airborne(PATTERN.glow)).setInk('eye').setColor(free ? '#fff0b8' : '#ffc53d');
    ball(b, 0, 0, 0, 1, 1, 14);
    return b.build();
  });
}
/** Its iris, on the front (−Z) of an eye of radius 1. */
export function pupilMesh(): MeshData {
  return cached('colossus-pupil', () => {
    const b = new MeshBuilder({ ink: 'colossus-pupil' });
    b.setPattern(airborne(PATTERN.none)).setInk('pupil').setColor('#5a2f1e');
    b.at([1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1], () => b.lathe([[0.44, 0.9], [0.36, 0.98], [0, 1.04]], { segments: 14 }));
    return b.build();
  });
}

/** A round band of iron on a limb of radius `r` down the Y axis, a lug before and behind. The origin its middle. */
export function bandMesh(r: number, high: number): MeshData {
  return cached(`colossus-band-${r}-${high}`, () => {
    const b = new MeshBuilder({ ink: 'colossus-band' }), y = high / 2, o = r + 0.28;
    b.setPattern(airborne(PATTERN.none)).setInk('band').setColor(IRON.plate);
    b.lathe([[r - 0.1, -y], [o, -y], [o, y], [r - 0.1, y]], { segments: 24 });
    b.setInk('rim').setColor(IRON.light);
    for (const at of [y, -y]) b.lathe([[r - 0.1, at - 0.13], [o + 0.12, at - 0.13], [o + 0.12, at + 0.13], [r - 0.1, at + 0.13]], { segments: 24 });
    b.setInk('rivet').setColor(mixColor(IRON.plate, IRON.rust, 0.5));
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5) / 10) * Math.PI * 2;
      ball(b, Math.cos(a) * o, 0, Math.sin(a) * o, 0.14, 0.14, 6);
    }
    b.setInk('lug').setColor(IRON.dark);
    for (const s of [1, -1]) {
      const pts = Array.from({ length: 11 }, (_, k): Vec3 => [Math.cos((k / 10) * Math.PI * 2) * 0.4, Math.sin((k / 10) * Math.PI * 2) * 0.4, s * (o + 0.32)]);
      tube(b, pts, 0.13, { seg: 6 });
    }
    return b.build();
  });
}

/** A lump of its stone broken loose. */
export function rubbleMesh(): MeshData {
  return cached('colossus-rubble', () => {
    const b = new MeshBuilder({ ink: 'colossus-rubble' });
    b.setPattern(airborne(PATTERN.none)).setInk('stone').setColor('#d8c4a0');
    b.box([-0.5, -0.4, -0.45], [0.5, 0.4, 0.45]);
    return b.build();
  });
}
/** (Fighting 60) A boulder it has torn out of its headland, about 1 across its half: flat broken faces, its underside darker with earth. */
export function boulderMesh(look: number): MeshData {
  return cached(`colossus-boulder-${look}`, () => {
    const b = new MeshBuilder({ ink: 'colossus-boulder' }), n = 7, rows = 4;
    const at = (i: number, j: number): Vec3 => {
      const v = (j / rows) * Math.PI, end = j === 0 || j === rows, a = ((i % n) / n) * Math.PI * 2 + 0.35 * j, k = 1 + (end ? 0 : 0.2 * Math.sin((i % n) * 2.9 + j * 4.7 + look * 1.9) + 0.1 * Math.sin((i % n) * 5.1 + j + look));
      return [Math.sin(v) * Math.cos(a) * k * 1.08, -Math.cos(v) * k * 0.86, Math.sin(v) * Math.sin(a) * k];
    };
    b.setPattern(airborne(PATTERN.none)).setInk('stone');
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
      b.setColor(mixColor(j === 0 ? '#8f7a5c' : '#d8c4a0', '#b39d78', ((i * 5 + j * 3 + look) % 4) / 5));
      if (j === 0) b.tri(at(i, 0), at(i, 1), at(i + 1, 1));
      else if (j === rows - 1) b.tri(at(i, j), at(i, rows), at(i + 1, j));
      else b.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j));
    }
    return b.build();
  });
}
/** (Fighting 60) A drop of the sea run off a hull that is up in the air. */
export function dripMesh(): MeshData {
  return cached('colossus-drip', () => {
    const b = new MeshBuilder({ ink: 'colossus-drip' });
    b.setPattern(airborne(PATTERN.none)).setInk('drip').setColor('#d9f1f4');
    ball(b, 0, 0, 0, 1, 1, 5);
    return b.build();
  });
}
/** (Fighting 38) A bite out of its skin: a ragged black hollow, its broken rim pale and standing proud. Flat on z = 0, out along +Z, about 1 across its half. */
export function woundMesh(): MeshData {
  return cached('colossus-wound', () => {
    const b = new MeshBuilder({ ink: 'colossus-wound' }), n = 13;
    const at = (i: number, r: number, z: number): Vec3 => {
      const a = (i / n) * Math.PI * 2, k = r * (1 + 0.24 * Math.sin(i * 2.7) + 0.14 * Math.sin(i * 5.3 + 1));
      return [Math.cos(a) * k, Math.sin(a) * k, z];
    };
    b.setPattern(airborne(PATTERN.none));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      b.setInk('scorch').setColor('#6d5b4c');
      b.quad(at(i, 1.35, 0.05), at(j, 1.35, 0.05), at(j, 0.95, 0.22), at(i, 0.95, 0.22));
      b.setInk('rim').setColor('#ead9b8');
      b.quad(at(i, 0.95, 0.22), at(j, 0.95, 0.22), at(j, 0.72, 0.1), at(i, 0.72, 0.1));
      b.setInk('hole').setColor('#2f2723');
      b.tri(at(i, 0.72, 0.1), at(j, 0.72, 0.1), [0, 0, 0.07]);
    }
    return b.build();
  });
}
/** Half a broken link, for the pieces of a chain that flies apart. */
export function sparkMesh(): MeshData {
  return cached('colossus-spark', () => {
    const b = new MeshBuilder({ ink: 'colossus-spark' });
    b.setPattern(airborne(PATTERN.none)).setInk('spark').setColor('#ffd257');
    ball(b, 0, 0, 0, 1, 1, 6);
    return b.build();
  });
}
