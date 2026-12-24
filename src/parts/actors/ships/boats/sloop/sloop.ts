// The racing sloop: the fastest thing on the water. Owner: Sea.
//
//   the hull    long and narrow, white, low to the water, her bow and stern drawn out over it; a blue line under the rail
//   on deck     a low cabin with round lights, an open cockpit and its tiller
//   the rig     one mast taller than she is long: a great white mainsail, blue at its head, and a jib out to the bowsprit
//
// She is all sail: from above, a white blade with a white wing over it.

import { translation, type Vec3 } from '@/core/mat4';
import { PATTERN } from '@/gen/mesh';
import { PALETTE, RAMPS } from '@/style/palette';
import { stick } from '../../../boats/hull';
import { drawShipHull, shipShape, wale, type ShipHullSpec } from '../../hull';
import { drawMast, line, prism } from '../../kit';
import { onMast, type ShipRig } from '../../rig';
import { boatMast, headsail, mainsail, type BoatDrawing } from '../define';

const spec: ShipHullSpec = {
  length: 4.5,
  beam: 1.02,
  draft: 0.26,
  widest: 0.44,
  widestY: 0.2,
  transom: 0.42,
  bowPoint: 1.12,
  stemRake: 1.5,
  transomRake: 1.1,
  round: 0.42,
  vee: 0.85,
  tumble: 0,
  rail: (t) => 0.31 + 0.12 * t * t + 0.04 * (1 - t) ** 2,
  decks: [
    { t0: 0, t1: 0.1, y: 0.27 },
    { t0: 0.1, t1: 0.34, y: 0.1 },
    { t0: 0.34, t1: 1, y: 0.27 },
  ],
  skin: 0.035,
  stations: [0, 0.05, 0.1, 0.17, 0.25, 0.34, 0.42, 0.5, 0.58, 0.66, 0.74, 0.82, 0.88, 0.93, 0.97, 1],
};
const BLUE = RAMPS.roof[1]!;

export const sloop: BoatDrawing = {
  rig() {
    const hull = shipShape(spec);
    const mast = boatMast(hull, 0.6, 5.05, 0.05, 0.035);
    const tip: Vec3 = [0, 0.56, hull.z(1, 0.43) + 0.55];
    const rig: ShipRig = {
      kind: 'sloop',
      spec,
      hull,
      stern: hull.z(0, 0.3),
      bow: hull.z(1, 0.4),
      halfBeam: spec.beam / 2,
      masts: [mast],
      sails: [
        mainsail(mast, 0.72, { up: 3.95, aft: 2.15, belly: 0.17, roach: 0.2, order: 0 }),
        headsail(tip, mast, 4.1, [0, 0.12, -1.75], 0.16, 1),
      ],
      pennant: { at: onMast(mast, mast.head), length: 0.9 },
      ensign: null,
      gangway: [hull.outer(0.5, 0.33), 0.33, hull.z(0.5, 0.27)],
      lanterns: [],
      oars: null,
      crew: [[0, 0.1, hull.z(0.2, 0.1)], [0.18, 0.27, hull.z(0.46, 0.27)]],
    };
    return rig;
  },
  livery: (her) => ({ ...her, bottom: BLUE, boot: BLUE, hull: PALETTE.white, upper: PALETTE.white, wale: PALETTE.white, rail: RAMPS.wood[1]!, deck: RAMPS.wood[5]!, bulkhead: RAMPS.wood[2]!, cloth: PALETTE.white, emblem: BLUE, spar: RAMPS.wood[2]!, strake: null, band: null }),
  draw(b, rig, liv) {
    const hull = drawShipHull(b, rig.spec, liv, { boot: 0.045, wale: [0.17, 0.2], waleOut: 0.008 });
    wale(b, hull, 0.235, 0.275, 0.012, 0.03, 0.95, BLUE, 'band');
    const z = (t: number): number => hull.z(t, 0.27);
    // The cabin: low, rounded at its front, round lights in its sides.
    const z0 = z(0.36), z1 = z(0.57);
    b.with({ color: PALETTE.white, pattern: PATTERN.none, ink: 'cabin' }, () => {
      prism(b, [[z0, 0.26], [z1 + 0.2, 0.26], [z1, 0.44], [z0, 0.47]], () => 0.25);
    });
    b.with({ color: BLUE, ink: 'cabin-top' }, () => prism(b, [[z0 - 0.03, 0.47], [z1 + 0.02, 0.44], [z1 + 0.02, 0.47], [z0 - 0.03, 0.5]], () => 0.27));
    b.with({ color: PALETTE.glass, ink: 'lights' }, () => {
      for (const s of [1, -1]) for (const k of [0.25, 0.55, 0.85]) b.boxAt([s * 0.252, 0.33, z0 + (z1 - z0) * k], [0.012, 0.07, 0.1]);
    });
    // The cockpit's benches, the tiller, the rudder under her counter.
    b.with({ color: liv.rail, ink: 'benches' }, () => {
      for (const s of [1, -1]) b.box([s > 0 ? 0.2 : -0.31, 0.1, z(0.13)], [s > 0 ? 0.31 : -0.2, 0.2, z(0.33)], { skip: ['bottom'] });
    });
    b.with({ color: RAMPS.wood[7]!, ink: 'rudder' }, () => {
      stick(b, [0, 0.3, z(0.05)], [0, 0.29, z(0.19)], 0.035);
      prism(b, [[z(0.05) - 0.1, -0.24], [z(0.09), -0.2], [z(0.09), 0.02], [z(0.05) - 0.06, 0.04]], () => 0.02);
    });
    // The bowsprit, the mast and its few wires.
    const m = rig.masts[0]!, tip = rig.sails[1]!.at;
    b.with({ color: liv.spar, ink: 'bowsprit' }, () => stick(b, [0, 0.4, hull.z(0.9, 0.4)], [0, tip[1] - 0.02, tip[2] + 0.06], 0.06));
    drawMast(b, m, liv.spar, liv.spar, 'mast');
    b.with({ color: liv.rope, ink: 'rigging' }, () => {
      for (const s of [1, -1]) {
        const y = hull.rail(0.56);
        line(b, onMast(m, 3.9), [s * hull.outer(0.56, y), y, hull.z(0.56, y)], 0.014);
        stick(b, onMast(m, 2.6), [s * 0.3, 2.62, onMast(m, 2.6)[2]], 0.022);
      }
      line(b, onMast(m, m.head - 0.03), [0, hull.rail(0), hull.z(0, 0.3)], 0.014);
      line(b, onMast(m, 4.5), tip, 0.014);
    });
    // A coil of rope on the foredeck.
    b.with({ color: PALETTE.path, ink: 'coil' }, () => b.at(translation(0, 0.27, z(0.78)), () => b.lathe([[0.1, 0], [0.1, 0.035], [0.05, 0.035], [0.05, 0]], { segments: 10 })));
  },
  past: { stern: 0.02, bow: 0.1, beam: 0.03 },
};
