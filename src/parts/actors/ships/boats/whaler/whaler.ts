// The whaler's longboat: long, light and open, pointed at both ends, pulled by ten oars. Owner: Sea.
//
//   the hull    yellow over white, her strakes showing, bow and stern alike and drawn up high
//   on board    five benches of oarsmen, tubs of coiled line, the harpoon gun's step at her bow (the gun itself is
//               src/life/lights/fighting/harpooners/her-harpoon.show.ts)
//   the rig     one short mast with a square white sail and a red harpoon on it
//
// From above: a yellow needle with a row of oars down each side.

import { PATTERN } from '@/gen/mesh';
import { PALETTE, RAMPS } from '@/style/palette';
import { stick } from '../../../boats/hull';
import { drawShipHull, shipShape, smooth, wale, type ShipHullSpec } from '../../hull';
import { drawMast, line, prism } from '../../kit';
import { onMast, type ShipRig } from '../../rig';
import { coil } from '../bits';
import { boatMast, type BoatDrawing } from '../define';

const spec: ShipHullSpec = {
  length: 4.8,
  beam: 1.0,
  draft: 0.2,
  widest: 0.5,
  widestY: 0.2,
  transom: 0.12,
  bowPoint: 0.72,
  stemRake: 0.55,
  transomRake: 0.6,
  round: 0.4,
  vee: 0.72,
  tumble: 0,
  rail: (t) => 0.33 + 0.4 * smooth((t - 0.72) / 0.28) ** 1.4 + 0.34 * smooth((0.22 - t) / 0.22) ** 1.4,
  decks: [{ t0: 0, t1: 0.12, y: 0.3 }, { t0: 0.12, t1: 0.82, y: 0.08 }, { t0: 0.82, t1: 1, y: 0.4 }],
  skin: 0.035,
  stations: [0, 0.03, 0.07, 0.12, 0.2, 0.3, 0.42, 0.54, 0.66, 0.75, 0.82, 0.88, 0.93, 0.97, 1],
};
const YELLOW = '#f2bf4e', CREAM = PALETTE.white, RED = RAMPS.roof[0]!;

export const whaler: BoatDrawing = {
  rig() {
    const hull = shipShape(spec);
    const mast = boatMast(hull, 0.56, 2.9, 0.055, 0);
    const rig: ShipRig = {
      kind: 'whaler',
      spec,
      hull,
      stern: hull.z(0, 0.3),
      bow: hull.z(1, 0.5),
      halfBeam: spec.beam / 2,
      masts: [mast],
      sails: [{ kind: 'square', mast: 0, at: onMast(mast, 2.65), head: 1.35, foot: 1.6, drop: 1.5, belly: 0.26, order: 0 }],
      pennant: { at: onMast(mast, mast.head), length: 0.7 },
      ensign: null,
      gangway: [hull.outer(0.5, 0.33), 0.33, hull.z(0.5, 0.08)],
      lanterns: [],
      oars: { count: 5, z0: hull.z(0.2, 0.33), z1: hull.z(0.72, 0.33), x: spec.beam / 2 - 0.02, y: 0.36, length: 1.35 },
      crew: [[0, 0.3, hull.z(0.06, 0.3)], [0.17, 0.08, hull.z(0.3, 0.08)], [-0.17, 0.08, hull.z(0.47, 0.08)], [0.17, 0.08, hull.z(0.64, 0.08)]],
    };
    return rig;
  },
  livery: (her) => ({ ...her, bottom: CREAM, boot: CREAM, hull: YELLOW, upper: YELLOW, wale: RED, rail: RED, deck: RAMPS.wood[5]!, bulkhead: YELLOW, cloth: CREAM, emblem: RED, spar: RAMPS.wood[0]!, strake: null, band: null }),
  draw(b, rig, liv) {
    const hull = drawShipHull(b, rig.spec, liv, { boot: 0.05, wale: [0.2, 0.235], waleOut: 0.014 });
    wale(b, hull, 0.12, 0.14, 0.008, 0.05, 0.93, '#d19f37', 'strake');
    const z = (t: number, y = 0.08): number => hull.z(t, y);
    // Stem and stern posts, carried up and curled in.
    b.with({ color: RED, ink: 'posts' }, () => {
      const zb = hull.z(1, 0.73), zs = hull.z(0, 0.67);
      prism(b, [[zb - 0.1, 0.6], [zb + 0.05, 0.62], [zb + 0.12, 0.92], [zb + 0.02, 1.0], [zb - 0.04, 0.86]], () => 0.035);
      prism(b, [[zs + 0.1, 0.55], [zs + 0.04, 0.8], [zs - 0.02, 0.94], [zs - 0.12, 0.86], [zs - 0.05, 0.56]], () => 0.035);
    });
    // Five benches, two tubs of line, a steering oar over her quarter.
    b.with({ color: RAMPS.wood[2]!, ink: 'benches' }, () => {
      for (let i = 0; i < 5; i++) {
        const t = 0.2 + (0.52 * i) / 4 - 0.03, x = hull.inner(t, 0.24);
        b.box([-x, 0.2, z(t) - 0.05], [x, 0.235, z(t) + 0.05]);
      }
    });
    coil(b, 0.16, 0.08, z(0.77), 0.13, CREAM, 'line0');
    coil(b, -0.18, 0.08, z(0.4), 0.13, CREAM, 'line1');
    b.with({ color: RAMPS.wood[7]!, ink: 'rudder' }, () => {
      stick(b, [0.1, 0.78, z(0.12, 0.6)], [0.34, 0.02, hull.z(0, 0) - 0.42], 0.035);
      b.boxAt([0.36, -0.12, hull.z(0, 0) - 0.5], [0.03, 0.22, 0.26]);
    });
    // Spare harpoons laid along her starboard side.
    b.with({ color: PALETTE.metal, pattern: PATTERN.none, ink: 'irons' }, () => {
      for (const k of [0, 1]) stick(b, [0.27 - k * 0.07, 0.26, z(0.3)], [0.24 - k * 0.07, 0.27, z(0.62)], 0.02);
    });
    const m = rig.masts[0]!;
    drawMast(b, m, liv.spar, liv.spar, 'mast');
    b.with({ color: liv.rope, ink: 'rigging' }, () => {
      line(b, onMast(m, 2.8), [0, hull.rail(0.97), hull.z(0.97, 0.7)], 0.014);
      line(b, onMast(m, 2.8), [0, hull.rail(0.03), hull.z(0.03, 0.6)], 0.014);
    });
  },
  past: { stern: 0.55, bow: 0.12, beam: 0.03 },
};
