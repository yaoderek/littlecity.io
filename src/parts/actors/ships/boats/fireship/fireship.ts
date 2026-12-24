// The fire ship: an old hull packed with tar and powder, for one last voyage. Owner: Sea.
//
//   the hull    low, black with tar, patched with pale planks where she was let go
//   on deck     barrels in rows from end to end, bundles of brushwood, a red cask of powder by the mast; two torches lit at the
//               bow and a rowing boat towed... kept on deck aft, for her crew to get away in
//   the rig     one tattered red-brown square sail
//
// From above: a black hull full of barrel heads, two flames at the bow.

import { translation } from '@/core/mat4';
import { PATTERN } from '@/gen/mesh';
import { PALETTE, RAMPS } from '@/style/palette';
import { ball } from '../../../kit';
import { stick } from '../../../boats/hull';
import { drawShipHull, shipShape, sidePanel, smooth, type ShipHullSpec } from '../../hull';
import { drawMast, line, shipsBoat } from '../../kit';
import { onMast, type ShipRig } from '../../rig';
import { cask, rudder } from '../bits';
import { boatMast, type BoatDrawing } from '../define';

const spec: ShipHullSpec = {
  length: 4.3,
  beam: 1.24,
  draft: 0.28,
  widest: 0.5,
  widestY: 0.24,
  transom: 0.6,
  bowPoint: 0.72,
  stemRake: 0.4,
  transomRake: 0.2,
  round: 0.3,
  vee: 0.7,
  tumble: 0.05,
  rail: (t) => 0.42 + 0.2 * smooth((t - 0.8) / 0.12) + 0.16 * smooth((0.18 - t) / 0.08),
  decks: [{ t0: 0, t1: 1, y: 0.22 }],
  skin: 0.05,
  stations: [0, 0.06, 0.12, 0.18, 0.3, 0.42, 0.54, 0.66, 0.78, 0.84, 0.9, 0.94, 0.975, 1],
};
const TAR = '#4a3f45', PALE = RAMPS.wood[5]!, EMBER = '#d9583f', FLAME = '#ffb24a';

export const fireship: BoatDrawing = {
  rig() {
    const hull = shipShape(spec);
    const mast = boatMast(hull, 0.5, 3.5, 0.065, 0.01);
    const rig: ShipRig = {
      kind: 'fireship',
      spec,
      hull,
      stern: hull.z(0, 0.2) - 0.04,
      bow: hull.z(1, 0.4) + 0.02,
      halfBeam: spec.beam / 2,
      masts: [mast],
      sails: [{ kind: 'square', mast: 0, at: onMast(mast, 3.2), head: 1.5, foot: 1.75, drop: 1.7, belly: 0.3, order: 0 }],
      pennant: { at: onMast(mast, mast.head), length: 0.9 },
      ensign: null,
      gangway: [hull.outer(0.4, 0.42), 0.42, hull.z(0.4, 0.22)],
      lanterns: [],
      oars: null,
      crew: [[0, 0.22, hull.z(0.06, 0.22)]],
    };
    return rig;
  },
  livery: (her) => ({ ...her, bottom: '#5d3b38', boot: TAR, hull: TAR, upper: TAR, wale: EMBER, rail: RAMPS.wood[7]!, deck: RAMPS.wood[1]!, bulkhead: TAR, cloth: '#b5533f', seam: '#8d3d30', emblem: '#e8a13d', spar: RAMPS.wood[7]!, strake: null, band: null }),
  draw(b, rig, liv) {
    const hull = drawShipHull(b, rig.spec, liv, { boot: 0.06, wale: [0.28, 0.325], waleOut: 0.02 });
    rudder(b, hull, -0.24, 0.2);
    // The patches: fresh planks nailed over her holes.
    b.with({ color: PALE, pattern: PATTERN.none, ink: 'patches' }, () => {
      sidePanel(b, hull, 0.3, 0.16, 0.42, 0.09, 1, 0.02);
      sidePanel(b, hull, 0.66, 0.2, 0.3, 0.09, 1, 0.02);
      sidePanel(b, hull, 0.42, 0.18, 0.36, 0.09, -1, 0.02);
      sidePanel(b, hull, 0.74, 0.15, 0.24, 0.09, -1, 0.02);
    });
    const z = (t: number): number => hull.z(t, 0.22);
    // Barrels in rows, their heads pale; brushwood heaped between; the powder by the mast.
    const at: [number, number][] = [];
    for (const t of [0.28, 0.36, 0.6, 0.68, 0.76]) for (const x of t === 0.76 ? [-0.18, 0.18] : [-0.36, 0, 0.36]) at.push([x, t]);
    b.with({ color: RAMPS.wood[4]!, ink: 'casks' }, () => at.forEach(([x, t]) => cask(b, x, 0.22, z(t), 0.145, 0.3)));
    b.with({ color: TAR, pattern: PATTERN.none, ink: 'pitch' }, () => at.forEach(([x, t]) => b.at(translation(x, 0.522, z(t)), () => b.lathe([[0.085, 0], [0, 0.012]], { segments: 8 }))));
    b.with({ color: EMBER, pattern: PATTERN.none, ink: 'powder' }, () => {
      for (const s of [1, -1]) cask(b, s * 0.3, 0.22, z(0.48), 0.17, 0.4);
    });
    b.with({ color: PALETTE.path, ink: 'brushwood' }, () => {
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7;
        stick(b, [Math.cos(a) * 0.26 - 0.1, 0.27 + (i % 3) * 0.05, z(0.85) - Math.sin(a) * 0.2], [-Math.cos(a) * 0.26 + 0.1, 0.33 + (i % 2) * 0.06, z(0.85) + Math.sin(a) * 0.22], 0.035);
      }
    });
    // Her crew's way off: a small boat across the stern.
    b.at(translation(0, 0, z(0.15)), () => shipsBoat(b, 0, 0.24, 0, { topsides: PALETTE.white, strake: EMBER, seat: RAMPS.wood[2]! }));
    // Two torches at the bow, lit.
    for (const s of [1, -1]) {
      const y = hull.rail(0.93), x = s * hull.outer(0.93, y), zz = hull.z(0.93, y);
      b.with({ color: RAMPS.wood[7]!, ink: 'torches' }, () => stick(b, [x, y - 0.05, zz], [x + s * 0.12, y + 0.4, zz + 0.08], 0.045));
      b.with({ color: FLAME, pattern: PATTERN.glow, ink: `flame${s}` }, () => b.at(translation(x + s * 0.12, y + 0.36, zz + 0.08), () => b.lathe([[0.03, 0], [0.1, 0.09], [0.06, 0.2], [0, 0.34]], { segments: 7 })));
    }
    const m = rig.masts[0]!;
    drawMast(b, m, liv.spar, liv.spar, 'mast');
    b.with({ color: liv.rope, ink: 'rigging' }, () => {
      for (const s of [1, -1]) line(b, onMast(m, 3.0), [s * hull.outer(0.42, 0.42), 0.42, z(0.42)], 0.018);
      line(b, onMast(m, 3.3), [0, hull.rail(1), hull.z(1, 0.6)], 0.018);
    });
    b.with({ color: PALE, ink: 'rag' }, () => ball(b, 0.02, 0.62, z(0.62), 0.12, 0.05, 0.16, 7, 4));
  },
  past: { stern: 0.2, bow: 0.05, beam: 0.05 },
};
