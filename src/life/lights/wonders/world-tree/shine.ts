// The shine of the World Tree's lights in the evening (World 20): a soft warm round about each, and a warmth under its crown. Pure.

import { MIST } from '@/gen/airborne';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { smoothBall } from '@/gen/soft';
import type { P3 } from './shape';

/** One light's round: its middle, its reach, how strong (1 a lantern's). */
export interface Shine { at: P3; r: number; k?: number }
/** Many of them as one: drawn over the page, its strength the instance's first number (its third -5: a light in the air). */
export function shineMesh(list: readonly Shine[]): MeshData {
  const b = new MeshBuilder({ ink: 'world-tree-shine' });
  b.setPattern(MIST).setInk('shine');
  for (const { at: [x, y, z], r, k = 1 } of list) {
    b.setColor([255 * Math.sqrt(k), 176 * Math.sqrt(k), 84 * Math.sqrt(k)]);
    smoothBall(b, x, y, z, r, r, r, 10, 7);
  }
  return b.build();
}
