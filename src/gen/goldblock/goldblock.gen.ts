// The gold block (a playtester's piece, Empire's dev site only: src/life/lights/home/gold-block): six bars of gold, stacked.
//
// Reads: the structure (cell).

import { CELL_H, keyX, keyY, keyZ } from '@/core/grid';
import { compose, rotationY, translation } from '@/core/mat4';
import { defineGenerator } from '@/gen/api';
import { MeshBuilder } from '@/gen/mesh';
import { PALETTE } from '@/style/palette';

/** A row of bars: how many, and how high it lies. */
const ROWS = [[3, 0], [2, 0.2], [1, 0.4]] as const;

export default defineGenerator({
  kind: 'goldblock',
  build(s) {
    const b = new MeshBuilder({ ink: s.id });
    for (const cell of s.cells) {
      const frame = compose(translation(keyX(cell) + 0.5, keyY(cell) * CELL_H, keyZ(cell) + 0.5), rotationY(Math.PI / 8));
      b.at(frame, () => {
        for (const [n, y] of ROWS)
          for (let i = 0; i < n; i++)
            b.with({ color: PALETTE.yellow, ink: `bar${n}${i}` }, () => b.boxAt([(i - (n - 1) / 2) * 0.27, y, 0], [0.25, 0.19, 0.74], { bevelTop: true }));
      });
    }
    return { mesh: b.build(), anchors: {} };
  },
});
