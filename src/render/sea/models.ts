// What the sea draws besides its ships' own parts: the wake behind a ship and a ship's mark on the
// chart. (The floating things, crates to sea serpents, are gone: the sea is kept calm and clean.) Drawn
// as the town's pieces are (palette colours, patterns, ink groups; docs/swarm/ART.md). Pure:
// MeshBuilder only, tested in Node. Every mesh is in its own frame: y = 0 the waterline, +Z forward.

import { MeshBuilder, parseColor, PATTERN, type MeshData } from '@/gen/mesh';
import { PALETTE } from '@/style/palette';

/** A wake: two arms of foam spreading back from the bow and a churned trail astern, `length` long. */
export function wakeMesh(beam: number): MeshData {
  const b = new MeshBuilder({ ink: 'terrain' });
  b.setPattern(PATTERN.foam).setInk('sea');
  // Clear of the water by enough that the two never trade pixels, at any distance.
  const y = 0.035;
  // Unit length along −Z (the slot stretches it by speed); white at the bow, melting into the sea's own
  // colour behind, broken into the dashes a pen makes of churned water.
  const foam = parseColor(PALETTE.foam), sea = parseColor(PALETTE.sea);
  const at = (t: number): [number, number, number] => [0, 1, 2].map((i) => Math.round(foam[i]! + (sea[i]! - foam[i]!) * Math.min(1, t * 1.15))) as [number, number, number];
  const n = 10;
  for (const s of [1, -1]) {
    for (let i = 0; i < n; i++) {
      if (i % 3 === 2) continue;
      const t0 = i / n, t1 = (i + 0.8) / n;
      const w0 = 0.07 * (1 - t0 * 0.6), w1 = 0.07 * (1 - t1 * 0.6);
      const x0 = s * (beam * 0.9 + t0 * 1.3), x1 = s * (beam * 0.9 + t1 * 1.3);
      const c = [at(t0), at(t0), at(t1), at(t1)];
      if (s > 0) b.quad([x0 - w0, y, -t0], [x0 + w0, y, -t0], [x1 + w1, y, -t1], [x1 - w1, y, -t1], { colors: c });
      else b.quad([x0 - w0, y, -t0], [x1 - w1, y, -t1], [x1 + w1, y, -t1], [x0 + w0, y, -t0], { colors: [c[0]!, c[2]!, c[3]!, c[1]!] });
    }
  }
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n;
    const w0 = beam * 0.55 * (1 - t0 * 0.6), w1 = beam * 0.55 * (1 - t1 * 0.6);
    b.quad([-w0, y, -t0], [w0, y, -t0], [w1, y, -t1], [-w1, y, -t1], { colors: [at(t0 + 0.15), at(t0 + 0.15), at(t1 + 0.15), at(t1 + 0.15)] });
  }
  return b.build();
}

/** The chart's mark of a ship: a little hull and sail in ink and paper, seen from above at any zoom. */
export function chartMarkMesh(yours: boolean): MeshData {
  const b = new MeshBuilder({ ink: `chart-mark-${yours}` });
  b.with({ color: yours ? PALETTE.red : PALETTE.ink, ink: 'hull' }, () => b.box([-0.25, 0, -0.7], [0.25, 0.25, 0.6], { skip: ['bottom'] }));
  b.with({ color: yours ? PALETTE.red : PALETTE.ink, ink: 'hull' }, () => b.tri([-0.25, 0.25, 0.6], [0.25, 0.25, 0.6], [0, 0.25, 1.05]));
  b.with({ color: PALETTE.white, ink: 'sail' }, () => b.box([-0.5, 0.3, -0.06], [0.5, 1.1, 0.06]));
  return b.build();
}

