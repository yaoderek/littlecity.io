// A glint of gold, as the treasure's things give one (Sea 42). Owner: Sea.

import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { cached } from '@/parts/lights/art';

/** One glint of gold: a fat four-pointed star, 1 across, flat in its X and Y (turned to the eye as it is posed). */
export function glintMesh(): MeshData {
  return cached('treasure-glint', () => {
    const b = new MeshBuilder({ ink: 'treasure-glint' });
    b.setPattern(airborne(PATTERN.glow)).setColor('#ffd65c').setInk('star');
    const p = (i: number): [number, number, number] => {
      const a = (i / 8) * Math.PI * 2, r = i % 2 ? 0.19 : 0.5;
      return [Math.sin(a) * r, Math.cos(a) * r, 0];
    };
    for (let i = 0; i < 8; i++) {
      b.tri([0, 0, 0], p(i + 1), p(i));
      b.tri([0, 0, 0], p(i), p(i + 1));
    }
    return b.build();
  });
}
