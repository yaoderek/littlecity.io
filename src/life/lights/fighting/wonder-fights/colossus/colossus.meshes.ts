// The Colossus's moving parts (Fighting 25), of the stone it is built of (../stone.ts): its west arm in two lengths, an elbow
// block at the joint, a fist; its eyes. All hang down −Y from their joint, their front toward −Z (the way it faces).

import { CELL_H } from '@/core/grid';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { ball } from '@/parts/monuments/kit';
import { cached } from '@/parts/lights/art';
import type { TownBuilder } from '@/scenario/builder';
import { GROUND, stoneMesh } from '../stone';
import { PLACE } from './place';

/** The recipe's tones (../../../wonders/colossus.ts): its skin, its bands, its robe. */
const SKIN = 1, BAND = 7, ROBE = 0;
const ACROSS = 16, C = 8;

const course = (b: TownBuilder, y: number, x0: number, z0: number, x1: number, z1: number, color: number, round = false): void => {
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (!round || !((x === x0 || x === x1) && (z === z0 || z === z1))) b.block('marble', x, y, z, { color });
};

/** Its upper arm: the shoulder's cap round the joint, sleeved in its robe, a band, the arm down past the elbow's middle. */
export const upperMesh = (): MeshData =>
  cached('colossus-upper', () => {
    const long = Math.round(PLACE.arm.upper / CELL_H);
    return stoneMesh(ACROSS, (b) => {
      for (let i = 0; i < long + 3; i++) {
        const y = GROUND + i, from = long - i;
        if (from <= 4) course(b, y, C - 3, C - 3, C + 2, C + 2, ROBE, from <= -2 || from === 4);
        else course(b, y, C - 2, C - 2, C + 1, C + 1, from === 5 ? BAND : SKIN);
      }
    }, [C, GROUND * CELL_H + PLACE.arm.upper, C]);
  });

/** Its forearm: the elbow's block round the joint, the arm, a band at the wrist, the fist its chain hangs from. */
export const foreMesh = (): MeshData =>
  cached('colossus-fore', () => {
    const long = Math.round(PLACE.arm.fore / CELL_H);
    return stoneMesh(ACROSS, (b) => {
      for (let i = 0; i < long + 3; i++) {
        const y = GROUND + i, from = long - i;
        if (i < 5) course(b, y, C - 3, C - 3, C + 2, C + 2, i === 4 ? BAND : SKIN, i === 0 || i === 4);
        else if (from <= 2) course(b, y, C - 3, C - 3, C + 2, C + 2, SKIN, from <= -1 || from === 2);
        else course(b, y, C - 2, C - 2, C + 1, C + 1, SKIN);
      }
    }, [C, GROUND * CELL_H + PLACE.arm.fore, C]);
  });

/** The sole under a lifted foot, in the world's place (its recipe's foot: five by six columns). */
export function soleMesh(foot: { x: number; z: number }): MeshData {
  const b = new MeshBuilder({ ink: 'colossus-sole' });
  b.setPattern(airborne(PATTERN.none)).setInk('sole').setColor('#a9a49c');
  const x = foot.x - 0.5, z = foot.z - 0.5, y = 6 * CELL_H;
  b.box([x - 2, y - 0.12, z - 3], [x + 3, y + 0.02, z + 3]);
  return b.build();
}

/** An eye: a slab of light two columns wide in its hollow, facing −Z. */
export function eyeMesh(free: boolean): MeshData {
  return cached(`colossus-eye-${free}`, () => {
    const b = new MeshBuilder({ ink: 'colossus-eye' });
    b.setPattern(airborne(PATTERN.none)).setInk('eye').setColor(free ? '#fff0b8' : '#ffc53d');
    b.box([-0.98, -0.38, -0.06], [0.98, 0.38, 0.06]);
    return b.build();
  });
}
export function pupilMesh(): MeshData {
  return cached('colossus-pupil', () => {
    const b = new MeshBuilder({ ink: 'colossus-pupil' });
    b.setPattern(airborne(PATTERN.none)).setInk('pupil').setColor('#5a2f1e');
    b.box([-0.27, -0.36, -0.12], [0.27, 0.36, 0]);
    return b.build();
  });
}
/** Its eyelid: a slab of its brow's stone, drawn down over the eye. */
export function lidMesh(): MeshData {
  return cached('colossus-lid', () => {
    const b = new MeshBuilder({ ink: 'colossus-lid' });
    b.setPattern(airborne(PATTERN.none)).setInk('lid').setColor('#bdb8b0');
    b.box([-1, -0.8, -0.2], [1, 0, 0]);
    return b.build();
  });
}

/** A lump of its stone broken loose. */
export function rubbleMesh(): MeshData {
  return cached('colossus-rubble', () => {
    const b = new MeshBuilder({ ink: 'colossus-rubble' });
    b.setPattern(airborne(PATTERN.none)).setInk('stone').setColor('#cdc8c0');
    b.box([-0.5, -0.4, -0.45], [0.5, 0.4, 0.45]);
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
